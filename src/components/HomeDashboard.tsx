import { useState } from 'react';
import {
  Activity,
  AlertOctagon,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  ClipboardPlus,
  FileText,
  HeartPulse,
  Images,
  MessageSquareHeart,
  Pill,
  RotateCw,
  Sparkles,
} from 'lucide-react';
import { DISEASE_GUIDES } from '../data/diseases';
import { LIFE_CHALLENGE_GUIDES } from '../data/lifeChallenges';
import { parseQuickLogText } from '../lib/quickLogParser';
import { todayIsoDate } from '../lib/storage';
import type {
  AbnormalBehaviorRecord,
  AppTab,
  DailyHealthRecord,
  Medication,
  PetBackdropSettings,
  PetPhoto,
  PetProfile,
  RiskAssessmentResult,
} from '../types/petcare';
import { getLifeStageLabel } from '../types/petcare';
import { RiskBadge } from './RiskBadge';

interface HomeDashboardProps {
  pet: PetProfile;
  profilePhoto: PetPhoto | null;
  photoCount: number;
  backdropSettings: PetBackdropSettings;
  samplePets: PetProfile[];
  hasRealPets: boolean;
  risk: RiskAssessmentResult;
  dailyRecords: DailyHealthRecord[];
  medications: Medication[];
  onQuickSave: (
    dailyPatch: Partial<DailyHealthRecord>,
    behaviorDraft?: Omit<AbnormalBehaviorRecord, 'id' | 'petId' | 'date'>,
  ) => void;
  onToggleMedicationToday: (medId: string) => void;
  onNavigate: (
    tab: AppTab,
    options?: {
      recordSubTab?: string;
      careSubTab?: string;
      petsSubTab?: 'profile' | 'album';
      diseaseId?: string;
      challengeId?: string;
      newPet?: boolean;
    },
  ) => void;
}

const SAMPLE_QUICK_PHRASES = [
  '오늘 새벽에 시계방향으로 3번 돌았고 소변 실수도 1번 했어. 물 많이 마심',
  '사료 절반 남겼고 낮에 가벼운 기침 1번 했음. 체중 3.4kg',
  '밥 잘 먹고 평지 산책 15분 완료. 배변 정상',
];

