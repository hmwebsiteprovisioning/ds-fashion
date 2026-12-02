const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');
const sharp = require('sharp');

// Load .env.local if env vars are not already present
const envPath = path.join(process.cwd(), '.env.local');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const sb = createClient(SUPABASE_URL, SERVICE_KEY);
const SUPABASE_HOST = new URL(SUPABASE_URL).hostname;

let heicDecode = null;
async function getHeicDecode() {
  if (!heicDecode) {
    const mod = await import('heic-decode');
    heicDecode = mod.default || mod;
  }
  return heicDecode;
}

async function convertUrlToWebp(imageUrl) {
  try {
    if (!imageUrl || imageUrl.toLowerCase().endsWith('.svg') || imageUrl.toLowerCase().endsWith('.webp')) {
      return imageUrl;
    }

    const res = await fetch(imageUrl);
    if (!res.ok) {
      console.warn(`Failed to fetch ${imageUrl} (status ${res.status})`);
      return null;
    }

    const buf = Buffer.from(await res.arrayBuffer());
    let webpBuf;

    if (/\.(heic|heif)(\?.*)?$/i.test(imageUrl)) {
      const decoder = await getHeicDecode();
      const decoded = await decoder({ buffer: buf });
      webpBuf = await sharp(Buffer.from(decoded.data), {
        raw: { width: decoded.width, height: decoded.height, channels: 4 }
      })
        .resize({ width: 1920, height: 1920, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer();
    } else {
      webpBuf = await sharp(buf)
        .resize({ width: 1920, height: 1920, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer();
    }

    const urlObj = new URL(imageUrl);
    const prefix = '/storage/v1/object/public/products/';
    const pathIndex = urlObj.pathname.indexOf(prefix);
    let relativePath;
    if (pathIndex !== -1) {
      relativePath = urlObj.pathname.substring(pathIndex + prefix.length);
    } else {
      const parts = urlObj.pathname.split('/');
      relativePath = 'images/' + parts[parts.length - 1];
    }

    const newPath = relativePath.replace(/\.(jpeg|jpg|png|heic|heif|avif)$/i, '.webp');

    const { error: uploadError } = await sb.storage
      .from('products')
      .upload(newPath, webpBuf, {
        contentType: 'image/webp',
        upsert: true
      });

    if (uploadError) {
      console.error(`Upload error for ${newPath}:`, uploadError.message);
      return null;
    }

    const { data: urlData } = sb.storage.from('products').getPublicUrl(newPath);
    return urlData.publicUrl;
  } catch (err) {
    console.error(`Error converting ${imageUrl}:`, err.message);
    return null;
  }
}

async function run() {
  console.log('--- Starting WebP conversion migration (all tables) ---');

  const urlMap = new Map();
  const convertCached = async (oldUrl) => {
    if (!oldUrl || !oldUrl.includes(SUPABASE_HOST)) return null;
    if (oldUrl.toLowerCase().endsWith('.webp') || oldUrl.toLowerCase().endsWith('.svg')) return null;
    if (urlMap.has(oldUrl)) return urlMap.get(oldUrl);
    console.log(`Converting: ${oldUrl.split('/').pop()}`);
    const newUrl = await convertUrlToWebp(oldUrl);
    urlMap.set(oldUrl, newUrl);
    return newUrl;
  };

  // 1. product_images (prioritize HEIC/HEIF first, then any other non-webp/svg)
  let totalPiUpdated = 0;
  for (const mode of ['heic', 'other']) {
    while (true) {
      let query = sb
        .from('product_images')
        .select('productimageid, imageurl')
        .ilike('imageurl', `%${SUPABASE_HOST}%`)
        .not('imageurl', 'ilike', '%.webp')
        .not('imageurl', 'ilike', '%.svg')
        .limit(500);

      if (mode === 'heic') {
        query = query.or('imageurl.ilike.%.heic%,imageurl.ilike.%.heif%');
      }

      const { data: pImages, error: piErr } = await query;
      if (piErr) throw piErr;
      if (!pImages || pImages.length === 0) break;

      console.log(`[product_images:${mode}] Batch of ${pImages.length} rows`);
      let batchUpdated = 0;

      for (const row of pImages) {
        const newUrl = await convertCached(row.imageurl);
        if (newUrl && newUrl !== row.imageurl) {
          const { error: updateErr } = await sb
            .from('product_images')
            .update({ imageurl: newUrl })
            .eq('productimageid', row.productimageid);
          if (updateErr) {
            console.error(`Failed to update product_images ${row.productimageid}:`, updateErr.message);
          } else {
            batchUpdated++;
            totalPiUpdated++;
          }
        }
      }

      console.log(`[product_images:${mode}] Updated ${batchUpdated} rows`);
      if (batchUpdated === 0) break;
    }
  }

  // 2. products hero_portrait_imageurl & hero_landscape_imageurl
  const { data: prods, error: pErr } = await sb
    .from('products')
    .select('productid, hero_portrait_imageurl, hero_landscape_imageurl')
    .or(`hero_portrait_imageurl.ilike.%${SUPABASE_HOST}%,hero_landscape_imageurl.ilike.%${SUPABASE_HOST}%`);
  if (pErr) throw pErr;

  let totalHeroUpdated = 0;
  for (const prod of prods || []) {
    const updates = {};
    const newPortrait = await convertCached(prod.hero_portrait_imageurl);
    if (newPortrait && newPortrait !== prod.hero_portrait_imageurl) {
      updates.hero_portrait_imageurl = newPortrait;
    }
    const newLandscape = await convertCached(prod.hero_landscape_imageurl);
    if (newLandscape && newLandscape !== prod.hero_landscape_imageurl) {
      updates.hero_landscape_imageurl = newLandscape;
    }
    if (Object.keys(updates).length > 0) {
      const { error: uErr } = await sb.from('products').update(updates).eq('productid', prod.productid);
      if (uErr) console.error(`Failed to update product ${prod.productid}:`, uErr.message);
      else totalHeroUpdated++;
    }
  }

  // 3. collections imageurl
  const { data: cols } = await sb
    .from('collections')
    .select('collectionid, imageurl')
    .ilike('imageurl', `%${SUPABASE_HOST}%`);
  let totalColsUpdated = 0;
  for (const col of cols || []) {
    const newUrl = await convertCached(col.imageurl);
    if (newUrl && newUrl !== col.imageurl) {
      const { error: uErr } = await sb.from('collections').update({ imageurl: newUrl }).eq('collectionid', col.collectionid);
      if (!uErr) totalColsUpdated++;
    }
  }

  // 4. product_types imageurl
  const { data: pts } = await sb
    .from('product_types')
    .select('producttypeid, imageurl')
    .ilike('imageurl', `%${SUPABASE_HOST}%`);
  let totalPtsUpdated = 0;
  for (const pt of pts || []) {
    const newUrl = await convertCached(pt.imageurl);
    if (newUrl && newUrl !== pt.imageurl) {
      const { error: uErr } = await sb.from('product_types').update({ imageurl: newUrl }).eq('producttypeid', pt.producttypeid);
      if (!uErr) totalPtsUpdated++;
    }
  }

  console.log('--- Migration summary ---');
  console.log('product_images updated:', totalPiUpdated);
  console.log('products hero updated:', totalHeroUpdated);
  console.log('collections updated:', totalColsUpdated);
  console.log('product_types updated:', totalPtsUpdated);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
