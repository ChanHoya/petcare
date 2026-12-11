import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Dog,
  Download,
  Images,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { DISEASE_GUIDES } from '../data/diseases';
import { getPetBackdropSettings, resolveProfilePhoto } from '../lib/photoUtils';
import type {
  BaselineAppetite,
  BaselineCognition,
  BaselineDefecation,
  BaselineDental,
  BaselineHearing,
  BaselineMobility,
  BaselineThirst,
  BaselineUrination,
  BaselineVision,
  PetBackdropSettings,
  PetBaselineStatus,
  PetPhoto,
  PetProfile,
} from '../types/petcare';
import { getLifeStageLabel } from '../types/petcare';
import { PetPhotoAlbum } from './PetPhotoAlbum';

export type PetsSubTab = 'profile' | 'album';

interface PetsAndSettingsProps {
  pets: PetProfile[];
  activePetId: string;
  photos: PetPhoto[];
  backdropSettingsMap: Record<string, PetBackdropSettings>;
  initialSubTab?: PetsSubTab;
  initialNewPetMode?: boolean;
  onConsumeNewPetMode?: () => void;
  onSelectPet: (petId: string) => void;
  onSavePet: (pet: PetProfile) => void;
  onDeletePet: (petId: string) => void;
  onDeleteSamplePets: (keepPetId?: string) => void;
  onAddPhoto: (photo: Omit<PetPhoto, 'id' | 'createdAt'>) => void;
  onUpdatePhoto: (
    photoId: string,
    patch: Partial<Pick<PetPhoto, 'caption' | 'takenDate' | 'includeInRolling'>>,
  ) => void;
  onDeletePhoto: (photoId: string) => void;
  onUpdateBackdropSettings: (petId: string, patch: Partial<PetBackdropSettings>) => void;
  onExportJson: () => void;
  onImportJson: (jsonText: string) => boolean;
  onResetSampleData: () => void;
}

const DEFAULT_BASELINE: PetBaselineStatus = {
  vision: 'normal',
  hearing: 'normal',
  dental: 'good',
  mobility: 'normal',
  appetite: 'normal',
  thirst: 'normal',
  urination: 'normal',
  defecation: 'normal',
  cognition: 'normal',
};

