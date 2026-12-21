const CLOUD_NAME = (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined)?.trim() || '';
const UPLOAD_PRESET =
  (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined)?.trim() || '';

export const isCloudinaryConfigured = Boolean(
  CLOUD_NAME &&
    UPLOAD_PRESET &&
    !CLOUD_NAME.includes('YOUR_') &&
    !UPLOAD_PRESET.includes('YOUR_')
);

export interface UploadResult {
  url: string;
  publicId: string;
}

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB after browser compression

export async function uploadToCloudinary(blob: Blob, filename: string): Promise<UploadResult> {
  if (!isCloudinaryConfigured) {
    throw new Error(
      'Cloudinary is not configured yet. Please set VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET in your environment variables.'
    );
  }
  if (!ALLOWED_TYPES.includes(blob.type)) {
    throw new Error('Only JPG, PNG, or WebP images are allowed.');
  }
  if (blob.size > MAX_UPLOAD_BYTES) {
    throw new Error('Image must be 2 MB or smaller after compression.');
  }

  const formData = new FormData();
  formData.append('file', blob, filename);
  formData.append('upload_preset', UPLOAD_PRESET);
  formData.append('folder', 'gscitc-stories');

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(CLOUD_NAME)}/image/upload`;
  const response = await fetch(endpoint, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    let reason = 'Image upload failed.';
    try {
      const data = (await response.json()) as { error?: { message?: string } };
      if (data?.error?.message) reason = data.error.message;
    } catch {
      // ignore parse failure
    }
    throw new Error(reason);
  }

  const data = (await response.json()) as { secure_url: string; public_id: string };
  if (!data.secure_url || !data.secure_url.startsWith('https://')) {
    throw new Error('Cloudinary did not return a secure image URL.');
  }
  return { url: data.secure_url, publicId: data.public_id };
}

/**
 * Returns a CORS-friendly resized Cloudinary delivery URL when the image is hosted on Cloudinary.
 * Leaves non-Cloudinary URLs untouched.
 */
export function getOptimizedImageUrl(
  url: string | undefined,
  width = 400,
  height = 400
): string {
  if (!url) return '';
  if (url.includes('res.cloudinary.com') && url.includes('/upload/')) {
    const [prefix, rest] = url.split('/upload/');
    const cleaned = rest.replace(/^(?:[a-z]+_[^/,]+,?)+\/(?=v\d+\/|[^/]+)/, (seg) =>
      /^v\d+\/$/.test(seg) ? seg : ''
    );
    return `${prefix}/upload/c_fill,g_face,w_${Math.round(width)},h_${Math.round(height)},q_auto,f_auto/${cleaned}`;
  }
  return url;
}

/**
 * Returns a distinct CORS-safe URL for HTML5 Canvas poster rendering so it does
 * not collide with non-CORS <img> cache entries from story cards or sliders.
 */
export function getPosterImageUrl(
  url: string | undefined,
  width = 640,
  height = 800
): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.includes('res.cloudinary.com') && trimmed.includes('/upload/')) {
    const [prefix, rest] = trimmed.split('/upload/');
    const cleaned = rest.replace(/^(?:[a-z]+_[^/,]+,?)+\/(?=v\d+\/|[^/]+)/, (seg) =>
      /^v\d+\/$/.test(seg) ? seg : ''
    );
    const sep = cleaned.includes('?') ? '&' : '?';
    return `${prefix}/upload/c_fill,g_face,w_${Math.round(width)},h_${Math.round(height)},q_90,f_jpg/${cleaned}${sep}cors=1`;
  }
  return trimmed;
}
