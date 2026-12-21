export interface CropResult {
  blob: Blob;
  previewUrl: string;
  width: number;
  height: number;
}

/**
 * Loads an image File into an HTMLImageElement.
 */
function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read the selected image file.'));
    };
    img.src = objectUrl;
  });
}

/**
 * Crops the image centered (with optional horizontal/vertical offset and zoom) to a square
 * or maximum-dimension compressed JPEG/WebP blob directly in the browser.
 */
export async function cropAndCompressImage(
  file: File,
  options: {
    square?: boolean;
    maxDimension?: number;
    quality?: number;
    zoom?: number;
    offsetX?: number; // -1 to 1
    offsetY?: number; // -1 to 1
  } = {}
): Promise<CropResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a JPG, PNG, or WebP image.');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Original image must be under 15 MB.');
  }

  const {
    square = true,
    maxDimension = 720,
    quality = 0.82,
    zoom = 1,
    offsetX = 0,
    offsetY = 0,
  } = options;

  const img = await loadImageFromFile(file);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not supported in this browser.');

  let targetW = maxDimension;
  let targetH = maxDimension;
  let sx = 0;
  let sy = 0;
  let sWidth = img.naturalWidth;
  let sHeight = img.naturalHeight;

  if (square) {
    const minSide = Math.min(img.naturalWidth, img.naturalHeight) / Math.max(1, zoom);
    sWidth = minSide;
    sHeight = minSide;
    const maxShiftX = Math.max(0, img.naturalWidth - minSide);
    const maxShiftY = Math.max(0, img.naturalHeight - minSide);
    sx = Math.min(maxShiftX, Math.max(0, maxShiftX * ((offsetX + 1) / 2)));
    sy = Math.min(maxShiftY, Math.max(0, maxShiftY * ((offsetY + 1) / 2)));
    targetW = Math.min(maxDimension, Math.round(minSide));
    targetH = targetW;
  } else {
    const scale = Math.min(1, maxDimension / Math.max(img.naturalWidth, img.naturalHeight));
    targetW = Math.max(1, Math.round(img.naturalWidth * scale));
    targetH = Math.max(1, Math.round(img.naturalHeight * scale));
  }

  canvas.width = targetW;
  canvas.height = targetH;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, targetW, targetH);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (!result) reject(new Error('Image compression failed.'));
        else resolve(result);
      },
      'image/webp',
      quality
    );
  });

  // Fallback to JPEG if WebP encoding fell back or produced unexpected type
  const finalBlob =
    blob.type === 'image/webp' || blob.type === 'image/jpeg'
      ? blob
      : await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob(
            (r) => (r ? resolve(r) : reject(new Error('Image compression failed.'))),
            'image/jpeg',
            quality
          );
        });

  return {
    blob: finalBlob,
    previewUrl: URL.createObjectURL(finalBlob),
    width: targetW,
    height: targetH,
  };
}
