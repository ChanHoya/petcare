import { useEffect, useMemo, useState } from 'react';
import { resolveBackdropPool } from '../lib/photoUtils';
import type { BackdropIntensity, PetBackdropSettings, PetPhoto } from '../types/petcare';

interface AmbientBackdropProps {
  photos: PetPhoto[];
  settings: PetBackdropSettings;
}

const INTENSITY_STYLES: Record<
  BackdropIntensity,
  { imageOpacity: number; blurPx: number; veilToken: string }
> = {
  subtle: {
    imageOpacity: 0.24,
    blurPx: 12,
    veilToken: 'var(--backdrop-veil-subtle)',
  },
  soft: {
    imageOpacity: 0.36,
    blurPx: 6,
    veilToken: 'var(--backdrop-veil-soft)',
  },
  clear: {
    imageOpacity: 0.48,
    blurPx: 2,
    veilToken: 'var(--backdrop-veil-clear)',
  },
};

export function AmbientBackdrop({ photos, settings }: AmbientBackdropProps) {
  const pool = useMemo(() => resolveBackdropPool(photos, settings), [photos, settings]);
  const [activeIndex, setActiveIndex] = useState(0);

  // Reset index when pool changes
  useEffect(() => {
    setActiveIndex(0);
  }, [pool.length, settings.mode, settings.profilePhotoId]);

  // Gentle rolling cross-fade timer (pauses automatically when prefers-reduced-motion is enabled)
  useEffect(() => {
    if (settings.mode !== 'rolling' || pool.length <= 1) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % pool.length);
    }, settings.intervalSeconds * 1000);

    return () => window.clearInterval(timer);
  }, [settings.mode, settings.intervalSeconds, pool.length]);

  if (pool.length === 0) return null;

  const safeIndex = activeIndex % pool.length;
  const preset = INTENSITY_STYLES[settings.intensity] ?? INTENSITY_STYLES.subtle;

  return (
    <div
      aria-hidden="true"
      data-testid="ambient-backdrop"
      data-mode={settings.mode}
      data-intensity={settings.intensity}
      data-active-photo-id={pool[safeIndex].id}
      className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {pool.map((photo, idx) => {
        const isCurrent = idx === safeIndex;
        return (
          <img
            key={photo.id}
            src={photo.dataUrl}
            alt=""
            className="ambient-backdrop-img absolute inset-0 h-full w-full object-cover object-center"
            style={{
              opacity: isCurrent ? preset.imageOpacity : 0,
              filter: `blur(${preset.blurPx}px) saturate(0.92)`,
              transform: 'scale(1.05)',
            }}
          />
        );
      })}

      {/* Warm linen readability veil protecting foreground contrast & UX calm */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(circle at 82% 18%, transparent 0%, ${preset.veilToken} 62%), linear-gradient(180deg, ${preset.veilToken} 0%, var(--bg-canvas) 96%)`,
          opacity: 0.92,
        }}
      />
    </div>
  );
}
