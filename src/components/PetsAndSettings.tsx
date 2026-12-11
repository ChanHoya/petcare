import { useRef, useState } from 'react';
import { CheckCircle2, Download, Plus, RotateCcw, Trash2, Upload } from 'lucide-react';
import { DISEASE_GUIDES } from '../data/diseases';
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
  PetBaselineStatus,
  PetProfile,
} from '../types/petcare';
import { getLifeStageLabel } from '../types/petcare';

interface PetsAndSettingsProps {
  pets: PetProfile[];
  activePetId: string;
  onSelectPet: (petId: string) => void;
  onSavePet: (pet: PetProfile) => void;
  onDeletePet: (petId: string) => void;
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
  onSelectPet,
  onSavePet,
  onDeletePet,
  onExportJson,
  onImportJson,
  onResetSampleData,
}: PetsAndSettingsProps) {
  const activePet = pets.find((p) => p.id === activePetId) ?? pets[0];
  const [editingId, setEditingId] = useState<string | null>(activePet.id);
  const [name, setName] = useState(activePet.name);
  const [breed, setBreed] = useState(activePet.breed);
  const [ageYears, setAgeYears] = useState(String(activePet.ageYears));
  const [sex, setSex] = useState<'male' | 'female'>(activePet.sex);
  const [neutered, setNeutered] = useState(activePet.neutered);
  const [weightKg, setWeightKg] = useState(String(activePet.weightKg));
  const [pastHistory, setPastHistory] = useState(activePet.pastHistory);
  const [chronicConditions, setChronicConditions] = useState<string[]>(activePet.chronicConditions);
  const [hospitalName, setHospitalName] = useState(activePet.hospitalName);
  const [vetName, setVetName] = useState(activePet.vetName);
  const [baseline, setBaseline] = useState<PetBaselineStatus>(activePet.baseline);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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
  };

  const toggleCondition = (id: string) => {
    setChronicConditions((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id],
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !breed.trim()) return;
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
      isSample: false,
    };
    onSavePet(petObj);
    setEditingId(petObj.id);
    setNotice(`${petObj.name} 프로필과 9대 기초 상태 평가를 저장했습니다.`);
    window.setTimeout(() => setNotice(null), 3500);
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
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">반려견 프로필 & 데이터 관리</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            다견 가정의 여러 반려견을 등록하고, 노령견 9대 기초 상태 평가와 백업 데이터를 관리합니다.
          </p>
        </div>
        <button type="button" onClick={startNewPet} className="btn-primary shrink-0">
          <Plus className="h-4 w-4" aria-hidden="true" />새 반려견 등록하기
        </button>
      </header>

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
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {pets.map((p) => {
          const isActive = p.id === activePetId;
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
                <div>
                  <div className="text-base font-bold">{p.name}</div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    {p.breed} · {p.ageYears}세 · {p.weightKg}kg
                  </div>
                  <div className="mt-1 text-xs font-medium text-[var(--brand-primary)]">
                    {getLifeStageLabel(p.ageYears)}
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
                  className={isActive ? 'btn-primary !min-h-[38px] flex-1 text-xs' : 'btn-secondary !min-h-[38px] flex-1 text-xs'}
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
        <div className="border-b border-[var(--border-subtle)] pb-3">
          <h2 className="text-lg font-bold">
            {editingId ? `${name || '반려견'} 정보 및 9대 기초 상태 수정` : '새 반려견 등록'}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="pet-name" className="mb-1 block text-sm font-semibold">
              이름 (필수)
            </label>
            <input
              id="pet-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="예: 코코"
              className="input-field"
            />
          </div>
          <div>
            <label htmlFor="pet-breed" className="mb-1 block text-sm font-semibold">
              견종 (필수)
            </label>
            <input
              id="pet-breed"
              type="text"
              required
              value={breed}
              onChange={(e) => setBreed(e.target.value)}
              placeholder="예: 토이푸들, 말티즈"
              className="input-field"
            />
          </div>
          <div>
            <label htmlFor="pet-age" className="mb-1 block text-sm font-semibold">
              나이 (세)
            </label>
            <input
              id="pet-age"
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
          {editingId ? '반려견 프로필 저장하기' : '새 반려견 등록 완료'}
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
              샘플 데이터로 초기화
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3 py-1.5 text-xs">
              <span className="font-semibold text-[var(--status-danger-text)]">
                모든 기록을 초기 샘플로 되돌릴까요?
              </span>
              <button
                type="button"
                onClick={() => {
                  onResetSampleData();
                  setConfirmReset(false);
                  setNotice('초기 예시 데이터(코코·보리)로 복원했습니다.');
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
    </div>
  );
}
