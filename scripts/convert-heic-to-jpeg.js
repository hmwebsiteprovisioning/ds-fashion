const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');
const heicDecode = require('heic-decode');
const sharp = require('sharp');

const envPath = path.join(process.cwd(), '.env.local');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const sb = createClient(SUPABASE_URL, SERVICE_KEY);

async function convertHeicUrlToJpeg(heicUrl) {
  try {
    const res = await fetch(heicUrl);
    if (!res.ok) {
      console.warn(`Failed to fetch ${heicUrl} (status ${res.status})`);
      return null;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    const decoded = await heicDecode({ buffer: buf });
    const jpegBuf = await sharp(Buffer.from(decoded.data), {
      raw: { width: decoded.width, height: decoded.height, channels: 4 }
    }).jpeg({ quality: 85 }).toBuffer();

    // Extract path after /storage/v1/object/public/products/
    const urlObj = new URL(heicUrl);
    const prefix = '/storage/v1/object/public/products/';
    const pathIndex = urlObj.pathname.indexOf(prefix);
    let relativePath;
    if (pathIndex !== -1) {
      relativePath = urlObj.pathname.substring(pathIndex + prefix.length);
    } else {
      const parts = urlObj.pathname.split('/');
      relativePath = 'images/' + parts[parts.length - 1];
    }

    const newPath = relativePath.replace(/\.(heic|heif)$/i, '.jpeg');

    const { error: uploadError } = await sb.storage
      .from('products')
      .upload(newPath, jpegBuf, {
        contentType: 'image/jpeg',
        upsert: true
      });

    if (uploadError) {
      console.error(`Upload error for ${newPath}:`, uploadError.message);
      return null;
    }

    const { data: urlData } = sb.storage.from('products').getPublicUrl(newPath);
    return urlData.publicUrl;
  } catch (err) {
    console.error(`Error converting ${heicUrl}:`, err.message);
    return null;
  }
}

async function run() {
  console.log('--- Starting HEIC to JPEG conversion migration ---');

  // 1. Fetch product_images
  const { data: pImages, error: piErr } = await sb
    .from('product_images')
    .select('productimageid, imageurl')
    .ilike('imageurl', '%.heic%');

  if (piErr) throw piErr;
  console.log(`Found ${pImages.length} rows in product_images with .heic`);

  // 2. Fetch products hero images
  const { data: prods, error: pErr } = await sb
    .from('products')
    .select('productid, hero_portrait_imageurl, hero_landscape_imageurl')
    .or('hero_portrait_imageurl.ilike.%.heic%,hero_landscape_imageurl.ilike.%.heic%');

  if (pErr) throw pErr;
  console.log(`Found ${prods.length} products with .heic hero images`);

  // Cache url -> convertedUrl
  const urlMap = new Map();

  // Convert product_images
  let piUpdated = 0;
  for (let i = 0; i < pImages.length; i++) {
    const row = pImages[i];
    const oldUrl = row.imageurl;
    let newUrl = urlMap.get(oldUrl);
    if (!newUrl) {
      console.log(`[${i + 1}/${pImages.length}] Converting: ${oldUrl.split('/').pop()}`);
      newUrl = await convertHeicUrlToJpeg(oldUrl);
      if (newUrl) {
        urlMap.set(oldUrl, newUrl);
      }
    }
    if (newUrl) {
      const { error: updateErr } = await sb
        .from('product_images')
        .update({ imageurl: newUrl })
        .eq('productimageid', row.productimageid);
      if (updateErr) {
        console.error(`Failed to update product_images id ${row.productimageid}:`, updateErr.message);
      } else {
        piUpdated++;
      }
    }
  }
  console.log(`Updated ${piUpdated} product_images rows.`);

  // Convert products hero images
  let pUpdated = 0;
  for (let i = 0; i < prods.length; i++) {
    const prod = prods[i];
    const updates = {};
    if (prod.hero_portrait_imageurl?.includes('.heic')) {
      let newPortrait = urlMap.get(prod.hero_portrait_imageurl);
      if (!newPortrait) {
        console.log(`Converting hero portrait for product ${prod.productid}`);
        newPortrait = await convertHeicUrlToJpeg(prod.hero_portrait_imageurl);
        if (newPortrait) urlMap.set(prod.hero_portrait_imageurl, newPortrait);
      }
      if (newPortrait) updates.hero_portrait_imageurl = newPortrait;
    }

    if (prod.hero_landscape_imageurl?.includes('.heic')) {
      let newLandscape = urlMap.get(prod.hero_landscape_imageurl);
      if (!newLandscape) {
        console.log(`Converting hero landscape for product ${prod.productid}`);
        newLandscape = await convertHeicUrlToJpeg(prod.hero_landscape_imageurl);
        if (newLandscape) urlMap.set(prod.hero_landscape_imageurl, newLandscape);
      }
      if (newLandscape) updates.hero_landscape_imageurl = newLandscape;
    }

    if (Object.keys(updates).length > 0) {
      const { error: updateErr } = await sb
        .from('products')
        .update(updates)
        .eq('productid', prod.productid);
      if (updateErr) {
        console.error(`Failed to update products id ${prod.productid}:`, updateErr.message);
      } else {
        pUpdated++;
      }
    }
  }
  console.log(`Updated ${pUpdated} products rows.`);
  console.log('--- Migration finished successfully! ---');
}

run().catch(console.error);

