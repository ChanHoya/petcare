import { useEffect, useMemo, useState } from 'react';
import { Pause, Play, SkipForward } from 'lucide-react';
import { resolveBackdropPool } from '../lib/photoUtils';
import type { BackdropIntensity, PetBackdropSettings, PetPhoto } from '../types/petcare';

interface AmbientBackdropProps {
  photos: PetPhoto[];
  settings: PetBackdropSettings;
}

export const BACKDROP_INTENSITY_PRESETS: Record<
  BackdropIntensity,
  { blurPx: number; veilTop: string; veilBottom: string; saturate: number }
> = {
  subtle: {
    blurPx: 3,
    veilTop: 'var(--backdrop-veil-subtle)',
    veilBottom: 'var(--backdrop-veil-subtle-bottom)',
    saturate: 0.94,
  },
  soft: {
    blurPx: 1.5,
    veilTop: 'var(--backdrop-veil-soft)',
    veilBottom: 'var(--backdrop-veil-soft-bottom)',
    saturate: 0.98,
  },
  clear: {
    blurPx: 0,
    veilTop: 'var(--backdrop-veil-clear)',
    veilBottom: 'var(--backdrop-veil-clear-bottom)',
    saturate: 1,
  },
};

export function AmbientBackdrop({ photos, settings }: AmbientBackdropProps) {
  const pool = useMemo(() => resolveBackdropPool(photos, settings), [photos, settings]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const poolKey = pool.map((p) => p.id).join('|');

  // Keep activeIndex in bounds when pool or mode changes
  useEffect(() => {
    setActiveIndex(0);
  }, [poolKey, settings.mode, settings.profilePhotoId]);

  // Automatic rolling timer when mode === 'rolling' and >= 2 photos exist
  useEffect(() => {
    if (settings.mode !== 'rolling' || pool.length <= 1 || paused) return;

    const intervalMs = Math.max(3, Number(settings.intervalSeconds) || 10) * 1000;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % pool.length);
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [settings.mode, settings.intervalSeconds, pool.length, paused]);

  if (pool.length === 0) return null;

  const safeIndex = activeIndex % pool.length;
  const activePhoto = pool[safeIndex];
  const preset = BACKDROP_INTENSITY_PRESETS[settings.intensity] ?? BACKDROP_INTENSITY_PRESETS.subtle;

  const handleNext = () => {
    if (pool.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % pool.length);
  };

  return (
    <>
      <div
        aria-hidden="true"
        data-testid="ambient-backdrop"
        data-mode={settings.mode}
        data-intensity={settings.intensity}
        data-active-photo-id={activePhoto.id}
        data-active-index={safeIndex}
        data-pool-size={pool.length}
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
                opacity: isCurrent ? 1 : 0,
                filter:
                  preset.blurPx > 0
                    ? `blur(${preset.blurPx}px) saturate(${preset.saturate})`
                    : `saturate(${preset.saturate})`,
                transform: preset.blurPx > 0 ? 'scale(1.03)' : 'none',
              }}
            />
          );
        })}

        {/* Single balanced warm linen veil preserving readability while keeping photo gently visible */}
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(180deg, ${preset.veilTop} 0%, ${preset.veilBottom} 100%)`,
          }}
        />
      </div>

      {/* Unobtrusive floating rolling controller pill when rolling >= 2 photos */}
      {settings.mode === 'rolling' && pool.length > 1 && (
        <aside
          aria-label="배경 롤링 컨트롤"
          className="no-print fixed right-4 bottom-20 z-20 flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 px-3 py-1.5 text-xs text-[var(--text-secondary)] shadow-[var(--shadow-sm)] backdrop-blur-md lg:bottom-4"
        >
          <span className="max-w-[140px] truncate font-medium tabular-nums">
            배경 {safeIndex + 1}/{pool.length} · {activePhoto.caption}
          </span>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? '배경 롤링 재생' : '배경 롤링 일시정지'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            {paused ? (
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="다음 배경 사진으로 전환"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </aside>
      )}
    </>
  );
}
