import { useEffect, useMemo, useState } from 'react';
import {
  AlertOctagon,
  BookOpen,
  CheckCircle2,
  HeartHandshake,
  Home,
  LifeBuoy,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { DISEASE_GUIDES } from '../data/diseases';
import {
  EMERGENCY_GUIDES,
  HOME_ENV_CHECKLIST,
  LIFE_CHALLENGE_GUIDES,
} from '../data/lifeChallenges';
import { todayIsoDate } from '../lib/storage';
import type {
  AppTab,
  DiseaseCategory,
  PetProfile,
  QolAssessment,
  RiskAssessmentResult,
} from '../types/petcare';

export type CareSubTab = 'diseases' | 'challenges' | 'environment' | 'emergency';

interface CareContentHubProps {
  pet: PetProfile;
  risk: RiskAssessmentResult;
  initialSubTab?: CareSubTab;
  initialDiseaseId?: string;
  initialChallengeId?: string;
  homeEnvCheckedIds: string[];
  qolRecords: QolAssessment[];
  onToggleHomeEnv: (itemId: string) => void;
  onAddQolRecord: (record: Omit<QolAssessment, 'id'>) => void;
  onNavigate: (tab: AppTab, options?: { recordSubTab?: string }) => void;
}

const DISEASE_CATEGORY_FILTERS: { id: 'all' | 'matched' | DiseaseCategory; label: string }[] = [
  { id: 'all', label: '전체 10대 질환' },
  { id: 'matched', label: '우리 아이 연관 질환' },
  { id: 'neuro_cognitive', label: '신경·치매' },
  { id: 'heart', label: '심혈관' },
  { id: 'kidney', label: '신장' },
  { id: 'joint', label: '관절·척추' },
  { id: 'endocrine', label: '내분비' },
  { id: 'digestive', label: '소화기' },
  { id: 'eye_ear', label: '안과·청각' },
  { id: 'dental', label: '구강·치아' },
  { id: 'urinary', label: '비뇨기' },
  { id: 'skin_tumor', label: '피부·종양' },
];

const QOL_FIELDS: {
  key: 'hurt' | 'hunger' | 'hydration' | 'hygiene' | 'happiness' | 'mobility' | 'moreGoodDays';
  code: string;
  label: string;
  desc: string;
}[] = [
  { key: 'hurt', code: 'H', label: '통증 조절 (Hurt)', desc: '호흡이 편하고 눈에 띄는 통증 없이 지냄 (10: 통증 없음)' },
  { key: 'hunger', code: 'H', label: '식욕·섭취 (Hunger)', desc: '충분한 영양을 스스로 또는 부드러운 보조로 섭취함' },
  { key: 'hydration', code: 'H', label: '수분 유지 (Hydration)', desc: '탈수 없이 적절한 수분을 섭취함' },
  { key: 'hygiene', code: 'H', label: '위생 상태 (Hygiene)', desc: '배변·배뇨 후 피부 짓무름 없이 청결하게 유지됨' },
  { key: 'happiness', code: 'H', label: '행복·교감 (Happiness)', desc: '보호자 손길·간식·가족 소리에 기쁨이나 안정을 표현함' },
  { key: 'mobility', code: 'M', label: '거동·이동 (Mobility)', desc: '혼자 또는 보조 도구로 일어나 이동·배변 가능함' },
  { key: 'moreGoodDays', code: 'M', label: '좋은 날의 비율 (More good days)', desc: '힘든 날보다 평온하고 좋은 날이 더 많음' },
];

export function CareContentHub({
  pet,
  risk,
  initialSubTab = 'diseases',
  initialDiseaseId,
  initialChallengeId,
  homeEnvCheckedIds,
  qolRecords,
  onToggleHomeEnv,
  onAddQolRecord,
  onNavigate,
}: CareContentHubProps) {
  const [subTab, setSubTab] = useState<CareSubTab>(initialSubTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [diseaseFilter, setDiseaseFilter] = useState<'all' | 'matched' | DiseaseCategory>('all');
  const [selectedDiseaseId, setSelectedDiseaseId] = useState<string>(
    initialDiseaseId ?? risk.suggestedDiseaseIds[0] ?? DISEASE_GUIDES[0].id,
  );
  const [selectedChallengeId, setSelectedChallengeId] = useState<string>(
    initialChallengeId ?? risk.suggestedChallengeIds[0] ?? LIFE_CHALLENGE_GUIDES[0].id,
  );

  // QOL (HHHHHMM) state
  const [qolValues, setQolValues] = useState({
    hurt: 7,
    hunger: 7,
    hydration: 7,
    hygiene: 7,
    happiness: 7,
    mobility: 6,
    moreGoodDays: 7,
  });
  const [qolNotes, setQolNotes] = useState('');
  const [qolSavedMsg, setQolSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    if (initialDiseaseId) {
      setSelectedDiseaseId(initialDiseaseId);
    }
  }, [initialDiseaseId]);

  useEffect(() => {
    if (initialChallengeId) {
      setSelectedChallengeId(initialChallengeId);
    }
  }, [initialChallengeId]);

  const matchedDiseaseSet = useMemo(
    () => new Set([...pet.chronicConditions, ...risk.suggestedDiseaseIds]),
    [pet.chronicConditions, risk.suggestedDiseaseIds],
  );

  const filteredDiseases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DISEASE_GUIDES.filter((d) => {
      if (diseaseFilter === 'matched' && !matchedDiseaseSet.has(d.id)) return false;
      if (diseaseFilter !== 'all' && diseaseFilter !== 'matched' && d.category !== diseaseFilter) {
        return false;
      }
      if (!q) return true;
      return (
        d.name.toLowerCase().includes(q) ||
        d.summary.toLowerCase().includes(q) ||
        d.tags.some((t) => t.toLowerCase().includes(q)) ||
        d.riskBreeds.some((b) => b.toLowerCase().includes(q))
      );
    });
  }, [diseaseFilter, matchedDiseaseSet, searchQuery]);

  const activeDisease =
    DISEASE_GUIDES.find((d) => d.id === selectedDiseaseId) ??
    filteredDiseases[0] ??
    DISEASE_GUIDES[0];

  const filteredChallenges = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return LIFE_CHALLENGE_GUIDES;
    return LIFE_CHALLENGE_GUIDES.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.empathyQuestion.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q) ||
        c.categoryLabel.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  const activeChallenge =
    LIFE_CHALLENGE_GUIDES.find((c) => c.id === selectedChallengeId) ??
    filteredChallenges[0] ??
    LIFE_CHALLENGE_GUIDES[0];

  const envScorePct = Math.round((homeEnvCheckedIds.length / HOME_ENV_CHECKLIST.length) * 100);
  const envAreas = Array.from(new Set(HOME_ENV_CHECKLIST.map((i) => i.area)));

  const qolTotal = Object.values(qolValues).reduce((sum, n) => sum + n, 0);
  const petQolRecords = qolRecords
    .filter((r) => r.petId === pet.id)
    .sort((a, b) => b.date.localeCompare(a.date));

  const handleSaveQol = (e: React.FormEvent) => {
    e.preventDefault();
    onAddQolRecord({
      petId: pet.id,
      date: todayIsoDate(),
      ...qolValues,
      totalScore: qolTotal,
      notes: qolNotes.trim(),
    });
    setQolNotes('');
    setQolSavedMsg(`삶의 질(HHHHHMM) 평가(${qolTotal}/70점)를 저장했습니다.`);
    window.setTimeout(() => setQolSavedMsg(null), 3500);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold">애완·노견 케어 백과 & 생활고충 허브</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            다빈도 질환별 초기 증상·관찰 지표부터 야간 배회·배변·주거환경·응급 대처까지 실전 케어 콘텐츠를 제공합니다.
          </p>
        </div>

        <nav
          aria-label="케어 콘텐츠 영역"
          className="flex flex-wrap gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1"
        >
          {[
            { id: 'diseases', label: '10대 질환 백과', icon: BookOpen },
            { id: 'challenges', label: '생활고충 해결', icon: HeartHandshake },
            { id: 'environment', label: '주거환경 체크', icon: Home },
            { id: 'emergency', label: '응급·삶의 질', icon: LifeBuoy },
          ].map(({ id, label, icon: Icon }) => {
            const active = subTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSubTab(id as CareSubTab)}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-sm)] px-3 py-1.5 text-sm font-semibold ${
                  active
                    ? 'bg-[var(--bg-surface)] text-[var(--brand-primary)] shadow-[var(--shadow-xs)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Search bar for Diseases and Life Challenges */}
      {(subTab === 'diseases' || subTab === 'challenges') && (
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <label htmlFor="care-search-input" className="sr-only">
            질환명, 증상, 생활고충 검색
          </label>
          <input
            id="care-search-input"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="증상, 질환명, 견종, 생활고충 키워드 검색 (예: 선회, 기침, 슬개골, 야간 배회, 기저귀, 백내장)"
            className="input-field !pl-10"
          />
        </div>
      )}

      {/* SUB-TAB 1: 10 MAJOR DISEASES ENCYCLOPEDIA */}
      {subTab === 'diseases' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="질환 카테고리 필터">
            {DISEASE_CATEGORY_FILTERS.map((cat) => {
              const active = diseaseFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setDiseaseFilter(cat.id)}
                  className={`min-h-[38px] rounded-full border px-3 py-1 text-xs font-semibold ${
                    active
                      ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[var(--text-inverse)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--brand-primary)]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Disease List */}
            <div className="space-y-2.5 lg:col-span-5">
              {filteredDiseases.length === 0 ? (
                <div className="surface-panel p-6 text-center text-sm text-[var(--text-muted)]">
                  검색 조건에 맞는 질환 가이드가 없습니다.
                </div>
              ) : (
                filteredDiseases.map((disease) => {
                  const selected = activeDisease.id === disease.id;
                  const isMatched = matchedDiseaseSet.has(disease.id);
                  return (
                    <button
                      key={disease.id}
                      type="button"
                      onClick={() => setSelectedDiseaseId(disease.id)}
                      className={`w-full rounded-[var(--radius-md)] border p-4 text-left transition-colors ${
                        selected
                          ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--brand-primary)]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="text-xs font-bold text-[var(--brand-primary)]">
                          {disease.categoryLabel} · {disease.targetAge}
                        </span>
                        {isMatched && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--brand-accent-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--brand-accent)]">
                            <Sparkles className="h-3 w-3" aria-hidden="true" />
                            {pet.name} 연관
                          </span>
                        )}
                      </div>
                      <h2 className="mt-1 text-sm font-bold text-[var(--text-primary)]">
                        {disease.name}
                      </h2>
                      <p className="mt-1 line-clamp-2 text-xs text-[var(--text-secondary)]">
                        {disease.summary}
                      </p>
                    </button>
                  );
                })
              )}
            </div>

            {/* Disease Detail Reader */}
            <article className="surface-panel space-y-5 p-5 sm:p-6 lg:col-span-7">
              <div className="border-b border-[var(--border-subtle)] pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[var(--brand-primary-soft)] px-3 py-0.5 text-xs font-bold text-[var(--brand-primary)]">
                    {activeDisease.categoryLabel}
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">{activeDisease.englishName}</span>
                </div>
                <h2 className="mt-2 text-xl font-bold">{activeDisease.name}</h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {activeDisease.summary}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
                  <span className="font-semibold text-[var(--text-muted)]">주요 호발 견종:</span>
                  {activeDisease.riskBreeds.map((b) => (
                    <span
                      key={b}
                      className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-[var(--text-secondary)]"
                    >
                      {b}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="surface-subtle p-4">
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">초기 경고 신호</h3>
                  <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {activeDisease.earlySigns.map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </div>

                <div className="surface-subtle p-4">
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">가정 내 일일 관찰 지표</h3>
                  <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {activeDisease.dailyMetrics.map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="rounded-[var(--radius-md)] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-4">
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-[var(--status-danger-text)]">
                  <AlertOctagon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  즉시 동물병원 방문 기준 (Red Flag)
                </h3>
                <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[var(--status-danger-text)]">
                  {activeDisease.redFlags.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-sm font-bold text-[var(--text-primary)]">보호자 일상 케어 수칙</h3>
                <ul className="mt-2 space-y-2 text-sm text-[var(--text-secondary)]">
                  {activeDisease.homeCareTips.map((tip) => (
                    <li key={tip} className="flex items-start gap-2">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-primary)]"
                        aria-hidden="true"
                      />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-4">
                <button
                  type="button"
                  onClick={() => {
                    if (activeDisease.relatedTracker === 'hospital') {
                      onNavigate('hospital');
                    } else {
                      const sub =
                        activeDisease.relatedTracker === 'circling'
                          ? 'behavior'
                          : activeDisease.relatedTracker;
                      onNavigate('record', { recordSubTab: sub });
                    }
                  }}
                  className="btn-primary"
                >
                  연관 건강 트래커 바로 기록하기
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('analysis')}
                  className="btn-secondary"
                >
                  AI 건강상담에서 더 물어보기
                </button>
              </div>
            </article>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: LIFE CHALLENGES HUB */}
      {subTab === 'challenges' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-2.5 lg:col-span-5">
            {filteredChallenges.map((item) => {
              const selected = activeChallenge.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedChallengeId(item.id)}
                  className={`w-full rounded-[var(--radius-md)] border p-4 text-left ${
                    selected
                      ? 'border-[var(--brand-accent)] bg-[var(--brand-accent-soft)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--brand-accent)]'
                  }`}
                >
                  <span className="text-xs font-bold text-[var(--brand-accent)]">
                    {item.categoryLabel}
                  </span>
                  <h2 className="mt-1 text-sm font-bold text-[var(--text-primary)]">{item.title}</h2>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    “{item.empathyQuestion}”
                  </p>
                </button>
              );
            })}
          </div>

          <article className="surface-panel space-y-5 p-5 sm:p-6 lg:col-span-7">
            <div className="border-b border-[var(--border-subtle)] pb-4">
              <span className="rounded-full bg-[var(--brand-accent-soft)] px-3 py-0.5 text-xs font-bold text-[var(--brand-accent)]">
                생활고충 해결 가이드 · {activeChallenge.categoryLabel}
              </span>
              <h2 className="mt-2 text-xl font-bold">{activeChallenge.title}</h2>
              <p className="mt-2 rounded-[var(--radius-md)] bg-[var(--bg-subtle)] p-3 text-sm italic text-[var(--text-secondary)]">
                “{activeChallenge.empathyQuestion}”
              </p>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-primary)]">
                {activeChallenge.summary}
              </p>
            </div>

            <div>
              <h3 className="text-sm font-bold">왜 이런 고충이 생길까요? (주요 원인)</h3>
              <ul className="mt-2 space-y-1.5 text-sm text-[var(--text-secondary)]">
                {activeChallenge.rootCauses.map((cause) => (
                  <li key={cause}>• {cause}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-[var(--radius-md)] border border-[var(--status-safe-border)] bg-[var(--status-safe-bg)] p-4">
              <h3 className="text-sm font-bold text-[var(--status-safe-text)]">
                오늘 집에서 바로 적용할 실전 해결법
              </h3>
              <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm text-[var(--status-safe-text)]">
                {activeChallenge.actionSteps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>

            <div className="rounded-[var(--radius-md)] border border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] p-4">
              <h3 className="text-sm font-bold text-[var(--status-warn-text)]">
                피해야 할 대응 (주의사항)
              </h3>
              <ul className="mt-2 space-y-1.5 text-sm text-[var(--status-warn-text)]">
                {activeChallenge.avoidTips.map((tip) => (
                  <li key={tip}>• {tip}</li>
                ))}
              </ul>
            </div>

            {activeChallenge.relatedDiseaseIds.length > 0 && (
              <div className="border-t border-[var(--border-subtle)] pt-4">
                <div className="text-xs font-bold text-[var(--text-muted)]">함께 확인하면 좋은 연관 질환</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {activeChallenge.relatedDiseaseIds.map((did) => {
                    const disease = DISEASE_GUIDES.find((d) => d.id === did);
                    if (!disease) return null;
                    return (
                      <button
                        key={did}
                        type="button"
                        onClick={() => {
                          setSelectedDiseaseId(did);
                          setSubTab('diseases');
                        }}
                        className="btn-secondary !min-h-[38px] text-xs"
                      >
                        {disease.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </article>
        </div>
      )}

      {/* SUB-TAB 3: SENIOR-FRIENDLY HOME ENVIRONMENT CHECKLIST */}
      {subTab === 'environment' && (
        <section className="space-y-5">
          <div className="surface-panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[var(--brand-primary)]" aria-hidden="true" />
                <h2 className="text-lg font-bold">{pet.name} 맞춤 시니어 친화 주거환경 점검</h2>
              </div>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                미끄럼·낙상·야간 배회 충돌·위생 부담을 줄이는 15개 집 안 환경 체크리스트입니다.
              </p>
            </div>
            <div className="shrink-0 text-left sm:text-right">
              <div className="text-xs font-medium text-[var(--text-muted)]">환경 안전 점수</div>
              <div className="text-2xl font-bold text-[var(--brand-primary)] tabular-nums">
                {envScorePct}% ({homeEnvCheckedIds.length}/{HOME_ENV_CHECKLIST.length})
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {envAreas.map((area) => {
              const items = HOME_ENV_CHECKLIST.filter((i) => i.area === area);
              return (
                <section key={area} className="surface-panel p-5">
                  <h3 className="text-base font-bold text-[var(--brand-primary)]">{area}</h3>
                  <ul className="mt-3 space-y-3">
                    {items.map((item) => {
                      const checked = homeEnvCheckedIds.includes(item.id);
                      return (
                        <li key={item.id}>
                          <label className="flex cursor-pointer items-start gap-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 hover:border-[var(--brand-primary)]">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => onToggleHomeEnv(item.id)}
                              className="mt-1 h-4 w-4 shrink-0 accent-[var(--brand-primary)]"
                            />
                            <div>
                              <div
                                className={`text-sm font-semibold ${
                                  checked ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                                }`}
                              >
                                {item.label}
                              </div>
                              <div className="mt-0.5 text-xs text-[var(--text-secondary)]">
                                {item.tip}
                              </div>
                            </div>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>
        </section>
      )}

      {/* SUB-TAB 4: HHHHHMM QUALITY OF LIFE + EMERGENCY GOLDEN-TIME MANUAL */}
      {subTab === 'emergency' && (
        <div className="space-y-8">
          {/* Emergency Guides */}
          <section aria-labelledby="emergency-manual-heading" className="space-y-4">
            <div className="flex items-center gap-2">
              <AlertOctagon className="h-5 w-5 text-[var(--status-danger-text)]" aria-hidden="true" />
              <h2 id="emergency-manual-heading" className="text-lg font-bold">
                응급 상황 6대 골든타임 대처 매뉴얼
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {EMERGENCY_GUIDES.map((guide) => (
                <article
                  key={guide.id}
                  className="surface-panel flex flex-col justify-between space-y-3 p-5"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-base font-bold text-[var(--text-primary)]">{guide.title}</h3>
                      <span className="badge-danger rounded-full px-2.5 py-0.5 text-xs font-bold">
                        {guide.severityLabel}
                      </span>
                    </div>

                    <div className="mt-3">
                      <div className="text-xs font-bold text-[var(--text-secondary)]">즉시 확인 신호</div>
                      <ul className="mt-1 space-y-1 text-xs text-[var(--text-secondary)]">
                        {guide.immediateSigns.map((s) => (
                          <li key={s}>• {s}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-3 rounded-[var(--radius-md)] bg-[var(--status-safe-bg)] p-3 text-xs text-[var(--status-safe-text)]">
                      <div className="font-bold">해야 할 행동</div>
                      <ol className="mt-1 list-decimal space-y-1 pl-4">
                        {guide.doSteps.map((s) => (
                          <li key={s}>{s}</li>
                        ))}
                      </ol>
                    </div>

                    <div className="mt-2.5 rounded-[var(--radius-md)] bg-[var(--status-danger-bg)] p-3 text-xs text-[var(--status-danger-text)]">
                      <div className="font-bold">절대 하면 안 되는 행동</div>
                      <ul className="mt-1 space-y-1">
                        {guide.dontSteps.map((s) => (
                          <li key={s}>• {s}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <p className="border-t border-[var(--border-subtle)] pt-2.5 text-xs font-semibold text-[var(--brand-accent)]">
                    골든타임 안내: {guide.goldenTimeNote}
                  </p>
                </article>
              ))}
            </div>
          </section>

          {/* HHHHHMM Quality of Life Calculator */}
          <section
            aria-labelledby="qol-heading"
            className="grid grid-cols-1 gap-6 lg:grid-cols-12"
          >
            <form onSubmit={handleSaveQol} className="surface-panel space-y-4 p-5 sm:p-6 lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                <div>
                  <h2 id="qol-heading" className="text-lg font-bold">
                    노견 삶의 질 (HHHHHMM) 자가점검
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    수의학 표준 7대 척도(각 0~10점, 총 70점 만점). 35점 이상은 삶의 질 유지 가능 범위, 35점 미만은 적극적 통증·완화 케어 상담을 권장합니다.
                  </p>
                </div>
                <div
                  className={`rounded-[var(--radius-md)] px-3.5 py-2 text-base font-bold tabular-nums ${
                    qolTotal >= 45 ? 'badge-safe' : qolTotal >= 35 ? 'badge-warn' : 'badge-danger'
                  }`}
                >
                  총점 {qolTotal} / 70점
                </div>
              </div>

              <div className="space-y-3.5">
                {QOL_FIELDS.map((field) => (
                  <div
                    key={field.key}
                    className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor={`qol-${field.key}`} className="text-sm font-semibold">
                        <span className="mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded bg-[var(--brand-primary-soft)] text-xs font-bold text-[var(--brand-primary)]">
                          {field.code}
                        </span>
                        {field.label}
                      </label>
                      <span className="text-sm font-bold text-[var(--brand-primary)] tabular-nums">
                        {qolValues[field.key]} / 10
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">{field.desc}</p>
                    <input
                      id={`qol-${field.key}`}
                      type="range"
                      min={0}
                      max={10}
                      value={qolValues[field.key]}
                      onChange={(e) =>
                        setQolValues((prev) => ({ ...prev, [field.key]: Number(e.target.value) }))
                      }
                      className="mt-2 w-full accent-[var(--brand-primary)]"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label htmlFor="qol-notes" className="mb-1 block text-sm font-semibold">
                  이번 주 돌봄 메모
                </label>
                <input
                  id="qol-notes"
                  type="text"
                  value={qolNotes}
                  onChange={(e) => setQolNotes(e.target.value)}
                  placeholder="아이가 좋아한 순간이나 보완하고 싶은 통증·위생 관리 메모"
                  className="input-field"
                />
              </div>

              {qolSavedMsg && (
                <div role="status" className="badge-safe rounded-[var(--radius-md)] px-3.5 py-2 text-sm font-semibold">
                  {qolSavedMsg}
                </div>
              )}

              <button type="submit" className="btn-primary w-full">
                삶의 질(HHHHHMM) 평가 저장하기
              </button>
            </form>

            <section className="surface-panel p-5 lg:col-span-4">
              <h3 className="text-base font-bold">{pet.name} 삶의 질 기록 ({petQolRecords.length}건)</h3>
              <ul className="mt-3 space-y-2.5">
                {petQolRecords.map((rec) => (
                  <li
                    key={rec.id}
                    className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[var(--text-muted)] tabular-nums">{rec.date}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                          rec.totalScore >= 45
                            ? 'badge-safe'
                            : rec.totalScore >= 35
                              ? 'badge-warn'
                              : 'badge-danger'
                        }`}
                      >
                        {rec.totalScore} / 70점
                      </span>
                    </div>
                    {rec.notes && (
                      <p className="mt-1.5 text-xs text-[var(--text-secondary)]">{rec.notes}</p>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          </section>
        </div>
      )}
    </div>
  );
}
