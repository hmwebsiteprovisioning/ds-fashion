import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/auth-admin';
import { createServerClient } from '@/lib/supabase';
import { DEFAULT_BUCKET } from '@/lib/supabaseStorage';
import { withRateLimit, createRateLimitResponse } from '@/lib/rateLimit';

export const runtime = 'nodejs';

function isHeicBuffer(buf: Buffer): boolean {
  if (buf.length < 12) return false;
  const ftyp = buf.subarray(4, 8).toString('ascii');
  if (ftyp !== 'ftyp') return false;
  const brand = buf.subarray(8, 12).toString('ascii').replace(/\0/g, ' ').trim();
  return ['heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1'].includes(brand);
}

export async function POST(request: NextRequest) {
  const __adminAuth = await verifyAdminRequest(request);
  if (!__adminAuth.ok) return __adminAuth.response;
  const rateLimit = await withRateLimit(request, 'upload');
  if (!rateLimit.allowed) return createRateLimitResponse(rateLimit.headers);
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const folder = formData.get('folder') as string || 'images';

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    // Validate file type - support all image formats
    const supportedImageTypes = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/gif',
      'image/webp',
      'image/avif',
      'image/heic',
      'image/heif',
      'image/svg+xml',
      'image/bmp',
      'image/tiff',
      'image/x-icon'
    ];

    const isValidImage = supportedImageTypes.includes(file.type.toLowerCase()) || 
                        file.type.startsWith('image/') ||
                        /\.(jpg|jpeg|png|gif|webp|avif|heic|heif|svg|bmp|tiff?|ico)$/i.test(file.name);

    if (!isValidImage) {
      return NextResponse.json(
        { error: 'File must be an image (JPG, PNG, GIF, WebP, AVIF, HEIC, etc.)' },
        { status: 400 }
      );
    }

    // Generate unique filename
    const timestamp = Date.now();
    const fileExt = file.name.split('.').pop();
    const fileName = `${folder}/${timestamp}-${Math.random().toString(36).substring(7)}.${fileExt}`;

    // Create server client (uses service role key, bypasses RLS)
    const supabase = createServerClient();

    // Check if bucket exists, create if not
    const { data: buckets, error: listError } = await supabase.storage.listBuckets();
    
    if (listError) {
      console.error('❌ Error listing buckets:', listError);
      return NextResponse.json(
        { error: `Failed to list buckets: ${listError.message}` },
        { status: 500 }
      );
    }
    
    const bucketExists = buckets?.some(b => b.name === DEFAULT_BUCKET);
    console.log('🔍 Bucket check:', {
      bucketName: DEFAULT_BUCKET,
      exists: bucketExists,
      availableBuckets: buckets?.map(b => b.name) || []
    });
    
    if (!bucketExists) {
      console.log(`📦 Bucket "${DEFAULT_BUCKET}" not found, creating...`);
      const { data: newBucket, error: createError } = await supabase.storage.createBucket(DEFAULT_BUCKET, {
        public: true,
        fileSizeLimit: 10485760 // 10MB - Don't restrict MIME types, we validate on our end
      });
      
      if (createError) {
        console.error('❌ Error creating bucket:', {
          message: createError.message,
          error: createError,
          bucketName: DEFAULT_BUCKET,
          hasServiceKey: !!process.env.SUPABASE_SERVICE_ROLE_KEY
        });
        return NextResponse.json(
          { 
            error: `Bucket "${DEFAULT_BUCKET}" does not exist and could not be created: ${createError.message}`,
            details: createError
          },
          { status: 500 }
        );
      }
      console.log(`✅ Bucket "${DEFAULT_BUCKET}" created successfully:`, newBucket);
      
      // Verify creation
      const { data: verifyBuckets } = await supabase.storage.listBuckets();
      const verified = verifyBuckets?.some(b => b.name === DEFAULT_BUCKET);
      console.log('🔍 Bucket creation verified:', { verified });
    }

    console.log(`📤 Uploading file to "${DEFAULT_BUCKET}/${fileName}"...`);

    // Convert File to ArrayBuffer
    const arrayBuffer = await file.arrayBuffer();
    let buffer = Buffer.from(arrayBuffer);
    let finalFileName = fileName;
    let finalContentType = file.type;

    const isSvg = file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg');
    const isHeic =
      file.type === 'image/heic' ||
      file.type === 'image/heif' ||
      /\.(heic|heif)$/i.test(file.name) ||
      isHeicBuffer(buffer);

    // Convert raster images (HEIC, JPEG, PNG, etc.) to optimized WebP for maximum compression and 98%+ browser compatibility
    if (!isSvg) {
      try {
        const sharp = (await import('sharp')).default;
        let pipeline;

        if (isHeic) {
          const heicDecodeModule = await import('heic-decode');
          const heicDecode = (heicDecodeModule as any).default || heicDecodeModule;
          const decoded = await heicDecode({ buffer });
          pipeline = sharp(Buffer.from(decoded.data), {
            raw: {
              width: decoded.width,
              height: decoded.height,
              channels: 4,
            },
          });
        } else {
          pipeline = sharp(buffer).rotate();
        }

        // Resize down if excessively large (>1920px) and convert to WebP at quality 80
        buffer = await pipeline
          .resize({ width: 1920, height: 1920, fit: 'inside', withoutEnlargement: true })
          .webp({ quality: 80 })
          .toBuffer();

        finalContentType = 'image/webp';
        const nameParts = fileName.split('.');
        if (nameParts.length > 1) nameParts.pop();
        finalFileName = `${nameParts.join('.')}.webp`;
        console.log(`⚡ Image converted to WebP (${(buffer.length / 1024).toFixed(1)}KB)`);
      } catch (conversionError) {
        console.error('❌ Failed to convert image to WebP:', conversionError);
        // Never allow raw HEIC/HEIF files into storage because PC/Android browsers cannot render them
        if (isHeic) {
          return NextResponse.json(
            {
              error: 'Failed to convert HEIC image to WebP. Please retry or upload a JPG/PNG/WebP image.',
              details: conversionError instanceof Error ? conversionError.message : String(conversionError),
            },
            { status: 422 }
          );
        }
      }
    }

    // Upload to storage
    const { data, error } = await supabase.storage
      .from(DEFAULT_BUCKET)
      .upload(finalFileName, buffer, {
        contentType: finalContentType,
        upsert: false
      });

    if (error) {
      console.error('❌ Upload error:', error);
      return NextResponse.json(
        { error: error.message, details: error },
        { status: 500 }
      );
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from(DEFAULT_BUCKET)
      .getPublicUrl(data.path);

    const publicUrl = urlData.publicUrl;

    console.log('✅ File uploaded successfully:', {
      path: data.path,
      url: publicUrl,
      bucket: DEFAULT_BUCKET,
      fileName: file.name
    });

    // Verify URL is accessible
    try {
      const testResponse = await fetch(publicUrl, { method: 'HEAD' });
      if (!testResponse.ok) {
        console.warn('⚠️ Public URL may not be accessible:', {
          url: publicUrl,
          status: testResponse.status,
          statusText: testResponse.statusText
        });
      } else {
        console.log('✅ Public URL is accessible');
      }
    } catch (urlError) {
      console.warn('⚠️ Could not verify URL accessibility:', urlError);
    }

    return NextResponse.json({
      success: true,
      path: data.path,
      url: publicUrl,
      fileName: file.name,
      bucket: DEFAULT_BUCKET
    });

  } catch (error) {
    console.error('❌ Upload failed:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Upload failed' },
      { status: 500 }
    );
  }
}

