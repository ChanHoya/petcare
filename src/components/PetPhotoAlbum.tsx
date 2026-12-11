import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  CheckCircle2,
  Eye,
  ImagePlus,
  Images,
  RefreshCw,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  captureVideoFrameAsDataUrl,
  optimizePhotoFile,
  resolveBackdropPool,
  resolveProfilePhoto,
} from '../lib/photoUtils';
import { todayIsoDate } from '../lib/storage';
import type {
  BackdropIntensity,
  BackdropMode,
  PetBackdropSettings,
  PetPhoto,
  PetProfile,
} from '../types/petcare';
import { BACKDROP_INTENSITY_PRESETS } from './AmbientBackdrop';

interface PetPhotoAlbumProps {
  pet: PetProfile;
  photos: PetPhoto[];
  backdropSettings: PetBackdropSettings;
  onAddPhoto: (photo: Omit<PetPhoto, 'id' | 'createdAt'>) => void;
  onUpdatePhoto: (photoId: string, patch: Partial<Pick<PetPhoto, 'caption' | 'takenDate' | 'includeInRolling'>>) => void;
  onDeletePhoto: (photoId: string) => void;
  onUpdateBackdropSettings: (patch: Partial<PetBackdropSettings>) => void;
}

export function PetPhotoAlbum({
  pet,
  photos,
  backdropSettings,
  onAddPhoto,
  onUpdatePhoto,
  onDeletePhoto,
  onUpdateBackdropSettings,
}: PetPhotoAlbumProps) {
  const [notice, setNotice] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Live Camera Modal state
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [captureCaption, setCaptureCaption] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // File input refs
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);

  // Lightbox preview modal state
  const [previewPhotoId, setPreviewPhotoId] = useState<string | null>(null);
  const [editCaption, setEditCaption] = useState('');
  const [editDate, setEditDate] = useState('');

  const profilePhoto = resolveProfilePhoto(photos, backdropSettings);
  const rollingPool = resolveBackdropPool(photos, {
    ...backdropSettings,
    mode: 'rolling',
  });
  const previewPhoto = previewPhotoId ? photos.find((p) => p.id === previewPhotoId) ?? null : null;

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 4000);
  };

  const stopCameraStream = () => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
  };

  // Start / restart live WebRTC camera preview when camera modal opens
  useEffect(() => {
    if (!cameraOpen) {
      stopCameraStream();
      return;
    }

    let cancelled = false;
    setCameraReady(false);
    setCameraError(null);

    const startCamera = async () => {
      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
        setCameraError(
          '이 브라우저에서는 실시간 카메라 미리보기를 지원하지 않습니다. 아래 "기기 카메라 / 파일로 촬영" 버튼을 이용해 주세요.',
        );
        return;
      }
      try {
        stopCameraStream();
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
      } catch {
        if (!cancelled) {
          setCameraError(
            '카메라 접근 권한이 거부되었거나 연결된 카메라가 없습니다. 아래 "기기 카메라 / 파일로 촬영" 버튼으로 사진을 추가할 수 있습니다.',
          );
        }
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      stopCameraStream();
    };
  }, [cameraOpen, facingMode]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCameraOpen(false);
        setPreviewPhotoId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setIsProcessing(true);
    try {
      const files = Array.from(fileList).filter((f) => f.type.startsWith('image/') || !f.type);
      for (const file of files) {
        const dataUrl = await optimizePhotoFile(file);
        if (!dataUrl) continue;
        onAddPhoto({
          petId: pet.id,
          dataUrl,
          caption: file.name.replace(/\.[^.]+$/, '') || `${pet.name} 사진`,
          takenDate: todayIsoDate(),
          includeInRolling: true,
        });
      }
      showNotice(`${pet.name} 사진첩에 ${files.length}장의 사진을 추가했습니다.`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleShutterCapture = () => {
    if (!videoRef.current) return;
    const dataUrl = captureVideoFrameAsDataUrl(videoRef.current);
    if (!dataUrl) {
      setCameraError('카메라 화면이 아직 준비되지 않았습니다. 잠시 후 다시 촬영해 주세요.');
      return;
    }
    onAddPhoto({
      petId: pet.id,
      dataUrl,
      caption: captureCaption.trim() || `${pet.name} 촬영 사진`,
      takenDate: todayIsoDate(),
      includeInRolling: true,
    });
    setCaptureCaption('');
    setCameraOpen(false);
    showNotice(`${pet.name}의 새 사진을 촬영해 사진첩에 저장했습니다.`);
  };

  const openPreview = (photo: PetPhoto) => {
    setPreviewPhotoId(photo.id);
    setEditCaption(photo.caption);
    setEditDate(photo.takenDate);
  };

  const handleSaveCaption = (e: React.FormEvent) => {
    e.preventDefault();
    if (!previewPhoto) return;
    onUpdatePhoto(previewPhoto.id, {
      caption: editCaption.trim() || `${pet.name} 사진`,
      takenDate: editDate || previewPhoto.takenDate,
    });
    showNotice('사진 메모와 날짜를 저장했습니다.');
  };

  return (
    <div className="space-y-6">
      {/* Action & Upload Header Card */}
      <section className="surface-panel p-5 sm:p-6" aria-labelledby="photo-album-heading">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)]">
              {profilePhoto ? (
                <img
                  src={profilePhoto.dataUrl}
                  alt={`${pet.name} 대표 프로필 사진`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[var(--brand-primary)]">
                  <Images className="h-7 w-7" aria-hidden="true" />
                </div>
              )}
            </div>
            <div>
              <h2 id="photo-album-heading" className="text-lg font-bold">
                {pet.name} 사진첩 ({photos.length}장)
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                반려견 사진을 직접 촬영하거나 불러와 프로필 사진 및 은은한 서비스 배경화면으로 설정할 수 있습니다.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCameraOpen(true)}
              className="btn-primary"
              disabled={isProcessing}
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              사진 촬영하기
            </button>
            <button
              type="button"
              onClick={() => uploadInputRef.current?.click()}
              className="btn-secondary"
              disabled={isProcessing}
            >
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
              {isProcessing ? '저장 중...' : '앨범에서 불러오기'}
            </button>
            <input
              ref={uploadInputRef}
              id="pet-photo-upload-input"
              aria-label="반려견 사진 파일 선택"
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => {
                void handleFilesSelected(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
            />
            <input
              ref={nativeCameraInputRef}
              id="pet-photo-camera-input"
              aria-label="기기 카메라 촬영 입력"
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => {
                void handleFilesSelected(e.target.files);
                setCameraOpen(false);
                e.target.value = '';
              }}
              className="hidden"
            />
          </div>
        </div>

        {notice && (
          <div
            role="status"
            className="badge-safe mt-4 flex items-center gap-2 rounded-[var(--radius-md)] px-3.5 py-2.5 text-sm font-semibold"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        )}
      </section>

      {/* Ambient Background Settings Card */}
      <section className="surface-panel p-5 sm:p-6" aria-labelledby="backdrop-settings-heading">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--brand-primary)]" aria-hidden="true" />
            <h3 id="backdrop-settings-heading" className="text-base font-bold">
              은은한 서비스 배경화면 설정
            </h3>
          </div>
          <span className="text-xs font-medium text-[var(--text-muted)]">
            {photos.length === 0
              ? '사진을 추가하면 배경에 자동 적용됩니다'
              : backdropSettings.mode === 'off'
                ? '현재 배경화면 꺼짐'
                : backdropSettings.mode === 'rolling'
                  ? `롤링 대상 ${rollingPool.length}장 · ${backdropSettings.intervalSeconds}초 간격`
                  : `프로필 사진 고정 노출 중`}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Mode Selector */}
          <div>
            <div className="mb-2 text-xs font-bold text-[var(--text-secondary)]">배경 노출 방식</div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="배경 노출 방식">
              {(
                [
                  { id: 'profile', label: '프로필 사진 고정' },
                  { id: 'rolling', label: '사진첩 롤링' },
                  { id: 'off', label: '끄기' },
                ] as { id: BackdropMode; label: string }[]
              ).map((opt) => {
                const active = backdropSettings.mode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onUpdateBackdropSettings({ mode: opt.id })}
                    className={`min-h-[40px] rounded-[var(--radius-md)] border px-3 text-xs font-semibold ${
                      active
                        ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[var(--text-inverse)]'
                        : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Intensity Selector */}
          <div>
            <div className="mb-2 text-xs font-bold text-[var(--text-secondary)]">
              은은함 정도 (UX 가독성 보호)
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="배경 은은함 정도">
              {(
                [
                  { id: 'subtle', label: '은은하게 (추천)' },
                  { id: 'soft', label: '부드럽게' },
                  { id: 'clear', label: '선명하게' },
                ] as { id: BackdropIntensity; label: string }[]
              ).map((opt) => {
                const active = backdropSettings.intensity === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={backdropSettings.mode === 'off'}
                    aria-pressed={active}
                    onClick={() => onUpdateBackdropSettings({ intensity: opt.id })}
                    className={`min-h-[40px] rounded-[var(--radius-md)] border px-3 text-xs font-semibold disabled:opacity-45 ${
                      active
                        ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]'
                        : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Rolling Interval Selector */}
          <div>
            <div className="mb-2 text-xs font-bold text-[var(--text-secondary)]">
              롤링 전환 간격
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="롤링 전환 간격">
              {([5, 10, 20] as const).map((sec) => {
                const active = backdropSettings.intervalSeconds === sec;
                return (
                  <button
                    key={sec}
                    type="button"
                    disabled={backdropSettings.mode !== 'rolling'}
                    aria-pressed={active}
                    onClick={() => onUpdateBackdropSettings({ intervalSeconds: sec })}
                    className={`min-h-[40px] rounded-[var(--radius-md)] border px-3 text-xs font-semibold tabular-nums disabled:opacity-45 ${
                      active
                        ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]'
                        : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    }`}
                  >
                    {sec}초마다
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Live Backdrop Preview Strip */}
        {photos.length > 0 && backdropSettings.mode !== 'off' && profilePhoto && (
          <div className="mt-4 overflow-hidden rounded-[var(--radius-md)] border border-[var(--border-subtle)]">
            <div className="relative h-28 w-full overflow-hidden">
              <img
                src={
                  backdropSettings.mode === 'rolling' && rollingPool.length > 0
                    ? rollingPool[0].dataUrl
                    : profilePhoto.dataUrl
                }
                alt=""
                aria-hidden="true"
                className="h-full w-full object-cover object-center"
                style={{
                  filter: `blur(${BACKDROP_INTENSITY_PRESETS[backdropSettings.intensity].blurPx}px) saturate(${BACKDROP_INTENSITY_PRESETS[backdropSettings.intensity].saturate})`,
                  transform:
                    BACKDROP_INTENSITY_PRESETS[backdropSettings.intensity].blurPx > 0
                      ? 'scale(1.04)'
                      : 'none',
                }}
              />
              <div
                className="absolute inset-0"
                style={{
                  background: `linear-gradient(180deg, ${BACKDROP_INTENSITY_PRESETS[backdropSettings.intensity].veilTop} 0%, ${BACKDROP_INTENSITY_PRESETS[backdropSettings.intensity].veilBottom} 100%)`,
                }}
              />
              <div className="absolute inset-0 flex items-center justify-between px-4">
                <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-white/80 px-3.5 py-2 backdrop-blur-md">
                  <div className="text-xs font-bold text-[var(--text-primary)]">
                    실시간 배경화면 미리보기
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    {backdropSettings.mode === 'rolling'
                      ? `${rollingPool.length}장의 사진이 ${backdropSettings.intervalSeconds}초마다 은은하게 전환됩니다 (우측 하단 컨트롤로 바로 전환 가능)`
                      : '대표 프로필 사진이 서비스 전체 배경에 은은하게 표시됩니다'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        <p className="mt-3 text-xs text-[var(--text-muted)]">
          배경화면은 소프트 블러와 따뜻한 린넨 베일, 반투명 글래스 카드로 부드럽게 조화되며, 수의사 리포트 인쇄 시 배경은 자동 제외됩니다.
        </p>
      </section>

      {/* Photo Gallery Grid */}
      <section className="surface-panel p-5 sm:p-6" aria-labelledby="gallery-list-heading">
        <h3 id="gallery-list-heading" className="text-base font-bold">
          저장된 사진 ({photos.length}장)
        </h3>

        {photos.length === 0 ? (
          <div className="mt-4 rounded-[var(--radius-lg)] border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] p-8 text-center">
            <Images
              className="mx-auto h-10 w-10 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
              아직 {pet.name}의 사진첩이 비어 있습니다
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              산책하거나 쉬고 있는 우리 아이의 사진을 촬영하거나 불러오면 프로필 사진과 은은한 배경화면으로 꾸밀 수 있습니다.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button type="button" onClick={() => setCameraOpen(true)} className="btn-primary">
                <Camera className="h-4 w-4" aria-hidden="true" />
                첫 사진 촬영하기
              </button>
              <button
                type="button"
                onClick={() => uploadInputRef.current?.click()}
                className="btn-secondary"
              >
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                사진 불러오기
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((photo) => {
              const isProfile = profilePhoto?.id === photo.id;
              return (
                <article
                  key={photo.id}
                  className={`overflow-hidden rounded-[var(--radius-lg)] border bg-[var(--bg-canvas)] ${
                    isProfile ? 'border-[var(--brand-primary)]' : 'border-[var(--border-subtle)]'
                  }`}
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--bg-subtle)]">
                    <img
                      src={photo.dataUrl}
                      alt={photo.caption}
                      className="h-full w-full object-cover"
                    />
                    {isProfile && (
                      <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-[var(--brand-primary)] px-2.5 py-1 text-[11px] font-bold text-white shadow-xs">
                        <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                        대표 프로필
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => openPreview(photo)}
                      aria-label={`${photo.caption} 크게 보기 및 편집`}
                      className="absolute right-2.5 bottom-2.5 inline-flex min-h-[36px] items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold text-white hover:bg-black/75"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      보기·편집
                    </button>
                  </div>

                  <div className="space-y-3 p-3.5">
                    <div>
                      <div className="truncate text-sm font-bold text-[var(--text-primary)]">
                        {photo.caption}
                      </div>
                      <div className="text-xs text-[var(--text-muted)] tabular-nums">
                        {photo.takenDate}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateBackdropSettings({ profilePhotoId: photo.id });
                          showNotice(`"${photo.caption}"을(를) 대표 프로필 사진으로 지정했습니다.`);
                        }}
                        aria-pressed={isProfile}
                        className={`inline-flex min-h-[38px] items-center gap-1 rounded-[var(--radius-md)] border px-2.5 text-xs font-semibold ${
                          isProfile
                            ? 'badge-safe'
                            : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--brand-primary)]'
                        }`}
                      >
                        {isProfile ? (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Star className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {isProfile ? '프로필 적용됨' : '프로필 지정'}
                      </button>

                      <label className="flex min-h-[38px] cursor-pointer items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
                        <input
                          type="checkbox"
                          checked={photo.includeInRolling}
                          onChange={(e) =>
                            onUpdatePhoto(photo.id, { includeInRolling: e.target.checked })
                          }
                          className="h-4 w-4 accent-[var(--brand-primary)]"
                        />
                        배경 롤링
                      </label>

                      <button
                        type="button"
                        onClick={() => {
                          onDeletePhoto(photo.id);
                          showNotice('사진첩에서 사진을 삭제했습니다.');
                        }}
                        aria-label={`${photo.caption} 삭제`}
                        className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-[var(--radius-md)] text-[var(--text-muted)] hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger-text)]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Live Camera Capture Modal */}
      {cameraOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="camera-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
        >
          <div className="surface-panel w-full max-w-lg space-y-4 p-5">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2">
                <Camera className="h-5 w-5 text-[var(--brand-primary)]" aria-hidden="true" />
                <h2 id="camera-modal-title" className="text-base font-bold">
                  {pet.name} 사진 촬영하기
                </h2>
              </div>
              <button
                type="button"
                aria-label="카메라 창 닫기"
                onClick={() => setCameraOpen(false)}
                className="rounded-full p-2 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {cameraError ? (
              <div className="rounded-[var(--radius-md)] border border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] p-4 text-sm text-[var(--status-warn-text)]">
                <p>{cameraError}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => nativeCameraInputRef.current?.click()}
                    className="btn-primary"
                  >
                    <Camera className="h-4 w-4" aria-hidden="true" />
                    기기 카메라 / 파일로 촬영
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[var(--radius-md)] bg-black">
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    autoPlay
                    onLoadedMetadata={() => setCameraReady(true)}
                    className="h-full w-full object-cover"
                  />
                  {!cameraReady && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/70 px-4 text-center text-xs font-medium text-white">
                      카메라 권한 확인 및 연결 중입니다...
                    </div>
                  )}
                </div>
                <div>
                  <label htmlFor="capture-caption-input" className="mb-1 block text-xs font-semibold">
                    사진 메모 (선택)
                  </label>
                  <input
                    id="capture-caption-input"
                    type="text"
                    value={captureCaption}
                    onChange={(e) => setCaptureCaption(e.target.value)}
                    placeholder={`예: ${pet.name} 산책 후 낮잠`}
                    className="input-field"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
                    }
                    className="btn-secondary text-xs"
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    전·후면 전환
                  </button>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => nativeCameraInputRef.current?.click()}
                      className="btn-secondary text-xs"
                    >
                      기기 카메라 앱
                    </button>
                    <button
                      type="button"
                      onClick={handleShutterCapture}
                      disabled={!cameraReady}
                      className="btn-primary"
                    >
                      <Camera className="h-4 w-4" aria-hidden="true" />
                      촬영 저장
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Photo Lightbox & Caption Editor Modal */}
      {previewPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="photo-preview-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="surface-panel w-full max-w-xl space-y-4 p-5">
            <div className="flex items-center justify-between">
              <h2 id="photo-preview-title" className="text-base font-bold">
                {previewPhoto.caption}
              </h2>
              <button
                type="button"
                aria-label="미리보기 닫기"
                onClick={() => setPreviewPhotoId(null)}
                className="rounded-full p-2 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="max-h-[52vh] overflow-hidden rounded-[var(--radius-md)] bg-[var(--bg-subtle)]">
              <img
                src={previewPhoto.dataUrl}
                alt={previewPhoto.caption}
                className="mx-auto max-h-[52vh] w-full object-contain"
              />
            </div>

            <form onSubmit={handleSaveCaption} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label htmlFor="edit-photo-caption" className="mb-1 block text-xs font-semibold">
                  사진 메모
                </label>
                <input
                  id="edit-photo-caption"
                  type="text"
                  value={editCaption}
                  onChange={(e) => setEditCaption(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label htmlFor="edit-photo-date" className="mb-1 block text-xs font-semibold">
                  촬영 날짜
                </label>
                <input
                  id="edit-photo-date"
                  type="date"
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  className="input-field tabular-nums"
                />
              </div>
              <div className="flex justify-end gap-2 sm:col-span-3">
                <button
                  type="button"
                  onClick={() => setPreviewPhotoId(null)}
                  className="btn-secondary"
                >
                  닫기
                </button>
                <button type="submit" className="btn-primary">
                  메모 저장
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