function getStatusCell(
  label: string,
  valueText: string,
  tone: 'safe' | 'warn' | 'danger' | 'neutral',
) {
  const toneClass =
    tone === 'danger'
      ? 'badge-danger'
      : tone === 'warn'
        ? 'badge-warn'
        : tone === 'safe'
          ? 'badge-safe'
          : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-subtle)]';

  return (
    <div
      key={label}
      className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5"
    >
      <span className="text-sm font-medium text-[var(--text-secondary)]">{label}</span>
      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${toneClass}`}>
        {valueText}
      </span>
    </div>
  );
}

export function HomeDashboard({
  pet,
  profilePhoto,
  photoCount,
  backdropSettings,
  samplePets,
  hasRealPets,
  risk,
  dailyRecords,
  medications,
  onQuickSave,
  onToggleMedicationToday,
  onNavigate,
}: HomeDashboardProps) {
  const [quickText, setQuickText] = useState('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const today = todayIsoDate();
  const petDaily = dailyRecords
    .filter((r) => r.petId === pet.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const latest = petDaily[0];
  const activeMeds = medications.filter((m) => m.petId === pet.id && m.active);
  const parsedPreview = parseQuickLogText(quickText);

  const suggestedDiseases = risk.suggestedDiseaseIds
    .map((id) => DISEASE_GUIDES.find((d) => d.id === id))
    .filter((d): d is NonNullable<typeof d> => Boolean(d))
    .slice(0, 3);

  const suggestedChallenges = risk.suggestedChallengeIds
    .map((id) => LIFE_CHALLENGE_GUIDES.find((c) => c.id === id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c))
    .slice(0, 3);

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickText.trim()) return;
    const parsed = parseQuickLogText(quickText);
    onQuickSave(parsed.dailyPatch, parsed.behaviorDraft);
    setQuickText('');
    setSavedNotice(
      parsed.behaviorDraft
        ? '일일 건강기록과 이상행동 기록에 자동으로 정리해 저장했습니다.'
        : '오늘의 일일 건강기록에 자동 정리해 저장했습니다.',
    );
    window.setTimeout(() => setSavedNotice(null), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Sample Persona Onboarding Banner */}
      {pet.isSample && (
        <section
          aria-label="예시 페르소나 안내"
          className="rounded-[var(--radius-lg)] border border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)] p-4 sm:p-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-sm font-bold text-[var(--brand-primary)]">
                현재 예시 페르소나({samplePets.map((s) => `${s.name} ${s.ageYears}세`).join(' · ')})로 체험 중입니다
              </div>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {hasRealPets
                  ? '내 반려견이 이미 등록되어 있습니다. 반려견 관리에서 예시 페르소나를 정리하고 내 반려견만 남길 수 있습니다.'
                  : '내 반려견을 등록하면 등록 직후 예시 페르소나 삭제 확인을 거쳐 내 반려견만 목록에 깔끔하게 남길 수 있습니다.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('pets', { newPet: !hasRealPets })}
              className="btn-primary shrink-0"
            >
              {hasRealPets ? '반려견 목록 관리' : '내 반려견 등록하기'}
            </button>
          </div>
        </section>
      )}

      {/* Stage 3 Emergency Banner */}
      {risk.level === 3 && (
        <section
          role="alert"
          className="rounded-[var(--radius-lg)] border-2 border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-4 sm:p-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertOctagon
                className="mt-0.5 h-6 w-6 shrink-0 text-[var(--status-danger-text)]"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-base font-bold text-[var(--status-danger-text)]">
                  신속한 동물병원 진료가 필요한 신호가 감지되었습니다
                </h2>
                <p className="mt-1 text-sm text-[var(--status-danger-text)]">
                  {risk.summary}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('care', { careSubTab: 'emergency' })}
              className="btn-primary shrink-0 !bg-[var(--status-danger-text)] !border-[var(--status-danger-text)]"
            >
              응급 대처 매뉴얼 보기
            </button>
          </div>
        </section>
      )}

      {/* Primary Hero Status Panel */}
      <section className="surface-panel p-5 sm:p-6" aria-labelledby="home-pet-summary-heading">
        <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <button
              type="button"
              onClick={() => onNavigate('pets', { petsSubTab: 'album' })}
              aria-label={`${pet.name} 사진첩 및 프로필 사진 관리`}
              className="group relative h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)] transition-colors hover:border-[var(--brand-primary)]"
            >
              {profilePhoto ? (
                <img
                  src={profilePhoto.dataUrl}
                  alt={`${pet.name} 프로필 사진`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="flex h-full w-full flex-col items-center justify-center text-[var(--brand-primary)]">
                  <Camera className="h-5 w-5" aria-hidden="true" />
                  <span className="mt-0.5 text-[10px] font-semibold">사진추가</span>
                </span>
              )}
            </button>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 id="home-pet-summary-heading" className="text-2xl font-bold tracking-tight">
                  {pet.name}
                </h1>
                <span className="rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)]">
                  {pet.breed} / {pet.ageYears}세 / {getLifeStageLabel(pet.ageYears)}
                </span>
                {pet.isSample && (
                  <span className="badge-info rounded-full px-2.5 py-0.5 text-xs font-medium">
                    예시 프로필 (샘플 데이터)
                  </span>
                )}
              </div>
              <p className="mt-2 text-base font-medium text-[var(--text-primary)]">{risk.headline}</p>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">{risk.summary}</p>
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-start gap-2 lg:items-end">
            <RiskBadge level={risk.level} label={risk.label} />
            <span className="text-xs text-[var(--text-muted)] tabular-nums">
              주치 병원: {pet.hospitalName || '미등록'}
              {latest ? ` (최근 기록 ${latest.date})` : ' (기록 없음)'}
            </span>
          </div>
        </div>

        {/* Key Computed Metrics Row */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="surface-subtle px-4 py-3">
            <div className="text-xs font-medium text-[var(--text-muted)]">최근 체중</div>
            <div className="mt-1 text-xl font-bold tabular-nums">
              {risk.metrics.latestWeightKg !== null ? `${risk.metrics.latestWeightKg} kg` : '미기록'}
            </div>
          </div>
          <div className="surface-subtle px-4 py-3">
            <div className="text-xs font-medium text-[var(--text-muted)]">최근 안정시 호흡수</div>
            <div className="mt-1 text-xl font-bold tabular-nums">
              {risk.metrics.latestSrrBpm !== null ? `${risk.metrics.latestSrrBpm} 회/분` : '미측정'}
            </div>
          </div>
          <div className="surface-subtle px-4 py-3">
            <div className="text-xs font-medium text-[var(--text-muted)]">최근 선회 누적</div>
            <div className="mt-1 text-xl font-bold tabular-nums">
              {risk.metrics.recentCirclingCount} 회
            </div>
          </div>
          <div className="surface-subtle px-4 py-3">
            <div className="text-xs font-medium text-[var(--text-muted)]">인지 관찰 (DISHAA)</div>
            <div className="mt-1 text-xl font-bold tabular-nums">
              {risk.metrics.latestDishaaScore !== null
                ? `${risk.metrics.latestDishaaScore} / 27`
                : '미평가'}
            </div>
          </div>
        </div>

        {/* Primary Quick Actions */}
        <div className="mt-5 flex flex-wrap gap-2.5">
          <button
            type="button"
            className="btn-primary"
            onClick={() => onNavigate('record', { recordSubTab: 'daily' })}
          >
            <ClipboardPlus className="h-4 w-4" aria-hidden="true" />
            오늘 건강기록
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => onNavigate('record', { recordSubTab: 'behavior' })}
          >
            <RotateCw className="h-4 w-4" aria-hidden="true" />
            선회·이상행동 기록
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => onNavigate('record', { recordSubTab: 'srr' })}
          >
            <HeartPulse className="h-4 w-4" aria-hidden="true" />
            호흡수(SRR) 측정
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => onNavigate('analysis')}
          >
            <MessageSquareHeart className="h-4 w-4" aria-hidden="true" />
            AI 건강상담
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => onNavigate('hospital')}
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            병원 진료 리포트
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => onNavigate('pets', { petsSubTab: 'album' })}
          >
            <Images className="h-4 w-4" aria-hidden="true" />
            사진첩·배경
            {photoCount > 0 && (
              <span className="rounded-full bg-[var(--brand-primary-soft)] px-2 py-0.5 text-xs font-bold text-[var(--brand-primary)] tabular-nums">
                {backdropSettings.mode === 'rolling' ? `롤링 ${photoCount}` : `${photoCount}장`}
              </span>
            )}
          </button>
        </div>
      </section>

      {/* Natural Language Quick Log Bar */}
      <section className="surface-panel p-5" aria-labelledby="quick-log-heading">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[var(--brand-primary)]" aria-hidden="true" />
          <h2 id="quick-log-heading" className="text-base font-bold">
            말하듯 빠르게 기록하기 (자동 분류)
          </h2>
        </div>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          관찰한 내용을 한 문장으로 적으면 식사·음수·배뇨 실수·선회 횟수·기침 등을 자동 추출해 저장합니다.
        </p>

        <form onSubmit={handleQuickSubmit} className="mt-3 flex flex-col gap-2.5 sm:flex-row">
          <label htmlFor="quick-log-input" className="sr-only">
            오늘 반려견 상태 자연어 입력
          </label>
          <input
            id="quick-log-input"
            type="text"
            value={quickText}
            onChange={(e) => setQuickText(e.target.value)}
            placeholder="예: 오늘 새벽에 시계방향으로 세 번 돌았고 소변 실수도 1번 했어. 물 많이 마심"
            className="input-field flex-1"
          />
          <button type="submit" className="btn-primary shrink-0" disabled={!quickText.trim()}>
            자동 분류 저장
          </button>
        </form>

        {/* Example prompt chips */}
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {SAMPLE_QUICK_PHRASES.map((phrase) => (
            <button
              key={phrase}
              type="button"
              onClick={() => setQuickText(phrase)}
              className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1 text-xs text-[var(--text-secondary)] hover:border-[var(--brand-primary)] hover:text-[var(--text-primary)]"
            >
              “{phrase}”
            </button>
          ))}
        </div>

        {/* Live parsed preview */}
        {parsedPreview.extractedTags.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5" aria-live="polite">
            <span className="text-xs font-semibold text-[var(--brand-primary)]">자동 인식됨:</span>
            {parsedPreview.extractedTags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--brand-primary)]"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {savedNotice && (
          <div
            role="status"
            className="mt-3 flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--status-safe-border)] bg-[var(--status-safe-bg)] px-3.5 py-2 text-sm font-medium text-[var(--status-safe-text)]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{savedNotice}</span>
          </div>
        )}
      </section>

      {/* Main Two-Column Grid: Left (Status + Meds) | Right (Observed Signals) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Today's 6-domain status + Today's Medications */}
        <div className="space-y-6 lg:col-span-6">
          <section className="surface-panel p-5" aria-labelledby="latest-status-heading">
            <div className="flex items-center justify-between">
              <h2 id="latest-status-heading" className="text-base font-bold">
                최근 건강 체크 요약
              </h2>
              <span className="text-xs text-[var(--text-muted)] tabular-nums">
                {latest ? `기준일 ${latest.date}` : '기록 없음'}
              </span>
            </div>

            {latest ? (
              <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {getStatusCell(
                  '식사',
                  latest.appetite === 'normal'
                    ? '정상'
                    : latest.appetite === 'reduced'
                      ? '감소'
                      : '거의 안 먹음',
                  latest.appetite === 'normal'
                    ? 'safe'
                    : latest.appetite === 'reduced'
                      ? 'warn'
                      : 'danger',
                )}
                {getStatusCell(
                  '음수',
                  latest.waterIntake === 'normal'
                    ? '정상'
                    : latest.waterIntake === 'increased'
                      ? '증가'
                      : '감소',
                  latest.waterIntake === 'normal' ? 'safe' : 'warn',
                )}
                {getStatusCell(
                  '배뇨',
                  latest.urination === 'normal'
                    ? '정상'
                    : latest.urination === 'straining'
                      ? '힘들어함'
                      : `주의 (실수 ${latest.urinationAccidents}회)`,
                  latest.urination === 'normal'
                    ? 'safe'
                    : latest.urination === 'straining'
                      ? 'danger'
                      : 'warn',
                )}
                {getStatusCell(
                  '배변',
                  latest.defecation === 'normal'
                    ? '정상'
                    : latest.defecation === 'constipation'
                      ? '변비'
                      : latest.defecation === 'diarrhea'
                        ? '설사'
                        : '실수',
                  latest.defecation === 'normal' ? 'safe' : 'warn',
                )}
                {getStatusCell(
                  '보행',
                  latest.mobility === 'normal'
                    ? '정상'
                    : latest.mobility === 'stiff'
                      ? '뻣뻣/불편'
                      : '부축 필요',
                  latest.mobility === 'normal' ? 'safe' : 'warn',
                )}
                {getStatusCell(
                  '수면·인지',
                  latest.sleep === 'normal'
                    ? '안정'
                    : latest.sleep === 'excessive'
                      ? '과수면'
                      : '야간 배회',
                  latest.sleep === 'normal' ? 'safe' : 'warn',
                )}
              </div>
            ) : (
              <div className="mt-4 rounded-[var(--radius-md)] border border-dashed border-[var(--border-strong)] p-5 text-center">
                <p className="text-sm text-[var(--text-secondary)]">
                  아직 {pet.name}의 일일 건강 기록이 없습니다.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('record', { recordSubTab: 'daily' })}
                  className="btn-primary mt-3"
                >
                  첫 건강 기록 시작하기
                </button>
              </div>
            )}
          </section>

          {/* Today's Medications */}
          <section className="surface-panel p-5" aria-labelledby="today-meds-heading">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Pill className="h-4 w-4 text-[var(--brand-primary)]" aria-hidden="true" />
                <h2 id="today-meds-heading" className="text-base font-bold">
                  오늘의 투약 체크 ({today})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('hospital')}
                className="text-xs font-semibold text-[var(--brand-primary)] hover:underline"
              >
                투약 관리
              </button>
            </div>

            {activeMeds.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--text-muted)]">
                등록된 복용 약물이 없습니다. 병원·리포트 탭에서 처방약과 영양제를 추가할 수 있습니다.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {activeMeds.map((med) => {
                  const taken = med.takenDates.includes(today);
                  return (
                    <li
                      key={med.id}
                      className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[var(--text-primary)]">
                          {med.name}
                        </div>
                        <div className="text-xs text-[var(--text-muted)]">
                          {med.schedule} · {med.dosage} ({med.purpose})
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleMedicationToday(med.id)}
                        aria-pressed={taken}
                        className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-[var(--radius-md)] px-3 py-1.5 text-xs font-semibold ${
                          taken
                            ? 'badge-safe'
                            : 'border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--brand-primary)]'
                        }`}
                      >
                        {taken && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                        {taken ? '복용 완료' : '복용 체크'}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        {/* Right: Observed Health Change Signals + Recommended Actions */}
        <section className="surface-panel p-5 lg:col-span-6" aria-labelledby="signals-heading">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[var(--brand-primary)]" aria-hidden="true" />
              <h2 id="signals-heading" className="text-base font-bold">
                감지된 건강 변화 및 권장 조치
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analysis')}
              className="text-xs font-semibold text-[var(--brand-primary)] hover:underline"
            >
              추이 그래프 보기
            </button>
          </div>

          {risk.signals.length === 0 ? (
            <div className="mt-3 rounded-[var(--radius-md)] border border-[var(--status-safe-border)] bg-[var(--status-safe-bg)] p-4 text-sm text-[var(--status-safe-text)]">
              최근 기록에서 뚜렷한 이상 패턴이나 경고 신호는 감지되지 않았습니다. 꾸준한 일상 기록을 유지해 주세요.
            </div>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {risk.signals.map((sig) => (
                <li
                  key={sig.id}
                  className={`rounded-[var(--radius-md)] p-3.5 ${
                    sig.level === 3
                      ? 'badge-danger'
                      : sig.level === 2
                        ? 'badge-warn'
                        : 'badge-safe'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold">{sig.title}</span>
                    <span className="text-xs font-semibold opacity-90">{sig.category}</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed opacity-95">{sig.detail}</p>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-4 border-t border-[var(--border-subtle)] pt-3.5">
            <h3 className="text-xs font-bold text-[var(--text-secondary)]">보호자 권장 조치</h3>
            <ul className="mt-2 space-y-1.5 text-sm text-[var(--text-primary)]">
              {risk.recommendedActions.map((action) => (
                <li key={action} className="flex items-start gap-2">
                  <span
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--brand-primary)]"
                    aria-hidden="true"
                  />
                  <span>{action}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* Full-Width Balanced Personalized Care Content Hub */}
      <section className="surface-panel p-5 sm:p-6" aria-labelledby="personalized-care-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[var(--brand-accent)]" aria-hidden="true" />
              <h2 id="personalized-care-heading" className="text-base font-bold">
                {pet.name} 맞춤 질환 백과 · 생활고충 케어 가이드
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              등록된 연령·보유 질환·최근 기록된 증상과 연결된 핵심 돌봄 콘텐츠입니다.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('care')}
            className="btn-secondary !min-h-[38px] text-xs"
          >
            케어 백과 전체보기
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-2.5">
            <div className="text-xs font-bold text-[var(--brand-primary)]">연관 질환 백과</div>
            {suggestedDiseases.map((disease) => (
              <button
                key={disease.id}
                type="button"
                onClick={() =>
                  onNavigate('care', { careSubTab: 'diseases', diseaseId: disease.id })
                }
                className="flex w-full flex-col rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 text-left hover:border-[var(--brand-primary)]"
              >
                <span className="inline-block w-fit rounded bg-[var(--brand-primary-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--brand-primary)]">
                  질환 백과 · {disease.categoryLabel}
                </span>
                <div className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                  {disease.name}
                </div>
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            <div className="text-xs font-bold text-[var(--brand-accent)]">생활고충 해결 가이드</div>
            {suggestedChallenges.map((challenge) => (
              <button
                key={challenge.id}
                type="button"
                onClick={() =>
                  onNavigate('care', { careSubTab: 'challenges', challengeId: challenge.id })
                }
                className="flex w-full flex-col rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 text-left hover:border-[var(--brand-accent)]"
              >
                <span className="inline-block w-fit rounded bg-[var(--brand-accent-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--brand-accent)]">
                  생활고충 해결 · {challenge.categoryLabel}
                </span>
                <div className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                  {challenge.title}
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
