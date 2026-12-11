import type { PetBackdropSettings, PetPhoto } from '../types/petcare';
import { DEFAULT_BACKDROP_SETTINGS } from '../types/petcare';

const MAX_DIMENSION = 1280;
const JPEG_QUALITY = 0.8;

/**
 * Reads an image File/Blob and downscales it via canvas so photos stay crisp
 * yet lightweight (~60-140KB) for browser storage. Falls back to raw FileReader
 * dataUrl in non-canvas test environments (e.g. jsdom).
 */
export async function optimizePhotoFile(file: File | Blob): Promise<string> {
  const rawDataUrl = await readBlobAsDataUrl(file);

  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return rawDataUrl;
  }

  // Fast exit in environments without 2D canvas support (e.g. jsdom tests)
  try {
    const probe = document.createElement('canvas');
    if (typeof probe.getContext !== 'function' || !probe.getContext('2d')) {
      return rawDataUrl;
    }
  } catch {
    return rawDataUrl;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const timeout = window.setTimeout(() => resolve(rawDataUrl), 1500);

    img.onload = () => {
      window.clearTimeout(timeout);
      try {
        const { width, height } = img;
        if (!width || !height) {
          resolve(rawDataUrl);
          return;
        }
        const scale = Math.min(1, MAX_DIMENSION / Math.max(width, height));
        const targetW = Math.max(1, Math.round(width * scale));
        const targetH = Math.max(1, Math.round(height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const compressed = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
        resolve(compressed && compressed.startsWith('data:image/') ? compressed : rawDataUrl);
      } catch {
        resolve(rawDataUrl);
      }
    };

    img.onerror = () => {
      window.clearTimeout(timeout);
      resolve(rawDataUrl);
    };

    img.src = rawDataUrl;
  });
}

export function captureVideoFrameAsDataUrl(video: HTMLVideoElement): string | null {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) return null;

  const scale = Math.min(1, MAX_DIMENSION / Math.max(vw, vh));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(vw * scale));
  canvas.height = Math.max(1, Math.round(vh * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', JPEG_QUALITY);
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error('사진을 읽지 못했습니다.'));
    reader.readAsDataURL(blob);
  });
}

export function getPetBackdropSettings(
  map: Record<string, PetBackdropSettings> | undefined,
  petId: string,
): PetBackdropSettings {
  return map?.[petId] ?? DEFAULT_BACKDROP_SETTINGS;
}

export function resolveProfilePhoto(
  photos: PetPhoto[],
  settings: PetBackdropSettings,
): PetPhoto | null {
  if (photos.length === 0) return null;
  if (settings.profilePhotoId) {
    const found = photos.find((p) => p.id === settings.profilePhotoId);
    if (found) return found;
  }
  return photos[0];
}

export function resolveBackdropPool(
  photos: PetPhoto[],
  settings: PetBackdropSettings,
): PetPhoto[] {
  if (settings.mode === 'off' || photos.length === 0) return [];
  if (settings.mode === 'profile') {
    const profile = resolveProfilePhoto(photos, settings);
    return profile ? [profile] : [];
  }
  // Rolling mode: use photos marked includeInRolling; if none checked, fall back to all photos
  const selected = photos.filter((p) => p.includeInRolling);
  return selected.length > 0 ? selected : photos;
}