export function PetsAndSettings({
  pets,
  activePetId,
  photos,
  backdropSettingsMap,
  initialSubTab = 'profile',
  initialNewPetMode = false,
  onConsumeNewPetMode,
  onSelectPet,
  onSavePet,
  onDeletePet,
  onDeleteSamplePets,
  onAddPhoto,
  onUpdatePhoto,
  onDeletePhoto,
  onUpdateBackdropSettings,
  onExportJson,
  onImportJson,
  onResetSampleData,
}: PetsAndSettingsProps) {
  const activePet = pets.find((p) => p.id === activePetId) ?? pets[0];
  const activePetPhotos = photos.filter((p) => p.petId === activePet.id);
  const activeBackdropSettings = getPetBackdropSettings(backdropSettingsMap, activePet.id);
  const [subTab, setSubTab] = useState<PetsSubTab>(initialNewPetMode ? 'profile' : initialSubTab);
  const samplePets = pets.filter((p) => p.isSample);
  const realPets = pets.filter((p) => !p.isSample);

  const [editingId, setEditingId] = useState<string | null>(
    initialNewPetMode ? null : activePet.id,
  );
  const [name, setName] = useState(initialNewPetMode ? '' : activePet.name);
  const [breed, setBreed] = useState(initialNewPetMode ? '' : activePet.breed);
  const [ageYears, setAgeYears] = useState(initialNewPetMode ? '10' : String(activePet.ageYears));
  const [sex, setSex] = useState<'male' | 'female'>(initialNewPetMode ? 'female' : activePet.sex);
  const [neutered, setNeutered] = useState(initialNewPetMode ? true : activePet.neutered);
  const [weightKg, setWeightKg] = useState(initialNewPetMode ? '4.0' : String(activePet.weightKg));
  const [pastHistory, setPastHistory] = useState(initialNewPetMode ? '' : activePet.pastHistory);
  const [chronicConditions, setChronicConditions] = useState<string[]>(
    initialNewPetMode ? [] : activePet.chronicConditions,
  );
  const [hospitalName, setHospitalName] = useState(
    initialNewPetMode ? '' : activePet.hospitalName,
  );
  const [vetName, setVetName] = useState(initialNewPetMode ? '' : activePet.vetName);
  const [baseline, setBaseline] = useState<PetBaselineStatus>(
    initialNewPetMode ? DEFAULT_BASELINE : activePet.baseline,
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Sample persona deletion confirmation modal state
  const [sampleCleanupModal, setSampleCleanupModal] = useState<{
    open: boolean;
    newlyRegisteredPet?: PetProfile;
  }>({ open: false });

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const loadPetIntoForm = (pet: PetProfile) => {
    setEditingId(pet.id);
    setName(pet.name);
    setBreed(pet.breed);
    setAgeYears(String(pet.ageYears));
    setSex(pet.sex);
    setNeutered(pet.neutered);
    setWeightKg(String(pet.weightKg));
    setPastHistory(pet.pastHistory);
    setChronicConditions(pet.chronicConditions);
    setHospitalName(pet.hospitalName);
    setVetName(pet.vetName);
    setBaseline(pet.baseline);
  };

  const startNewPet = () => {
    setEditingId(null);
    setName('');
    setBreed('');
    setAgeYears('10');
    setSex('female');
    setNeutered(true);
    setWeightKg('4.0');
    setPastHistory('');
    setChronicConditions([]);
    setHospitalName('');
    setVetName('');
    setBaseline(DEFAULT_BASELINE);
    window.setTimeout(() => nameInputRef.current?.focus(), 0);
  };

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    if (initialNewPetMode) {
      setSubTab('profile');
      startNewPet();
      onConsumeNewPetMode?.();
    }
  }, [initialNewPetMode, onConsumeNewPetMode]);

  useEffect(() => {
    if (editingId !== null && (editingId !== activePet.id || !pets.some((p) => p.id === editingId))) {
      loadPetIntoForm(activePet);
    }
  }, [activePet, editingId, pets]);

  useEffect(() => {
    if (!sampleCleanupModal.open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSampleCleanupModal({ open: false });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sampleCleanupModal.open]);

  const toggleCondition = (id: string) => {
    setChronicConditions((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id],
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !breed.trim()) return;
    const isCreatingNew = editingId === null;
    const existingPet = editingId ? pets.find((p) => p.id === editingId) : undefined;

    const petObj: PetProfile = {
      id: editingId ?? `pet-${Date.now()}`,
      name: name.trim(),
      breed: breed.trim(),
      ageYears: Math.max(0, Number(ageYears) || 0),
      sex,
      neutered,
      weightKg: Math.max(0.5, Number(weightKg) || 1),
      pastHistory: pastHistory.trim(),
      chronicConditions,
      hospitalName: hospitalName.trim(),
      vetName: vetName.trim(),
      baseline,
      isSample: existingPet?.isSample ? true : false,
    };

    onSavePet(petObj);
    setEditingId(petObj.id);

    // If user just registered a new real pet while sample personas exist, prompt to confirm deleting sample personas
    if (isCreatingNew && samplePets.length > 0) {
      setSampleCleanupModal({ open: true, newlyRegisteredPet: petObj });
      setNotice(`${petObj.name} 등록이 완료되었습니다. 예시 페르소나 삭제 여부를 선택해 주세요.`);
    } else {
      setNotice(`${petObj.name} 프로필과 9대 기초 상태 평가를 저장했습니다.`);
      window.setTimeout(() => setNotice(null), 4000);
    }
  };

  const handleConfirmDeleteSamples = () => {
    const keepId = sampleCleanupModal.newlyRegisteredPet?.id ?? realPets[0]?.id;
    const keepName = sampleCleanupModal.newlyRegisteredPet?.name ?? realPets[0]?.name ?? '내 반려견';
    onDeleteSamplePets(keepId);
    setSampleCleanupModal({ open: false });
    setNotice(`예시 페르소나를 모두 삭제하고 내 반려견(${keepName})만 목록에 남겼습니다.`);
    window.setTimeout(() => setNotice(null), 5000);
  };

  const handleKeepSamples = () => {
    const petName = sampleCleanupModal.newlyRegisteredPet?.name;
    setSampleCleanupModal({ open: false });
    setNotice(
      petName
        ? `${petName} 등록을 완료했습니다. 예시 페르소나는 언제든 상단 버튼으로 삭제할 수 있습니다.`
        : '예시 페르소나를 유지했습니다.',
    );
    window.setTimeout(() => setNotice(null), 4000);
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImportJson(String(reader.result ?? ''));
      setNotice(
        ok
          ? '백업 JSON 파일에서 건강 데이터를 복원했습니다.'
          : '올바른 펫케어 백업 JSON 형식이 아닙니다.',
      );
      window.setTimeout(() => setNotice(null), 4000);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold">반려견 프로필 · 사진첩 & 데이터 관리</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            내 반려견 프로필·사진첩을 관리하고 대표 프로필 사진 또는 사진첩 롤링을 은은한 배경화면으로 설정할 수 있습니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <nav
            aria-label="반려견 관리 영역"
            className="flex gap-1 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1"
          >
            <button
              type="button"
              onClick={() => setSubTab('profile')}
              aria-current={subTab === 'profile' ? 'page' : undefined}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-sm)] px-3 py-1.5 text-sm font-semibold ${
                subTab === 'profile'
                  ? 'bg-[var(--bg-surface)] text-[var(--brand-primary)] shadow-[var(--shadow-xs)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Dog className="h-4 w-4" aria-hidden="true" />
              프로필 & 9대 평가
            </button>
            <button
              type="button"
              onClick={() => setSubTab('album')}
              aria-current={subTab === 'album' ? 'page' : undefined}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-sm)] px-3 py-1.5 text-sm font-semibold ${
                subTab === 'album'
                  ? 'bg-[var(--bg-surface)] text-[var(--brand-primary)] shadow-[var(--shadow-xs)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Images className="h-4 w-4" aria-hidden="true" />
              사진첩 & 배경 ({activePetPhotos.length})
            </button>
          </nav>

          {subTab === 'profile' && (
            <button type="button" onClick={startNewPet} className="btn-primary shrink-0">
              <Plus className="h-4 w-4" aria-hidden="true" />내 반려견 등록하기
            </button>
          )}
        </div>
      </header>

      {subTab === 'album' ? (
        <PetPhotoAlbum
          pet={activePet}
          photos={activePetPhotos}
          backdropSettings={activeBackdropSettings}
          onAddPhoto={onAddPhoto}
          onUpdatePhoto={onUpdatePhoto}
          onDeletePhoto={onDeletePhoto}
          onUpdateBackdropSettings={(patch) => onUpdateBackdropSettings(activePet.id, patch)}
        />
      ) : (
        <>

      {/* Sample Persona Status Banner */}
      {samplePets.length > 0 && (
        <section
          aria-label="예시 페르소나 관리 안내"
          className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)] p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            <Sparkles
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--brand-primary)]"
              aria-hidden="true"
            />
            <div>
              <div className="text-sm font-bold text-[var(--brand-primary)]">
                {realPets.length === 0
                  ? `예시 페르소나 ${samplePets.length}마리가 기본 등록되어 있습니다`
                  : `내 반려견 ${realPets.length}마리 외에 예시 페르소나 ${samplePets.length}마리가 남아 있습니다`}
              </div>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {realPets.length === 0
                  ? '상단의 "내 반려견 등록하기"로 우리 아이를 등록하면 예시 페르소나 삭제 확인창이 자동으로 표시됩니다.'
                  : '예시 페르소나와 샘플 기록을 일괄 삭제하면 내 반려견만 목록에 남길 수 있습니다.'}
              </p>
            </div>
          </div>
          {realPets.length > 0 && (
            <button
              type="button"
              onClick={() => setSampleCleanupModal({ open: true })}
              className="btn-secondary shrink-0 !border-[var(--status-danger-border)] !text-[var(--status-danger-text)]"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              예시 페르소나 모두 삭제
            </button>
          )}
        </section>
      )}

      {notice && (
        <div
          role="status"
          className="badge-safe flex items-center gap-2 rounded-[var(--radius-md)] px-4 py-3 text-sm font-semibold"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {/* Registered Pets List */}
      <section aria-label="등록된 반려견 목록" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {pets.map((p) => {
          const isActive = p.id === activePetId;
          const petPhotos = photos.filter((ph) => ph.petId === p.id);
          const petAvatar = resolveProfilePhoto(
            petPhotos,
            getPetBackdropSettings(backdropSettingsMap, p.id),
          );
          return (
            <div
              key={p.id}
              className={`rounded-[var(--radius-lg)] border p-4 ${
                isActive
                  ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-3">
                  {petAvatar && (
                    <img
                      src={petAvatar.dataUrl}
                      alt={`${p.name} 프로필 사진`}
                      className="h-11 w-11 shrink-0 rounded-full border border-[var(--brand-primary-border)] object-cover"
                    />
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-base font-bold">{p.name}</span>
                      {p.isSample ? (
                        <span className="badge-info rounded-full px-2 py-0.5 text-[11px] font-semibold">
                          예시 페르소나
                        </span>
                      ) : (
                        <span className="badge-safe rounded-full px-2 py-0.5 text-[11px] font-semibold">
                          내 반려견
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-xs text-[var(--text-secondary)]">
                      {p.breed} · {p.ageYears}세 · {p.weightKg}kg
                    </div>
                    <div className="mt-0.5 text-xs font-medium text-[var(--brand-primary)]">
                      {getLifeStageLabel(p.ageYears)}
                    </div>
                  </div>
                </div>
                {pets.length > 1 && (
                  <button
                    type="button"
                    aria-label={`${p.name} 프로필 삭제`}
                    onClick={() => onDeletePet(p.id)}
                    className="rounded p-2 text-[var(--text-muted)] hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger-text)]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onSelectPet(p.id);
                    loadPetIntoForm(p);
                  }}
                  className={
                    isActive
                      ? 'btn-primary !min-h-[38px] flex-1 text-xs'
                      : 'btn-secondary !min-h-[38px] flex-1 text-xs'
                  }
                >
                  {isActive ? '현재 관리 중' : '선택 및 수정'}
                </button>
              </div>
            </div>
          );
        })}
      </section>

      {/* Profile + 9-Domain Baseline Editor */}
      <form onSubmit={handleSubmit} className="surface-panel space-y-6 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h2 className="text-lg font-bold">
              {editingId ? `${name || '반려견'} 정보 및 9대 기초 상태 수정` : '내 반려견 새로 등록하기'}
            </h2>
            {!editingId && samplePets.length > 0 && (
              <p className="mt-0.5 text-xs text-[var(--brand-primary)]">
                등록을 완료하면 기존 예시 페르소나({samplePets.map((s) => s.name).join(', ')})를 삭제하고 내 반려견만 남길지 확인합니다.
              </p>
            )}
          </div>
          {!editingId && (
            <button
              type="button"
              onClick={() => loadPetIntoForm(activePet)}
              className="btn-secondary !min-h-[36px] text-xs"
            >
              수정 모드로 돌아가기
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="pet-name" className="mb-1 block text-sm font-semibold">
              이름 (필수)
            </label>
            <input
              ref={nameInputRef}
              id="pet-name"
              name="petName"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="예: 초코, 두부"
              className="input-field"
            />
          </div>
          <div>
            <label htmlFor="pet-breed" className="mb-1 block text-sm font-semibold">
              견종 (필수)
            </label>
            <input
              id="pet-breed"
              name="petBreed"
              type="text"
              required
              value={breed}
              onChange={(e) => setBreed(e.target.value)}
              placeholder="예: 토이푸들, 말티즈, 시츄"
              className="input-field"
            />
          </div>
          <div>
            <label htmlFor="pet-age" className="mb-1 block text-sm font-semibold">
              나이 (세)
            </label>
            <input
              id="pet-age"
              name="petAge"
              type="number"
              min={0}
              max={30}
              value={ageYears}
              onChange={(e) => setAgeYears(e.target.value)}
              className="input-field tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="pet-weight" className="mb-1 block text-sm font-semibold">
              현재 체중 (kg)
            </label>
            <input
              id="pet-weight"
              name="petWeight"
              type="number"
              step="0.1"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              className="input-field tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="pet-sex" className="mb-1 block text-sm font-semibold">
              성별
            </label>
            <select
              id="pet-sex"
              name="petSex"
              value={sex}
              onChange={(e) => setSex(e.target.value as 'male' | 'female')}
              className="input-field"
            >
              <option value="female">여아</option>
              <option value="male">남아</option>
            </select>
          </div>
          <div className="flex items-end pb-2">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
              <input
                id="pet-neutered"
                name="petNeutered"
                type="checkbox"
                checked={neutered}
                onChange={(e) => setNeutered(e.target.checked)}
                className="h-4 w-4 accent-[var(--brand-primary)]"
              />
              중성화 완료
            </label>
          </div>
          <div>
            <label htmlFor="pet-hospital" className="mb-1 block text-sm font-semibold">
              다니는 동물병원
            </label>
            <input
              id="pet-hospital"
              name="petHospital"
              type="text"
              value={hospitalName}
              onChange={(e) => setHospitalName(e.target.value)}
              placeholder="병원명"
              className="input-field"
            />
          </div>
          <div>
            <label htmlFor="pet-vet" className="mb-1 block text-sm font-semibold">
              담당 수의사
            </label>
            <input
              id="pet-vet"
              name="petVet"
              type="text"
              value={vetName}
              onChange={(e) => setVetName(e.target.value)}
              placeholder="수의사명"
              className="input-field"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label htmlFor="pet-history" className="mb-1 block text-sm font-semibold">
              과거 병력 및 특이사항
            </label>
            <textarea
              id="pet-history"
              name="petHistory"
              rows={2}
              value={pastHistory}
              onChange={(e) => setPastHistory(e.target.value)}
              placeholder="수술 이력, 알레르기, 과거 진단 질환 등"
              className="input-field"
            />
          </div>
        </div>

        {/* Chronic Conditions Multi-Select (connects to Care Content Hub) */}
        <fieldset>
          <legend className="text-sm font-bold">
            현재 관리 중이거나 관심 있는 질환 (맞춤 케어 콘텐츠·AI 상담과 자동 연결)
          </legend>
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {DISEASE_GUIDES.map((d) => (
              <label
                key={d.id}
                className="flex cursor-pointer items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium"
              >
                <input
                  type="checkbox"
                  checked={chronicConditions.includes(d.id)}
                  onChange={() => toggleCondition(d.id)}
                  className="h-4 w-4 accent-[var(--brand-primary)]"
                />
                <span>
                  [{d.categoryLabel}] {d.name.split('(')[0]}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {/* 9-Domain Senior Dog Baseline Assessment */}
        <fieldset className="border-t border-[var(--border-subtle)] pt-5">
          <legend className="text-sm font-bold">노령견 9대 기초 상태 평가</legend>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="base-vision" className="mb-1 block text-xs font-semibold">시력</label>
              <select
                id="base-vision"
                value={baseline.vision}
                onChange={(e) => setBaseline({ ...baseline, vision: e.target.value as BaselineVision })}
                className="input-field text-sm"
              >
                <option value="normal">정상</option>
                <option value="reduced">저하</option>
                <option value="blind">거의 보이지 않음</option>
              </select>
            </div>
            <div>
              <label htmlFor="base-hearing" className="mb-1 block text-xs font-semibold">청력</label>
              <select
                id="base-hearing"
                value={baseline.hearing}
                onChange={(e) => setBaseline({ ...baseline, hearing: e.target.value as BaselineHearing })}
                className="input-field text-sm"
              >
                <option value="normal">정상</option>
                <option value="reduced">저하</option>
                <option value="deaf">거의 들리지 않음</option>
              </select>
            </div>
            <div>
              <label htmlFor="base-dental" className="mb-1 block text-xs font-semibold">치아</label>
              <select
                id="base-dental"
                value={baseline.dental}
                onChange={(e) => setBaseline({ ...baseline, dental: e.target.value as BaselineDental })}
                className="input-field text-sm"
              >
                <option value="good">양호</option>
                <option value="fair">보통</option>
                <option value="poor">불량</option>
              </select>
            </div>
            <div>
              <label htmlFor="base-mobility" className="mb-1 block text-xs font-semibold">보행</label>
              <select
                id="base-mobility"
                value={baseline.mobility}
                onChange={(e) => setBaseline({ ...baseline, mobility: e.target.value as BaselineMobility })}
                className="input-field text-sm"
              >
                <option value="normal">정상</option>
                <option value="uncomfortable">불편</option>
                <option value="needs_support">부축 필요</option>
              </select>
            </div>
            <div>
              <label htmlFor="base-appetite" className="mb-1 block text-xs font-semibold">식욕</label>
              <select
                id="base-appetite"
                value={baseline.appetite}
                onChange={(e) => setBaseline({ ...baseline, appetite: e.target.value as BaselineAppetite })}
                className="input-field text-sm"
              >
                <option value="normal">정상</option>
                <option value="reduced">감소</option>
                <option value="minimal">거의 먹지 않음</option>
              </select>
            </div>
            <div>
              <label htmlFor="base-thirst" className="mb-1 block text-xs font-semibold">음수</label>
              <select
                id="base-thirst"
                value={baseline.thirst}
                onChange={(e) => setBaseline({ ...baseline, thirst: e.target.value as BaselineThirst })}
                className="input-field text-sm"
              >
                <option value="normal">정상</option>
                <option value="increased">증가</option>
                <option value="decreased">감소</option>
              </select>
            </div>
            <div>
              <label htmlFor="base-urination" className="mb-1 block text-xs font-semibold">배뇨</label>
              <select
                id="base-urination"
                value={baseline.urination}
                onChange={(e) => setBaseline({ ...baseline, urination: e.target.value as BaselineUrination })}
                className="input-field text-sm"
              >
                <option value="normal">정상</option>
                <option value="accident">실수 있음</option>
                <option value="incontinence">요실금 의심</option>
              </select>
            </div>
            <div>
              <label htmlFor="base-defecation" className="mb-1 block text-xs font-semibold">배변</label>
              <select
                id="base-defecation"
                value={baseline.defecation}
                onChange={(e) => setBaseline({ ...baseline, defecation: e.target.value as BaselineDefecation })}
                className="input-field text-sm"
              >
                <option value="normal">정상</option>
                <option value="constipation">변비</option>
                <option value="diarrhea">설사</option>
                <option value="accident">실수</option>
              </select>
            </div>
            <div>
              <label htmlFor="base-cognition" className="mb-1 block text-xs font-semibold">인지기능</label>
              <select
                id="base-cognition"
                value={baseline.cognition}
                onChange={(e) => setBaseline({ ...baseline, cognition: e.target.value as BaselineCognition })}
                className="input-field text-sm"
              >
                <option value="normal">정상</option>
                <option value="suspected">의심</option>
                <option value="abnormal">이상행동 있음</option>
              </select>
            </div>
          </div>
        </fieldset>

        <button type="submit" className="btn-primary w-full sm:w-auto">
          {editingId ? '반려견 프로필 저장하기' : '내 반려견 등록 완료'}
        </button>
      </form>

      {/* Data Backup / Restore / Reset */}
      <section className="surface-panel p-5">
        <h2 className="text-base font-bold">건강 데이터 백업 및 초기화</h2>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          모든 기록은 현재 브라우저에 안전하게 저장됩니다. 기기를 옮기거나 가족과 공유할 때 JSON 파일로 백업·복원할 수 있습니다.
        </p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <button type="button" onClick={onExportJson} className="btn-secondary">
            <Download className="h-4 w-4" aria-hidden="true" />
            JSON 백업 다운로드
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-secondary"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            JSON 백업 불러오기
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleFileImport}
            className="hidden"
          />

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="btn-secondary !text-[var(--status-danger-text)]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              예시 페르소나 데이터로 초기화
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3 py-1.5 text-xs">
              <span className="font-semibold text-[var(--status-danger-text)]">
                모든 기록을 초기 예시 페르소나(코코·보리)로 되돌릴까요?
              </span>
              <button
                type="button"
                onClick={() => {
                  onResetSampleData();
                  setConfirmReset(false);
                  setNotice('초기 예시 페르소나(코코·보리)로 복원했습니다.');
                }}
                className="rounded bg-[var(--status-danger-text)] px-2.5 py-1 font-bold text-white"
              >
                초기화 확인
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded border border-[var(--border-strong)] bg-white px-2.5 py-1 font-semibold"
              >
                취소
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Sample Persona Cleanup Confirmation Modal */}
      {sampleCleanupModal.open && samplePets.length > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sample-cleanup-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
          <div className="surface-panel w-full max-w-md space-y-4 p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--status-warn-bg)] text-[var(--status-warn-text)]">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 id="sample-cleanup-title" className="text-lg font-bold text-[var(--text-primary)]">
                  {sampleCleanupModal.newlyRegisteredPet
                    ? `“${sampleCleanupModal.newlyRegisteredPet.name}” 등록 완료! 예시 페르소나를 삭제할까요?`
                    : '예시 페르소나를 모두 삭제할까요?'}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                  체험용으로 등록된 예시 페르소나와 샘플 건강 기록을 삭제하면{' '}
                  <strong>내 반려견만 리스트에 깔끔하게</strong> 남습니다.
                </p>
              </div>
            </div>

            <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5 text-xs">
              <div className="font-bold text-[var(--text-secondary)]">삭제 대상 예시 페르소나</div>
              <ul className="mt-1.5 space-y-1 text-[var(--text-primary)]">
                {samplePets.map((sp) => (
                  <li key={sp.id}>
                    • {sp.name} ({sp.ageYears}세 {sp.breed}) — 샘플 기록·투약·상담 포함
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-2 pt-1 sm:flex-row-reverse">
              <button
                type="button"
                onClick={handleConfirmDeleteSamples}
                className="btn-primary flex-1"
              >
                예시 삭제하고 내 반려견만 남기기
              </button>
              <button
                type="button"
                onClick={handleKeepSamples}
                className="btn-secondary flex-1"
              >
                예시 유지하기
              </button>
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}
