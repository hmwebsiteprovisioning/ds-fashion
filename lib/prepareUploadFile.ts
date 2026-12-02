const HEIC_REGEX = /\.(heic|heif)$/i;
const MAX_DIMENSION = 1920;

export function isHeicFile(file: File | Blob): boolean {
  const mime = (file.type || '').toLowerCase();
  if (mime === 'image/heic' || mime === 'image/heif') {
    return true;
  }
  if (file instanceof File && HEIC_REGEX.test(file.name)) {
    return true;
  }
  return false;
}

function loadImageViaElement(file: Blob): Promise<{ width: number; height: number; draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; cleanup: () => void }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Browser cannot decode image natively'));
    };
    img.src = objectUrl;
  });
}

async function decodeInBrowser(file: Blob) {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => ctx.drawImage(bitmap, 0, 0, w, h),
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fall through to HTMLImageElement decoding
    }
  }
  return loadImageViaElement(file);
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

/**
 * Converts HEIC/HEIF files to WebP (or JPEG fallback) directly in the browser when
 * the browser supports native HEIC decoding (e.g. iOS/macOS Safari).
 * If the browser cannot decode HEIC natively (e.g. Windows Chrome), returns the
 * original file so the server upload endpoint can convert it with heic-decode + sharp.
 */
export async function prepareImageForUpload(file: File): Promise<File>;
export async function prepareImageForUpload(file: Blob): Promise<Blob>;
export async function prepareImageForUpload(file: File | Blob): Promise<File | Blob> {
  if (typeof window === 'undefined' || !isHeicFile(file)) {
    return file;
  }

  try {
    const decoded = await decodeInBrowser(file);
    try {
      let targetWidth = decoded.width;
      let targetHeight = decoded.height;

      if (targetWidth <= 0 || targetHeight <= 0) {
        return file;
      }

      if (targetWidth > MAX_DIMENSION || targetHeight > MAX_DIMENSION) {
        const scale = Math.min(MAX_DIMENSION / targetWidth, MAX_DIMENSION / targetHeight);
        targetWidth = Math.round(targetWidth * scale);
        targetHeight = Math.round(targetHeight * scale);
      }

      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return file;
      }

      decoded.draw(ctx, targetWidth, targetHeight);

      // Prefer WebP if the browser supports encoding WebP; otherwise fall back to JPEG
      let convertedBlob = await canvasToBlob(canvas, 'image/webp', 0.85);
      if (!convertedBlob || convertedBlob.type !== 'image/webp') {
        convertedBlob = await canvasToBlob(canvas, 'image/jpeg', 0.9);
      }

      if (!convertedBlob || (convertedBlob.type !== 'image/webp' && convertedBlob.type !== 'image/jpeg')) {
        return file;
      }

      const ext = convertedBlob.type === 'image/webp' ? '.webp' : '.jpg';
      const originalName = file instanceof File ? file.name : 'upload.heic';
      const newName = HEIC_REGEX.test(originalName)
        ? originalName.replace(HEIC_REGEX, ext)
        : `${originalName}${ext}`;

      return new File([convertedBlob], newName, {
        type: convertedBlob.type,
        lastModified: Date.now(),
      });
    } finally {
      decoded.cleanup();
    }
  } catch {
    // Non-Safari browsers cannot natively decode HEIC; let server-side heic-decode handle it
    return file;
  }
}
