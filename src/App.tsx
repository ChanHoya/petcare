import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  ClipboardPlus,
  Dog,
  Home,
  PawPrint,
  Stethoscope,
} from 'lucide-react';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { AnalysisAndAI } from './components/AnalysisAndAI';
import { CareContentHub, type CareSubTab } from './components/CareContentHub';
import { HomeDashboard } from './components/HomeDashboard';
import { HospitalAndReport } from './components/HospitalAndReport';
import { PetsAndSettings, type PetsSubTab } from './components/PetsAndSettings';
import { RecordHub, type RecordSubTab } from './components/RecordHub';
import { generateAdvisorReply } from './lib/aiAdvisor';
import {
  clearAllPhotos,
  deletePhotoRecord,
  deletePhotosByPetIds,
  loadAllPhotos,
  savePhotoRecord,
} from './lib/photoStorage';
import {
  getPetBackdropSettings,
  resolveBackdropPool,
  resolveProfilePhoto,
} from './lib/photoUtils';
import { evaluatePetRisk } from './lib/riskEngine';
import {
  exportStateJson,
  loadState,
  parseImportedState,
  resetState,
  saveState,
  todayIsoDate,
} from './lib/storage';
import type {
  AbnormalBehaviorRecord,
  AppTab,
  CognitiveAssessment,
  DailyHealthRecord,
  MedicalRecord,
  Medication,
  PetBackdropSettings,
  PetCareStoreState,
  PetPhoto,
  PetProfile,
  QolAssessment,
  RespiratoryRecord,
} from './types/petcare';

const NAV_ITEMS: { id: AppTab; label: string; shortLabel: string; icon: typeof Home }[] = [
  { id: 'home', label: '홈', shortLabel: '홈', icon: Home },
  { id: 'record', label: '건강·증상 기록', shortLabel: '기록', icon: ClipboardPlus },
  { id: 'analysis', label: '분석·AI상담', shortLabel: '분석·AI', icon: Activity },
  { id: 'care', label: '케어 백과·고충', shortLabel: '케어백과', icon: BookOpen },
  { id: 'hospital', label: '병원·리포트', shortLabel: '병원', icon: Stethoscope },
  { id: 'pets', label: '반려견 관리', shortLabel: '반려견', icon: Dog },
];

function getInitialTabFromUrl(): AppTab {
  try {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get('tab') as AppTab | null;
    if (tab && NAV_ITEMS.some((n) => n.id === tab)) return tab;
  } catch {
    // ignore URL parse error
  }
  return 'home';
}

