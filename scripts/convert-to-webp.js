const { createClient } = require('@supabase/supabase-js');
const sharp = require('sharp');

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://oxgyzilaxxeubagoeekh.supabase.co';
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im94Z3l6aWxheHhldWJhZ29lZWtoIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4Mzg0ODc4MCwiZXhwIjoyMDk5NDI0NzgwfQ.i6xNUCtJyqkpmQYKszbDn7Dy7tGplGUKq73BXeN0ozQ';

const sb = createClient(SUPABASE_URL, SERVICE_KEY);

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
    if (!imageUrl || imageUrl.endsWith('.svg') || imageUrl.endsWith('.webp')) {
      return imageUrl;
    }

    const res = await fetch(imageUrl);
    if (!res.ok) {
      console.warn(`Failed to fetch ${imageUrl} (status ${res.status})`);
      return null;
    }

    const buf = Buffer.from(await res.arrayBuffer());
    let webpBuf;

    if (imageUrl.toLowerCase().endsWith('.heic') || imageUrl.toLowerCase().endsWith('.heif')) {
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

    // Determine storage path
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

    // Replace extension with .webp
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
  console.log('--- Starting WebP conversion migration (all pages) ---');

  const urlMap = new Map();
  let totalUpdated = 0;

  while (true) {
    // Fetch batch of rows that are not yet .webp and not .svg
    const { data: pImages, error: piErr } = await sb
      .from('product_images')
      .select('productimageid, imageurl')
      .ilike('imageurl', '%oxgyzilaxxeubagoeekh%')
      .not('imageurl', 'ilike', '%.webp')
      .not('imageurl', 'ilike', '%.svg')
      .limit(500);

    if (piErr) throw piErr;
    if (!pImages || pImages.length === 0) {
      console.log('No more product_images to convert.');
      break;
    }

    console.log(`Fetched batch of ${pImages.length} images to convert.`);

    let batchUpdated = 0;
    for (let i = 0; i < pImages.length; i++) {
      const row = pImages[i];
      const oldUrl = row.imageurl;
      let newUrl = urlMap.get(oldUrl);

      if (!newUrl) {
        console.log(`Converting: ${oldUrl.split('/').pop()}`);
        newUrl = await convertUrlToWebp(oldUrl);
        if (newUrl) {
          urlMap.set(oldUrl, newUrl);
        }
      }

      if (newUrl && newUrl !== oldUrl) {
        const { error: updateErr } = await sb
          .from('product_images')
          .update({ imageurl: newUrl })
          .eq('productimageid', row.productimageid);
        if (updateErr) {
          console.error(`Failed to update id ${row.productimageid}:`, updateErr.message);
        } else {
          batchUpdated++;
          totalUpdated++;
        }
      }
    }

    console.log(`Batch finished. Updated ${batchUpdated} rows (total so far: ${totalUpdated}).`);
    if (batchUpdated === 0) {
      console.log('No rows updated in this batch, exiting loop.');
      break;
    }
  }

  console.log(`--- Finished! Total product_images rows converted to WebP: ${totalUpdated} ---`);
}

run().catch(console.error);