export function App() {
  const [state, setState] = useState<PetCareStoreState>(() => loadState());
  const [photos, setPhotos] = useState<PetPhoto[]>([]);
  const [activeTab, setActiveTab] = useState<AppTab>(() => getInitialTabFromUrl());
  const [recordSubTab, setRecordSubTab] = useState<RecordSubTab>('daily');
  const [careSubTab, setCareSubTab] = useState<CareSubTab>('diseases');
  const [petsSubTab, setPetsSubTab] = useState<PetsSubTab>('profile');
  const [focusedDiseaseId, setFocusedDiseaseId] = useState<string | undefined>(undefined);
  const [focusedChallengeId, setFocusedChallengeId] = useState<string | undefined>(undefined);
  const [openNewPetForm, setOpenNewPetForm] = useState(false);

  useEffect(() => {
    let active = true;
    void loadAllPhotos().then((loaded) => {
      if (active) setPhotos(loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', activeTab);
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore in test/jsdom if needed
    }
  }, [activeTab]);

  const activePet = useMemo(
    () => state.pets.find((p) => p.id === state.activePetId) ?? state.pets[0],
    [state.pets, state.activePetId],
  );

  const risk = useMemo(
    () =>
      evaluatePetRisk(
        activePet,
        state.dailyRecords,
        state.behaviorRecords,
        state.cognitiveRecords,
        state.respiratoryRecords,
      ),
    [
      activePet,
      state.dailyRecords,
      state.behaviorRecords,
      state.cognitiveRecords,
      state.respiratoryRecords,
    ],
  );

  const handleNavigate = (
    tab: AppTab,
    options?: {
      recordSubTab?: string;
      careSubTab?: string;
      petsSubTab?: PetsSubTab;
      diseaseId?: string;
      challengeId?: string;
      newPet?: boolean;
    },
  ) => {
    setActiveTab(tab);
    if (options?.recordSubTab) {
      setRecordSubTab(options.recordSubTab as RecordSubTab);
    }
    if (options?.careSubTab) {
      setCareSubTab(options.careSubTab as CareSubTab);
    }
    if (options?.petsSubTab) {
      setPetsSubTab(options.petsSubTab);
    }
    if (options?.diseaseId) {
      setFocusedDiseaseId(options.diseaseId);
    }
    if (options?.challengeId) {
      setFocusedChallengeId(options.challengeId);
    }
    if (options?.newPet) {
      setPetsSubTab('profile');
      setOpenNewPetForm(true);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleAddDailyRecord = (record: Omit<DailyHealthRecord, 'id'>) => {
    const newRec: DailyHealthRecord = { ...record, id: `dr-${Date.now()}` };
    setState((prev) => ({
      ...prev,
      dailyRecords: [newRec, ...prev.dailyRecords],
      pets:
        record.weightKg !== undefined
          ? prev.pets.map((p) => (p.id === record.petId ? { ...p, weightKg: record.weightKg! } : p))
          : prev.pets,
    }));
  };

  const handleAddBehaviorRecord = (record: Omit<AbnormalBehaviorRecord, 'id'>) => {
    const newRec: AbnormalBehaviorRecord = { ...record, id: `bh-${Date.now()}` };
    setState((prev) => ({
      ...prev,
      behaviorRecords: [newRec, ...prev.behaviorRecords],
    }));
  };

  const handleQuickSave = (
    dailyPatch: Partial<DailyHealthRecord>,
    behaviorDraft?: Omit<AbnormalBehaviorRecord, 'id' | 'petId' | 'date'>,
  ) => {
    const today = todayIsoDate();
    const newDaily: DailyHealthRecord = {
      id: `dr-quick-${Date.now()}`,
      petId: activePet.id,
      date: today,
      appetite: dailyPatch.appetite ?? 'normal',
      waterIntake: dailyPatch.waterIntake ?? 'normal',
      waterMl: dailyPatch.waterMl,
      urination: dailyPatch.urination ?? 'normal',
      urinationAccidents: dailyPatch.urinationAccidents ?? 0,
      urineColor: dailyPatch.urineColor ?? 'normal',
      defecation: dailyPatch.defecation ?? 'normal',
      mobility: dailyPatch.mobility ?? 'normal',
      sleep: dailyPatch.sleep ?? 'normal',
      coughBreath: dailyPatch.coughBreath ?? 'normal',
      weightKg: dailyPatch.weightKg ?? activePet.weightKg,
      emergencyFlags: dailyPatch.emergencyFlags ?? [],
      notes: dailyPatch.notes ?? '',
    };

    setState((prev) => ({
      ...prev,
      dailyRecords: [newDaily, ...prev.dailyRecords],
      behaviorRecords: behaviorDraft
        ? [
            {
              ...behaviorDraft,
              id: `bh-quick-${Date.now()}`,
              petId: activePet.id,
              date: today,
            },
            ...prev.behaviorRecords,
          ]
        : prev.behaviorRecords,
      pets:
        dailyPatch.weightKg !== undefined
          ? prev.pets.map((p) =>
              p.id === activePet.id ? { ...p, weightKg: dailyPatch.weightKg! } : p,
            )
          : prev.pets,
    }));
  };

  const handleAddCognitiveRecord = (record: Omit<CognitiveAssessment, 'id'>) => {
    setState((prev) => ({
      ...prev,
      cognitiveRecords: [{ ...record, id: `cog-${Date.now()}` }, ...prev.cognitiveRecords],
    }));
  };

  const handleAddRespiratoryRecord = (record: Omit<RespiratoryRecord, 'id'>) => {
    setState((prev) => ({
      ...prev,
      respiratoryRecords: [{ ...record, id: `srr-${Date.now()}` }, ...prev.respiratoryRecords],
    }));
  };

  const handleAddMedicalRecord = (record: Omit<MedicalRecord, 'id'>) => {
    setState((prev) => ({
      ...prev,
      medicalRecords: [{ ...record, id: `med-${Date.now()}` }, ...prev.medicalRecords],
    }));
  };

  const handleAddMedication = (med: Omit<Medication, 'id' | 'takenDates'>) => {
    setState((prev) => ({
      ...prev,
      medications: [{ ...med, id: `rx-${Date.now()}`, takenDates: [] }, ...prev.medications],
    }));
  };

  const handleToggleMedicationToday = (medId: string) => {
    const today = todayIsoDate();
    setState((prev) => ({
      ...prev,
      medications: prev.medications.map((m) => {
        if (m.id !== medId) return m;
        const already = m.takenDates.includes(today);
        return {
          ...m,
          takenDates: already ? m.takenDates.filter((d) => d !== today) : [...m.takenDates, today],
        };
      }),
    }));
  };

  const handleToggleHomeEnv = (itemId: string) => {
    setState((prev) => {
      const current = prev.homeEnvChecked[activePet.id] ?? [];
      const next = current.includes(itemId)
        ? current.filter((id) => id !== itemId)
        : [...current, itemId];
      return {
        ...prev,
        homeEnvChecked: {
          ...prev.homeEnvChecked,
          [activePet.id]: next,
        },
      };
    });
  };

  const handleAddQolRecord = (record: Omit<QolAssessment, 'id'>) => {
    setState((prev) => ({
      ...prev,
      qolRecords: [{ ...record, id: `qol-${Date.now()}` }, ...prev.qolRecords],
    }));
  };

  const handleSendChatMessage = (text: string) => {
    const userMsg = {
      id: `msg-u-${Date.now()}`,
      role: 'user' as const,
      content: text,
      timestamp: new Date().toISOString(),
    };
    const assistantMsg = generateAdvisorReply(text, {
      pet: activePet,
      risk,
      dailyRecords: state.dailyRecords,
      behaviorRecords: state.behaviorRecords,
      cognitiveRecords: state.cognitiveRecords,
      respiratoryRecords: state.respiratoryRecords,
      medications: state.medications,
    });
    setState((prev) => ({
      ...prev,
      chatHistory: {
        ...prev.chatHistory,
        [activePet.id]: [...(prev.chatHistory[activePet.id] ?? []), userMsg, assistantMsg],
      },
    }));
  };

  const handleSavePet = (pet: PetProfile) => {
    setState((prev) => {
      const exists = prev.pets.some((p) => p.id === pet.id);
      const pets = exists ? prev.pets.map((p) => (p.id === pet.id ? pet : p)) : [...prev.pets, pet];
      return {
        ...prev,
        pets,
        activePetId: pet.id,
      };
    });
  };

  const removePetsAndCascade = (prev: PetCareStoreState, removeIds: Set<string>, preferredActiveId?: string): PetCareStoreState => {
    const remainingPets = prev.pets.filter((p) => !removeIds.has(p.id));
    if (remainingPets.length === 0) return prev;

    const nextHomeEnv: Record<string, string[]> = {};
    for (const [k, v] of Object.entries(prev.homeEnvChecked)) {
      if (!removeIds.has(k)) nextHomeEnv[k] = v;
    }

    const nextChat: Record<string, typeof prev.chatHistory[string]> = {};
    for (const [k, v] of Object.entries(prev.chatHistory)) {
      if (!removeIds.has(k)) nextChat[k] = v;
    }

    const nextBackdrop: Record<string, PetBackdropSettings> = {};
    for (const [k, v] of Object.entries(prev.backdropSettings ?? {})) {
      if (!removeIds.has(k)) nextBackdrop[k] = v;
    }

    const nextActiveId =
      preferredActiveId && remainingPets.some((p) => p.id === preferredActiveId)
        ? preferredActiveId
        : remainingPets.some((p) => p.id === prev.activePetId)
          ? prev.activePetId
          : remainingPets[0].id;

    return {
      ...prev,
      pets: remainingPets,
      activePetId: nextActiveId,
      dailyRecords: prev.dailyRecords.filter((r) => !removeIds.has(r.petId)),
      behaviorRecords: prev.behaviorRecords.filter((r) => !removeIds.has(r.petId)),
      cognitiveRecords: prev.cognitiveRecords.filter((r) => !removeIds.has(r.petId)),
      respiratoryRecords: prev.respiratoryRecords.filter((r) => !removeIds.has(r.petId)),
      medicalRecords: prev.medicalRecords.filter((r) => !removeIds.has(r.petId)),
      medications: prev.medications.filter((m) => !removeIds.has(m.petId)),
      qolRecords: prev.qolRecords.filter((q) => !removeIds.has(q.petId)),
      homeEnvChecked: nextHomeEnv,
      chatHistory: nextChat,
      backdropSettings: nextBackdrop,
    };
  };

  const handleDeletePet = (petId: string) => {
    const removeIds = new Set([petId]);
    setState((prev) => removePetsAndCascade(prev, removeIds));
    setPhotos((prev) => prev.filter((ph) => ph.petId !== petId));
    void deletePhotosByPetIds(removeIds);
  };

  const handleDeleteSamplePets = (keepPetId?: string) => {
    const sampleIds = new Set(state.pets.filter((p) => p.isSample).map((p) => p.id));
    if (sampleIds.size === 0) return;
    setState((prev) => removePetsAndCascade(prev, sampleIds, keepPetId));
    setPhotos((prev) => prev.filter((ph) => !sampleIds.has(ph.petId)));
    void deletePhotosByPetIds(sampleIds);
  };

  const handleAddPhoto = (photoInput: Omit<PetPhoto, 'id' | 'createdAt'>) => {
    const newPhoto: PetPhoto = {
      ...photoInput,
      id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    setPhotos((prev) => [newPhoto, ...prev]);
    void savePhotoRecord(newPhoto);

    // If this pet doesn't have a profile photo yet, auto-assign this photo as its profile photo
    setState((prev) => {
      const currentSettings = getPetBackdropSettings(prev.backdropSettings, newPhoto.petId);
      if (currentSettings.profilePhotoId) return prev;
      return {
        ...prev,
        backdropSettings: {
          ...prev.backdropSettings,
          [newPhoto.petId]: {
            ...currentSettings,
            profilePhotoId: newPhoto.id,
          },
        },
      };
    });
  };

  const handleUpdatePhoto = (
    photoId: string,
    patch: Partial<Pick<PetPhoto, 'caption' | 'takenDate' | 'includeInRolling'>>,
  ) => {
    setPhotos((prev) => {
      const next = prev.map((ph) => (ph.id === photoId ? { ...ph, ...patch } : ph));
      const updated = next.find((ph) => ph.id === photoId);
      if (updated) void savePhotoRecord(updated);
      return next;
    });
  };

  const handleDeletePhoto = (photoId: string) => {
    const target = photos.find((ph) => ph.id === photoId);
    const remainingForPet = target
      ? photos.filter((ph) => ph.petId === target.petId && ph.id !== photoId)
      : [];
    setPhotos((prev) => prev.filter((ph) => ph.id !== photoId));
    void deletePhotoRecord(photoId);

    if (target) {
      setState((prev) => {
        const currentSettings = getPetBackdropSettings(prev.backdropSettings, target.petId);
        if (currentSettings.profilePhotoId !== photoId) return prev;
        return {
          ...prev,
          backdropSettings: {
            ...prev.backdropSettings,
            [target.petId]: {
              ...currentSettings,
              profilePhotoId: remainingForPet[0]?.id ?? null,
            },
          },
        };
      });
    }
  };

  const handleUpdateBackdropSettings = (petId: string, patch: Partial<PetBackdropSettings>) => {
    setState((prev) => {
      const current = getPetBackdropSettings(prev.backdropSettings, petId);
      return {
        ...prev,
        backdropSettings: {
          ...prev.backdropSettings,
          [petId]: {
            ...current,
            ...patch,
          },
        },
      };
    });
  };

  const handleExportJson = () => {
    const json = exportStateJson(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `petcare-backup-${todayIsoDate()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (jsonText: string): boolean => {
    const imported = parseImportedState(jsonText);
    if (!imported) return false;
    setState(imported);
    return true;
  };

  const handleResetSampleData = () => {
    setState(resetState());
    setPhotos([]);
    void clearAllPhotos();
  };

  const currentMessages = state.chatHistory[activePet.id] ?? [
    {
      id: `welcome-${activePet.id}`,
      role: 'assistant',
      content: `안녕하세요, ${activePet.name}(${activePet.ageYears}세 ${activePet.breed}) 보호자님. 궁금한 증상이나 생활 돌봄 고민을 질문해 주세요.`,
      timestamp: new Date().toISOString(),
      urgency: risk.level,
    },
  ];

  const samplePets = state.pets.filter((p) => p.isSample);
  const hasRealPets = state.pets.some((p) => !p.isSample);
  const activePetPhotos = useMemo(
    () => photos.filter((ph) => ph.petId === activePet.id),
    [photos, activePet.id],
  );
  const activeBackdropSettings = getPetBackdropSettings(state.backdropSettings, activePet.id);
  const activeProfilePhoto = resolveProfilePhoto(activePetPhotos, activeBackdropSettings);
  const hasActiveBackdrop =
    resolveBackdropPool(activePetPhotos, activeBackdropSettings).length > 0;

  return (
    <div
      data-backdrop-intensity={hasActiveBackdrop ? activeBackdropSettings.intensity : 'off'}
      className={`relative min-h-screen pb-24 lg:pb-10 ${
        hasActiveBackdrop ? 'has-ambient-backdrop bg-transparent' : 'bg-[var(--bg-canvas)]'
      }`}
    >
      {/* Subtle Non-Intrusive Ambient Pet Photo Backdrop */}
      <AmbientBackdrop photos={activePetPhotos} settings={activeBackdropSettings} />

      <div className="relative z-10">
      {/* Top Navigation Bar */}
      <header className="no-print sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/82 backdrop-blur-md">
        <div
          className="mx-auto flex items-center justify-between gap-4 px-4 py-3 sm:px-6"
          style={{ maxWidth: 'var(--container-max)' }}
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--brand-primary)] text-[var(--text-inverse)]">
              <PawPrint className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="text-base font-bold leading-tight text-[var(--text-primary)]">
                펫케어 <span className="font-normal text-[var(--text-muted)]">PetCare</span>
              </div>
              <div className="hidden text-[11px] text-[var(--text-muted)] sm:block">
                애완·노견 건강관리 & 라이프케어
              </div>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav aria-label="주 메뉴" className="hidden items-center gap-1 lg:flex">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleNavigate(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-md)] px-3 py-2 text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Active Pet Switcher */}
          <div className="flex items-center gap-2">
            {activeProfilePhoto && (
              <button
                type="button"
                onClick={() => handleNavigate('pets', { petsSubTab: 'album' })}
                aria-label={`${activePet.name} 사진첩 열기`}
                className="hidden h-9 w-9 shrink-0 overflow-hidden rounded-full border border-[var(--brand-primary-border)] sm:block"
              >
                <img
                  src={activeProfilePhoto.dataUrl}
                  alt=""
                  className="h-full w-full object-cover"
                />
              </button>
            )}
            <label htmlFor="header-pet-select" className="sr-only">
              관리할 반려견 선택
            </label>
            <select
              id="header-pet-select"
              value={activePet.id}
              onChange={(e) =>
                setState((prev) => ({
                  ...prev,
                  activePetId: e.target.value,
                }))
              }
              className="input-field !min-h-[40px] !w-auto !py-1.5 text-sm font-semibold"
            >
              {state.pets.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.isSample ? `[예시] ${p.name}` : p.name} ({p.ageYears}세 {p.breed})
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        className="mx-auto px-4 pt-6 sm:px-6"
        style={{ maxWidth: 'var(--container-max)' }}
      >
        {activeTab === 'home' && (
          <HomeDashboard
            pet={activePet}
            profilePhoto={activeProfilePhoto}
            photoCount={activePetPhotos.length}
            backdropSettings={activeBackdropSettings}
            samplePets={samplePets}
            hasRealPets={hasRealPets}
            risk={risk}
            dailyRecords={state.dailyRecords}
            medications={state.medications}
            onQuickSave={handleQuickSave}
            onToggleMedicationToday={handleToggleMedicationToday}
            onNavigate={handleNavigate}
          />
        )}

        {activeTab === 'record' && (
          <RecordHub
            pet={activePet}
            initialSubTab={recordSubTab}
            dailyRecords={state.dailyRecords}
            behaviorRecords={state.behaviorRecords}
            cognitiveRecords={state.cognitiveRecords}
            respiratoryRecords={state.respiratoryRecords}
            onAddDailyRecord={handleAddDailyRecord}
            onAddBehaviorRecord={handleAddBehaviorRecord}
            onAddCognitiveRecord={handleAddCognitiveRecord}
            onAddRespiratoryRecord={handleAddRespiratoryRecord}
          />
        )}

        {activeTab === 'analysis' && (
          <AnalysisAndAI
            pet={activePet}
            risk={risk}
            dailyRecords={state.dailyRecords}
            behaviorRecords={state.behaviorRecords}
            cognitiveRecords={state.cognitiveRecords}
            respiratoryRecords={state.respiratoryRecords}
            messages={currentMessages}
            onSendMessage={handleSendChatMessage}
            onNavigate={handleNavigate}
          />
        )}

        {activeTab === 'care' && (
          <CareContentHub
            pet={activePet}
            risk={risk}
            initialSubTab={careSubTab}
            initialDiseaseId={focusedDiseaseId}
            initialChallengeId={focusedChallengeId}
            homeEnvCheckedIds={state.homeEnvChecked[activePet.id] ?? []}
            qolRecords={state.qolRecords}
            onToggleHomeEnv={handleToggleHomeEnv}
            onAddQolRecord={handleAddQolRecord}
            onNavigate={handleNavigate}
          />
        )}

        {activeTab === 'hospital' && (
          <HospitalAndReport
            pet={activePet}
            risk={risk}
            dailyRecords={state.dailyRecords}
            behaviorRecords={state.behaviorRecords}
            cognitiveRecords={state.cognitiveRecords}
            respiratoryRecords={state.respiratoryRecords}
            medicalRecords={state.medicalRecords}
            medications={state.medications}
            onAddMedicalRecord={handleAddMedicalRecord}
            onAddMedication={handleAddMedication}
            onToggleMedicationToday={handleToggleMedicationToday}
          />
        )}

        {activeTab === 'pets' && (
          <PetsAndSettings
            pets={state.pets}
            activePetId={activePet.id}
            photos={photos}
            backdropSettingsMap={state.backdropSettings ?? {}}
            initialSubTab={petsSubTab}
            initialNewPetMode={openNewPetForm}
            onConsumeNewPetMode={() => setOpenNewPetForm(false)}
            onSelectPet={(petId) => setState((prev) => ({ ...prev, activePetId: petId }))}
            onSavePet={handleSavePet}
            onDeletePet={handleDeletePet}
            onDeleteSamplePets={handleDeleteSamplePets}
            onAddPhoto={handleAddPhoto}
            onUpdatePhoto={handleUpdatePhoto}
            onDeletePhoto={handleDeletePhoto}
            onUpdateBackdropSettings={handleUpdateBackdropSettings}
            onExportJson={handleExportJson}
            onImportJson={handleImportJson}
            onResetSampleData={handleResetSampleData}
          />
        )}
      </main>

      {/* Footer Notice */}
      <footer
        className="no-print mx-auto mt-12 border-t border-[var(--border-subtle)] px-4 pt-5 text-xs text-[var(--text-muted)] sm:px-6"
        style={{ maxWidth: 'var(--container-max)' }}
      >
        <p>
          펫케어(PetCare)는 애완·노견의 건강 관찰 기록과 일상 돌봄 정보를 체계화하기 위한 도구입니다. 모든 분석 결과와 AI 상담, 케어 콘텐츠는 수의사의 의학적 진단과 치료를 대체하지 않습니다.
        </p>
      </footer>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="모바일 하단 메뉴"
        className="no-print fixed right-0 bottom-0 left-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:hidden"
      >
        <div className="grid grid-cols-6">
          {NAV_ITEMS.map(({ id, shortLabel, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNavigate(id)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-semibold ${
                  active ? 'text-[var(--brand-primary)]' : 'text-[var(--text-muted)]'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default App;
