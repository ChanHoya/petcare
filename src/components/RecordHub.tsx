import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  ClipboardList,
  HeartPulse,
  RotateCcw,
  RotateCw,
  Video,
} from 'lucide-react';
import { nowTimeHHMM, todayIsoDate } from '../lib/storage';
import type {
  AbnormalBehaviorRecord,
  AbnormalBehaviorType,
  AppetiteLevel,
  CirclingDirection,
  CognitiveAssessment,
  CognitiveScores,
  CoughBreathStatus,
  DailyHealthRecord,
  DefecationStatus,
  EmergencyFlag,
  MobilityStatus,
  PetProfile,
  RespiratoryRecord,
  SleepStatus,
  UrinationStatus,
  UrineColor,
  WaterIntakeLevel,
} from '../types/petcare';

export type RecordSubTab = 'daily' | 'behavior' | 'dishaa' | 'srr';

interface RecordHubProps {
  pet: PetProfile;
  initialSubTab?: RecordSubTab;
  dailyRecords: DailyHealthRecord[];
  behaviorRecords: AbnormalBehaviorRecord[];
  cognitiveRecords: CognitiveAssessment[];
  respiratoryRecords: RespiratoryRecord[];
  onAddDailyRecord: (record: Omit<DailyHealthRecord, 'id'>) => void;
  onAddBehaviorRecord: (record: Omit<AbnormalBehaviorRecord, 'id'>) => void;
  onAddCognitiveRecord: (record: Omit<CognitiveAssessment, 'id'>) => void;
  onAddRespiratoryRecord: (record: Omit<RespiratoryRecord, 'id'>) => void;
}

const EMERGENCY_FLAG_OPTIONS: { value: EmergencyFlag; label: string }[] = [
  { value: 'seizure', label: '발작 / 의식 저하' },
  { value: 'dyspnea', label: '호흡곤란 / 청색증' },
  { value: 'sudden_paralysis', label: '갑작스러운 기립 불능 / 마비' },
  { value: 'repeated_vomiting', label: '반복 구토 + 심한 무기력' },
  { value: 'collapse', label: '갑작스러운 실신 / 쓰러짐' },
  { value: 'severe_pain', label: '극심한 통증 호소' },
];

const DISHAA_ITEMS: { key: keyof CognitiveScores; label: string; desc: string }[] = [
  { key: 'disorientation', label: '방향감각 상실', desc: '익숙한 집에서 길을 잃거나 구석·문 경첩 쪽을 바라봄' },
  { key: 'wandering', label: '목적 없는 배회', desc: '뚜렷한 목적 없이 실내를 계속 왔다 갔다 함' },
  { key: 'circling', label: '선회 행동', desc: '한 방향 또는 반복적으로 빙글빙글 돎' },
  { key: 'sleepDisorder', label: '수면-각성 장애', desc: '낮에 과도하게 자고 밤·새벽에 깨어 활동함' },
  { key: 'houseSoiling', label: '배변·배뇨 실수', desc: '잘 가리던 패드를 못 찾거나 잠자리에서 실수' },
  { key: 'reducedInteraction', label: '상호작용 감소', desc: '보호자 귀가나 부름, 쓰다듬기에 반응이 줄어듦' },
  { key: 'activityChange', label: '활동성 변화', desc: '눈에 띄게 무기력해지거나 반대로 초조하게 움직임' },
  { key: 'anxiety', label: '불안·야간 발성', desc: '이유 없이 낑낑거리거나 짖고 분리불안이 심해짐' },
  { key: 'recognitionChange', label: '인식 변화', desc: '익숙한 가족이나 사물을 낯설어하는 반응' },
];

export function RecordHub({
  pet,
  initialSubTab = 'daily',
  dailyRecords,
  behaviorRecords,
  cognitiveRecords,
  respiratoryRecords,
  onAddDailyRecord,
  onAddBehaviorRecord,
  onAddCognitiveRecord,
  onAddRespiratoryRecord,
}: RecordHubProps) {
  const [subTab, setSubTab] = useState<RecordSubTab>(initialSubTab);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  // Daily form state
  const [dailyDate, setDailyDate] = useState(todayIsoDate());
  const [appetite, setAppetite] = useState<AppetiteLevel>('normal');
  const [waterIntake, setWaterIntake] = useState<WaterIntakeLevel>('normal');
  const [waterMl, setWaterMl] = useState('');
  const [urination, setUrination] = useState<UrinationStatus>('normal');
  const [urinationAccidents, setUrinationAccidents] = useState(0);
  const [urineColor, setUrineColor] = useState<UrineColor>('normal');
  const [defecation, setDefecation] = useState<DefecationStatus>('normal');
  const [mobility, setMobility] = useState<MobilityStatus>('normal');
  const [sleep, setSleep] = useState<SleepStatus>('normal');
  const [sleepHours, setSleepHours] = useState('13');
  const [coughBreath, setCoughBreath] = useState<CoughBreathStatus>('normal');
  const [weightKg, setWeightKg] = useState(String(pet.weightKg));
  const [emergencyFlags, setEmergencyFlags] = useState<EmergencyFlag[]>([]);
  const [dailyNotes, setDailyNotes] = useState('');

  useEffect(() => {
    setWeightKg(String(pet.weightKg));
  }, [pet.id, pet.weightKg]);

  // Abnormal behavior form state
  const [bhDate, setBhDate] = useState(todayIsoDate());
  const [bhTime, setBhTime] = useState(nowTimeHHMM());
  const [bhType, setBhType] = useState<AbnormalBehaviorType>('circling');
  const [bhDirection, setBhDirection] = useState<CirclingDirection>('clockwise');
  const [bhDuration, setBhDuration] = useState('4');
  const [bhFreq, setBhFreq] = useState('2');
  const [bhFellDown, setBhFellDown] = useState(false);
  const [bhHeadTilt, setBhHeadTilt] = useState(false);
  const [bhNystagmus, setBhNystagmus] = useState(false);
  const [bhResponds, setBhResponds] = useState(true);
  const [bhVideo, setBhVideo] = useState(false);
  const [bhNotes, setBhNotes] = useState('');

  // DISHAA cognitive state
  const [cogDate, setCogDate] = useState(todayIsoDate());
  const [cogScores, setCogScores] = useState<CognitiveScores>({
    disorientation: 0,
    wandering: 0,
    circling: 0,
    sleepDisorder: 0,
    houseSoiling: 0,
    reducedInteraction: 0,
    activityChange: 0,
    anxiety: 0,
    recognitionChange: 0,
  });
  const [cogNotes, setCogNotes] = useState('');

  // SRR live tap counter state
  const [srrTargetSeconds, setSrrTargetSeconds] = useState<30 | 60>(30);
  const [srrRunning, setSrrRunning] = useState(false);
  const [srrElapsed, setSrrElapsed] = useState(0);
  const [srrTaps, setSrrTaps] = useState(0);
  const [srrManualBpm, setSrrManualBpm] = useState('');
  const [srrState, setSrrState] = useState<'deep_sleep' | 'resting'>('deep_sleep');
  const [srrNotes, setSrrNotes] = useState('');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!srrRunning) return;
    timerRef.current = window.setInterval(() => {
      setSrrElapsed((prev) => {
        if (prev + 1 >= srrTargetSeconds) {
          setSrrRunning(false);
          return srrTargetSeconds;
        }
        return prev + 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, [srrRunning, srrTargetSeconds]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  };

  const toggleFlag = (flag: EmergencyFlag) => {
    setEmergencyFlags((prev) =>
      prev.includes(flag) ? prev.filter((f) => f !== flag) : [...prev, flag],
    );
  };

  const handleDailySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAddDailyRecord({
      petId: pet.id,
      date: dailyDate,
      appetite,
      waterIntake,
      waterMl: waterMl ? Number(waterMl) : undefined,
      urination,
      urinationAccidents: urination === 'normal' ? 0 : Math.max(1, urinationAccidents),
      urineColor,
      defecation,
      mobility,
      sleep,
      sleepHours: sleepHours ? Number(sleepHours) : undefined,
      coughBreath,
      weightKg: weightKg ? Number(weightKg) : undefined,
      emergencyFlags,
      notes: dailyNotes.trim(),
    });
    setDailyNotes('');
    setEmergencyFlags([]);
    showToast(`${pet.name}의 ${dailyDate} 일일 건강 기록을 저장했습니다.`);
  };

  const handleBehaviorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAddBehaviorRecord({
      petId: pet.id,
      date: bhDate,
      time: bhTime,
      type: bhType,
      circlingDirection: bhType === 'circling' ? bhDirection : 'none',
      durationMinutes: Math.max(1, Number(bhDuration) || 1),
      frequency: Math.max(1, Number(bhFreq) || 1),
      fellDown: bhFellDown,
      headTilt: bhHeadTilt,
      nystagmus: bhNystagmus,
      respondsToOwner: bhResponds,
      videoRecorded: bhVideo,
      contextNotes: bhNotes.trim(),
    });
    setBhNotes('');
    showToast(`${pet.name}의 선회·이상행동 기록을 저장했습니다.`);
  };

  const dishTotal = Object.values(cogScores).reduce((sum, v) => sum + v, 0);

  const handleCognitiveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAddCognitiveRecord({
      petId: pet.id,
      date: cogDate,
      scores: { ...cogScores },
      totalScore: dishTotal,
      notes: cogNotes.trim(),
    });
    setCogNotes('');
    showToast(`치매(DISHAA) 평가(${dishTotal}/27점)를 저장했습니다.`);
  };

  const handleSrrTap = () => {
    if (!srrRunning && srrElapsed === 0) {
      setSrrRunning(true);
      setSrrTaps(1);
      return;
    }
    if (srrRunning) {
      setSrrTaps((prev) => prev + 1);
    }
  };

  const resetSrrCounter = () => {
    setSrrRunning(false);
    setSrrElapsed(0);
    setSrrTaps(0);
  };

  const computedSrrBpm =
    srrManualBpm.trim() !== ''
      ? Number(srrManualBpm)
      : srrTaps > 0 && srrElapsed > 0
        ? Math.round((srrTaps / Math.max(srrElapsed, 1)) * 60)
        : srrTaps > 0
          ? Math.round((srrTaps * 60) / srrTargetSeconds)
          : 0;

  const handleSaveSrr = () => {
    if (!computedSrrBpm || computedSrrBpm < 5 || computedSrrBpm > 120) return;
    onAddRespiratoryRecord({
      petId: pet.id,
      date: todayIsoDate(),
      time: nowTimeHHMM(),
      bpm: computedSrrBpm,
      durationSeconds: srrManualBpm ? 60 : Math.max(srrElapsed, srrTargetSeconds),
      state: srrState,
      notes: srrNotes.trim(),
    });
    resetSrrCounter();
    setSrrManualBpm('');
    setSrrNotes('');
    showToast(`안정시 호흡수 ${computedSrrBpm}회/분을 저장했습니다.`);
  };

  const petDaily = dailyRecords
    .filter((r) => r.petId === pet.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const petBehavior = behaviorRecords
    .filter((r) => r.petId === pet.id)
    .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
  const petCog = cognitiveRecords
    .filter((r) => r.petId === pet.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const petSrr = respiratoryRecords
    .filter((r) => r.petId === pet.id)
    .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">{pet.name} 건강·증상 기록</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            하루 1~2분 기록으로 작은 변화와 질환 위험 신호를 데이터로 축적합니다.
          </p>
        </div>

        <nav
          aria-label="기록 유형 선택"
          className="flex flex-wrap gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1"
        >
          {[
            { id: 'daily', label: '일일 건강 체크', icon: ClipboardList },
            { id: 'behavior', label: '선회·이상행동', icon: RotateCw },
            { id: 'dishaa', label: '치매(DISHAA)', icon: Brain },
            { id: 'srr', label: '호흡수(SRR)', icon: HeartPulse },
          ].map(({ id, label, icon: Icon }) => {
            const active = subTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSubTab(id as RecordSubTab)}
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

      {toast && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--status-safe-border)] bg-[var(--status-safe-bg)] px-4 py-3 text-sm font-semibold text-[var(--status-safe-text)]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {/* SUB-TAB 1: DAILY HEALTH CHECK */}
      {subTab === 'daily' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form onSubmit={handleDailySubmit} className="surface-panel space-y-5 p-5 lg:col-span-7">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <h2 className="text-base font-bold">오늘의 건강 체크 입력</h2>
              <div className="flex items-center gap-2">
                <label htmlFor="daily-date" className="text-xs font-medium text-[var(--text-muted)]">
                  날짜
                </label>
                <input
                  id="daily-date"
                  type="date"
                  value={dailyDate}
                  onChange={(e) => setDailyDate(e.target.value)}
                  className="input-field !min-h-[38px] !w-auto !py-1 text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="daily-appetite" className="mb-1 block text-sm font-semibold">
                  식사 상태
                </label>
                <select
                  id="daily-appetite"
                  value={appetite}
                  onChange={(e) => setAppetite(e.target.value as AppetiteLevel)}
                  className="input-field"
                >
                  <option value="normal">정상 (평소처럼 잘 먹음)</option>
                  <option value="reduced">감소 (남기거나 입맛 저하)</option>
                  <option value="minimal">거의 먹지 않음</option>
                </select>
              </div>

              <div>
                <label htmlFor="daily-water" className="mb-1 block text-sm font-semibold">
                  음수 상태
                </label>
                <select
                  id="daily-water"
                  value={waterIntake}
                  onChange={(e) => setWaterIntake(e.target.value as WaterIntakeLevel)}
                  className="input-field"
                >
                  <option value="normal">정상</option>
                  <option value="increased">증가 (평소보다 많이 마심)</option>
                  <option value="decreased">감소 (잘 안 마심)</option>
                </select>
              </div>

              <div>
                <label htmlFor="daily-urination" className="mb-1 block text-sm font-semibold">
                  배뇨 상태
                </label>
                <select
                  id="daily-urination"
                  value={urination}
                  onChange={(e) => {
                    const next = e.target.value as UrinationStatus;
                    setUrination(next);
                    if (next === 'normal') setUrinationAccidents(0);
                    else if (urinationAccidents === 0) setUrinationAccidents(1);
                  }}
                  className="input-field"
                >
                  <option value="normal">정상</option>
                  <option value="accident">실내 배뇨 실수</option>
                  <option value="incontinence">잠자리 소변/요실금 의심</option>
                  <option value="straining">배뇨 시 힘들어함 (즉시 주의)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="daily-accidents" className="mb-1 block text-sm font-semibold">
                    배뇨 실수 횟수
                  </label>
                  <input
                    id="daily-accidents"
                    type="number"
                    min={0}
                    max={20}
                    value={urinationAccidents}
                    onChange={(e) => setUrinationAccidents(Number(e.target.value))}
                    className="input-field tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="daily-urine-color" className="mb-1 block text-sm font-semibold">
                    소변 색
                  </label>
                  <select
                    id="daily-urine-color"
                    value={urineColor}
                    onChange={(e) => setUrineColor(e.target.value as UrineColor)}
                    className="input-field"
                  >
                    <option value="normal">정상(연노랑)</option>
                    <option value="dark">진함</option>
                    <option value="cloudy">혼탁</option>
                    <option value="bloody">붉음/혈뇨</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="daily-defecation" className="mb-1 block text-sm font-semibold">
                  배변 상태
                </label>
                <select
                  id="daily-defecation"
                  value={defecation}
                  onChange={(e) => setDefecation(e.target.value as DefecationStatus)}
                  className="input-field"
                >
                  <option value="normal">정상</option>
                  <option value="constipation">변비</option>
                  <option value="diarrhea">설사 / 묽은 변</option>
                  <option value="accident">배변 실수</option>
                </select>
              </div>

              <div>
                <label htmlFor="daily-mobility" className="mb-1 block text-sm font-semibold">
                  보행·관절 상태
                </label>
                <select
                  id="daily-mobility"
                  value={mobility}
                  onChange={(e) => setMobility(e.target.value as MobilityStatus)}
                  className="input-field"
                >
                  <option value="normal">정상</option>
                  <option value="stiff">뻣뻣함 / 절뚝·미끄러짐</option>
                  <option value="assistance">부축 필요 / 비틀거림</option>
                </select>
              </div>

              <div>
                <label htmlFor="daily-sleep" className="mb-1 block text-sm font-semibold">
                  수면 패턴
                </label>
                <select
                  id="daily-sleep"
                  value={sleep}
                  onChange={(e) => setSleep(e.target.value as SleepStatus)}
                  className="input-field"
                >
                  <option value="normal">안정적 수면</option>
                  <option value="excessive">평소보다 과수면</option>
                  <option value="night_wandering">야간 배회 / 밤에 자주 깸</option>
                </select>
              </div>

              <div>
                <label htmlFor="daily-cough" className="mb-1 block text-sm font-semibold">
                  기침·호흡 상태
                </label>
                <select
                  id="daily-cough"
                  value={coughBreath}
                  onChange={(e) => setCoughBreath(e.target.value as CoughBreathStatus)}
                  className="input-field"
                >
                  <option value="normal">정상</option>
                  <option value="mild_cough">가벼운 기침 (1~2회)</option>
                  <option value="frequent_cough">잦은 기침</option>
                  <option value="labored">호흡 불편 / 호흡곤란 (응급)</option>
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:col-span-2">
                <div>
                  <label htmlFor="daily-weight" className="mb-1 block text-xs font-semibold">
                    체중 (kg)
                  </label>
                  <input
                    id="daily-weight"
                    type="number"
                    step="0.05"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    className="input-field tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="daily-water-ml" className="mb-1 block text-xs font-semibold">
                    음수량 (ml, 선택)
                  </label>
                  <input
                    id="daily-water-ml"
                    type="number"
                    placeholder="예: 220"
                    value={waterMl}
                    onChange={(e) => setWaterMl(e.target.value)}
                    className="input-field tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="daily-sleep-hrs" className="mb-1 block text-xs font-semibold">
                    수면시간 (시간)
                  </label>
                  <input
                    id="daily-sleep-hrs"
                    type="number"
                    step="0.5"
                    value={sleepHours}
                    onChange={(e) => setSleepHours(e.target.value)}
                    className="input-field tabular-nums"
                  />
                </div>
              </div>
            </div>

            {/* Emergency Red-Flag Checkboxes */}
            <fieldset className="rounded-[var(--radius-md)] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-3.5">
              <legend className="px-1 text-xs font-bold text-[var(--status-danger-text)]">
                즉시 진료가 필요한 응급 징후 체크 (해당 시에만 선택)
              </legend>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {EMERGENCY_FLAG_OPTIONS.map((opt) => (
                  <label
                    key={opt.value}
                    className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--status-danger-text)]"
                  >
                    <input
                      type="checkbox"
                      checked={emergencyFlags.includes(opt.value)}
                      onChange={() => toggleFlag(opt.value)}
                      className="h-4 w-4 accent-[var(--status-danger-text)]"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div>
              <label htmlFor="daily-notes" className="mb-1 block text-sm font-semibold">
                특이사항 메모
              </label>
              <textarea
                id="daily-notes"
                rows={2}
                value={dailyNotes}
                onChange={(e) => setDailyNotes(e.target.value)}
                placeholder="사료 급여 반응, 산책 컨디션, 이상행동 전후 상황 등을 간단히 적어주세요."
                className="input-field"
              />
            </div>

            <button type="submit" className="btn-primary w-full">
              일일 건강 기록 저장하기
            </button>
          </form>

          {/* Daily Record History Table */}
          <section className="surface-panel p-5 lg:col-span-5">
            <h2 className="text-base font-bold">최근 일일 기록 ({petDaily.length}건)</h2>
            {petDaily.length === 0 ? (
              <p className="mt-4 text-sm text-[var(--text-muted)]">아직 저장된 일일 기록이 없습니다.</p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                      <th className="py-2 pr-2 font-medium">날짜</th>
                      <th className="py-2 pr-2 font-medium">식욕/음수</th>
                      <th className="py-2 pr-2 font-medium">배뇨실수</th>
                      <th className="py-2 font-medium">체중</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {petDaily.slice(0, 10).map((rec) => (
                      <tr key={rec.id}>
                        <td className="py-2.5 pr-2 font-medium tabular-nums">{rec.date.slice(5)}</td>
                        <td className="py-2.5 pr-2 text-xs">
                          {rec.appetite === 'normal' ? '정상' : rec.appetite === 'reduced' ? '식욕↓' : '절식'} /{' '}
                          {rec.waterIntake === 'normal' ? '정상' : rec.waterIntake === 'increased' ? '음수↑' : '음수↓'}
                        </td>
                        <td className="py-2.5 pr-2 text-xs tabular-nums">
                          {rec.urinationAccidents > 0 ? (
                            <span className="badge-warn rounded-full px-2 py-0.5 font-semibold">
                              {rec.urinationAccidents}회
                            </span>
                          ) : (
                            '없음'
                          )}
                        </td>
                        <td className="py-2.5 text-xs tabular-nums">
                          {rec.weightKg ? `${rec.weightKg}kg` : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* SUB-TAB 2: CIRCLING & ABNORMAL BEHAVIOR */}
      {subTab === 'behavior' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form onSubmit={handleBehaviorSubmit} className="surface-panel space-y-4 p-5 lg:col-span-6">
            <div className="rounded-[var(--radius-md)] border border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] p-3.5 text-xs text-[var(--status-warn-text)]">
              <div className="flex items-center gap-1.5 font-bold">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                선회·균형장애 관찰 주의사항
              </div>
              <p className="mt-1 leading-relaxed">
                한 방향으로 계속 도는 선회 행동은 치매(CDS)뿐 아니라 전정계·신경계 질환의 신호일 수 있습니다.
                머리 기울임이나 눈동자 떨림(안진)이 동반되면 영상을 찍어 신속히 수의사 진료를 받으세요.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="bh-date" className="mb-1 block text-sm font-semibold">
                  발생 날짜
                </label>
                <input
                  id="bh-date"
                  type="date"
                  value={bhDate}
                  onChange={(e) => setBhDate(e.target.value)}
                  className="input-field tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="bh-time" className="mb-1 block text-sm font-semibold">
                  발생 시각
                </label>
                <input
                  id="bh-time"
                  type="time"
                  value={bhTime}
                  onChange={(e) => setBhTime(e.target.value)}
                  className="input-field tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="bh-type" className="mb-1 block text-sm font-semibold">
                  이상행동 유형
                </label>
                <select
                  id="bh-type"
                  value={bhType}
                  onChange={(e) => setBhType(e.target.value as AbnormalBehaviorType)}
                  className="input-field"
                >
                  <option value="circling">선회 (빙글빙글 돎)</option>
                  <option value="wandering">목적 없는 배회</option>
                  <option value="fall">넘어짐 / 비틀거림</option>
                  <option value="head_tilt">머리 기울임 (헤드틸트)</option>
                  <option value="staring">벽·구석 멍하니 응시</option>
                  <option value="vocalizing">이유 없는 야간 울음·짖음</option>
                  <option value="seizure">발작 / 경련 (응급)</option>
                </select>
              </div>
              <div>
                <label htmlFor="bh-dir" className="mb-1 block text-sm font-semibold">
                  선회 방향
                </label>
                <select
                  id="bh-dir"
                  value={bhDirection}
                  disabled={bhType !== 'circling'}
                  onChange={(e) => setBhDirection(e.target.value as CirclingDirection)}
                  className="input-field disabled:opacity-50"
                >
                  <option value="clockwise">시계방향 (오른쪽)</option>
                  <option value="counterclockwise">반시계방향 (왼쪽)</option>
                  <option value="irregular">방향 일정하지 않음</option>
                </select>
              </div>
              <div>
                <label htmlFor="bh-duration" className="mb-1 block text-sm font-semibold">
                  지속시간 (분)
                </label>
                <input
                  id="bh-duration"
                  type="number"
                  min={1}
                  max={180}
                  value={bhDuration}
                  onChange={(e) => setBhDuration(e.target.value)}
                  className="input-field tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="bh-freq" className="mb-1 block text-sm font-semibold">
                  발생 횟수
                </label>
                <input
                  id="bh-freq"
                  type="number"
                  min={1}
                  max={50}
                  value={bhFreq}
                  onChange={(e) => setBhFreq(e.target.value)}
                  className="input-field tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-sm">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={bhFellDown}
                  onChange={(e) => setBhFellDown(e.target.checked)}
                  className="h-4 w-4 accent-[var(--brand-primary)]"
                />
                넘어짐 / 주저앉음
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={bhHeadTilt}
                  onChange={(e) => setBhHeadTilt(e.target.checked)}
                  className="h-4 w-4 accent-[var(--brand-primary)]"
                />
                머리 기울임 동반
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={bhNystagmus}
                  onChange={(e) => setBhNystagmus(e.target.checked)}
                  className="h-4 w-4 accent-[var(--status-danger-text)]"
                />
                눈동자 떨림 (안진)
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={bhResponds}
                  onChange={(e) => setBhResponds(e.target.checked)}
                  className="h-4 w-4 accent-[var(--brand-primary)]"
                />
                보호자 부름에 반응함
              </label>
              <label className="col-span-2 flex cursor-pointer items-center gap-2 font-medium text-[var(--brand-primary)]">
                <input
                  type="checkbox"
                  checked={bhVideo}
                  onChange={(e) => setBhVideo(e.target.checked)}
                  className="h-4 w-4 accent-[var(--brand-primary)]"
                />
                <Video className="h-4 w-4" aria-hidden="true" />
                병원 제출용 동영상 촬영 완료 (스마트폰 보관)
              </label>
            </div>

            <div>
              <label htmlFor="bh-notes" className="mb-1 block text-sm font-semibold">
                선회·이상행동 전후 상황
              </label>
              <textarea
                id="bh-notes"
                rows={2}
                value={bhNotes}
                onChange={(e) => setBhNotes(e.target.value)}
                placeholder="예: 새벽에 물 마신 직후 거실에서 시계방향으로 4분간 돌다가 안아주니 진정됨"
                className="input-field"
              />
            </div>

            <button type="submit" className="btn-primary w-full">
              이상행동 기록 저장하기
            </button>
          </form>

          <section className="surface-panel p-5 lg:col-span-6">
            <h2 className="text-base font-bold">이상행동 누적 일지 ({petBehavior.length}건)</h2>
            {petBehavior.length === 0 ? (
              <p className="mt-4 text-sm text-[var(--text-muted)]">
                기록된 선회·이상행동이 없습니다. 이상행동 관찰 시 방향·지속시간·동반 증상을 함께 기록해 두면 병원 진료에 큰 도움이 됩니다.
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {petBehavior.map((bh) => {
                  const dirLabel =
                    bh.circlingDirection === 'clockwise'
                      ? '시계방향'
                      : bh.circlingDirection === 'counterclockwise'
                        ? '반시계방향'
                        : bh.circlingDirection === 'irregular'
                          ? '방향 불규칙'
                          : '';
                  return (
                    <li
                      key={bh.id}
                      className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-sm font-bold">
                          {bh.type === 'circling'
                            ? `선회 (${dirLabel})`
                            : bh.type === 'seizure'
                              ? '발작/경련'
                              : bh.type === 'wandering'
                                ? '배회'
                                : bh.type === 'head_tilt'
                                  ? '머리 기울임'
                                  : '이상행동'}{' '}
                          · {bh.frequency}회 / {bh.durationMinutes}분
                        </div>
                        <span className="text-xs text-[var(--text-muted)] tabular-nums">
                          {bh.date} {bh.time}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                        {bh.fellDown && (
                          <span className="badge-warn rounded-full px-2 py-0.5 font-semibold">넘어짐</span>
                        )}
                        {bh.headTilt && (
                          <span className="badge-warn rounded-full px-2 py-0.5 font-semibold">머리 기울임</span>
                        )}
                        {bh.nystagmus && (
                          <span className="badge-danger rounded-full px-2 py-0.5 font-semibold">
                            눈동자 떨림(안진)
                          </span>
                        )}
                        <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[var(--text-secondary)]">
                          {bh.respondsToOwner ? '보호자 반응 있음' : '보호자 반응 저하'}
                        </span>
                        {bh.videoRecorded && (
                          <span className="badge-info rounded-full px-2 py-0.5 font-semibold">
                            영상 촬영됨
                          </span>
                        )}
                      </div>
                      {bh.contextNotes && (
                        <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                          {bh.contextNotes}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* SUB-TAB 3: COGNITIVE DISHAA CHECK */}
      {subTab === 'dishaa' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form onSubmit={handleCognitiveSubmit} className="surface-panel space-y-4 p-5 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
              <div>
                <h2 className="text-base font-bold">노견 치매(CDS / DISHAA) 9항목 관찰 체크</h2>
                <p className="text-xs text-[var(--text-muted)]">
                  0 없음 · 1 가끔(주 1~2회) · 2 자주(주 3~5회) · 3 매일/심함 (진단이 아닌 변화 추적용)
                </p>
              </div>
              <div className="flex items-center gap-3">
                <input
                  id="cog-date"
                  name="cogDate"
                  aria-label="평가 날짜"
                  type="date"
                  value={cogDate}
                  onChange={(e) => setCogDate(e.target.value)}
                  className="input-field !min-h-[38px] !w-auto !py-1 text-sm tabular-nums"
                />
                <div className="rounded-[var(--radius-md)] bg-[var(--brand-primary-soft)] px-3 py-1.5 text-sm font-bold text-[var(--brand-primary)] tabular-nums">
                  총 {dishTotal} / 27점
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {DISHAA_ITEMS.map((item) => (
                <div
                  key={item.key}
                  className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold">{item.label}</div>
                    <div className="text-xs text-[var(--text-muted)]">{item.desc}</div>
                  </div>
                  <div className="flex shrink-0 gap-1.5" role="group" aria-label={`${item.label} 점수`}>
                    {[0, 1, 2, 3].map((score) => {
                      const selected = cogScores[item.key] === score;
                      return (
                        <button
                          key={score}
                          type="button"
                          onClick={() =>
                            setCogScores((prev) => ({
                              ...prev,
                              [item.key]: score,
                            }))
                          }
                          aria-pressed={selected}
                          className={`min-h-[40px] min-w-[44px] rounded-[var(--radius-sm)] border text-sm font-semibold tabular-nums ${
                            selected
                              ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[var(--text-inverse)]'
                              : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                          }`}
                        >
                          {score}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div>
              <label htmlFor="cog-notes" className="mb-1 block text-sm font-semibold">
                관찰 메모
              </label>
              <input
                id="cog-notes"
                type="text"
                value={cogNotes}
                onChange={(e) => setCogNotes(e.target.value)}
                placeholder="특이하게 변화한 행동이나 통증·시력 요인 메모"
                className="input-field"
              />
            </div>

            <button type="submit" className="btn-primary w-full">
              치매(DISHAA) 관찰 평가 저장하기
            </button>
          </form>

          <section className="surface-panel p-5 lg:col-span-4">
            <h2 className="text-base font-bold">인지 점수 추이 ({petCog.length}건)</h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              0~6 정상 범위 · 7~13 초기 관찰 · 14~27 적극적 병원 상담 권장
            </p>
            <ul className="mt-4 space-y-2.5">
              {petCog.map((rec) => (
                <li
                  key={rec.id}
                  className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[var(--text-muted)] tabular-nums">
                      {rec.date}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                        rec.totalScore >= 14
                          ? 'badge-warn'
                          : rec.totalScore >= 7
                            ? 'badge-info'
                            : 'badge-safe'
                      }`}
                    >
                      {rec.totalScore} / 27점
                    </span>
                  </div>
                  {rec.notes && (
                    <p className="mt-1.5 text-xs text-[var(--text-secondary)]">{rec.notes}</p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {/* SUB-TAB 4: RESTING RESPIRATORY RATE (SRR) TAP COUNTER */}
      {subTab === 'srr' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="surface-panel space-y-5 p-5 lg:col-span-7">
            <div>
              <h2 className="text-base font-bold">안정시 호흡수(SRR) 간편 측정기</h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                심장질환(MMVD)과 노견 호흡기 관리의 가장 중요한 홈케어 지표입니다. 아이가{' '}
                <strong>깊이 잠든 상태</strong>에서 가슴이 한 번 오르내릴 때마다 아래 버튼을 탭하세요.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex gap-1.5">
                {([30, 60] as const).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => {
                      resetSrrCounter();
                      setSrrTargetSeconds(sec);
                    }}
                    className={`min-h-[40px] rounded-[var(--radius-md)] border px-3 text-sm font-semibold tabular-nums ${
                      srrTargetSeconds === sec
                        ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]'
                        : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {sec}초 측정
                  </button>
                ))}
              </div>
              <select
                id="srr-state"
                name="srrState"
                aria-label="측정 시 반려견 상태"
                value={srrState}
                onChange={(e) => setSrrState(e.target.value as 'deep_sleep' | 'resting')}
                className="input-field !w-auto text-sm"
              >
                <option value="deep_sleep">깊은 수면 중 (권장)</option>
                <option value="resting">깨어 있으나 안정 휴식</option>
              </select>
            </div>

            {/* Interactive Tap Pad */}
            <div className="rounded-[var(--radius-lg)] border border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)] p-5 text-center">
              <div className="flex items-center justify-center gap-6 text-sm font-medium text-[var(--brand-primary)] tabular-nums">
                <span>
                  경과: <strong>{srrElapsed}초</strong> / {srrTargetSeconds}초
                </span>
                <span>
                  호흡 횟수: <strong>{srrTaps}회</strong>
                </span>
              </div>

              <button
                type="button"
                onClick={handleSrrTap}
                className="mt-4 inline-flex min-h-[112px] w-full max-w-sm flex-col items-center justify-center rounded-[var(--radius-lg)] bg-[var(--brand-primary)] px-6 py-4 text-[var(--text-inverse)] shadow-[var(--shadow-sm)] hover:bg-[var(--brand-primary-hover)] active:translate-y-0.5"
              >
                <HeartPulse className="h-7 w-7" aria-hidden="true" />
                <span className="mt-1.5 text-lg font-bold">
                  {srrRunning ? '가슴이 올라올 때마다 탭' : '여기를 눌러 호흡 측정 시작'}
                </span>
                <span className="mt-0.5 text-xs opacity-90 tabular-nums">
                  예상 분당 호흡수: {computedSrrBpm > 0 ? `${computedSrrBpm} 회/분` : '-- 회/분'}
                </span>
              </button>

              <div className="mt-3 flex justify-center gap-2">
                <button type="button" onClick={resetSrrCounter} className="btn-secondary !min-h-[38px] text-xs">
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  초기화
                </button>
              </div>
            </div>

            {/* Manual Entry + Save */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="srr-manual" className="mb-1 block text-xs font-semibold">
                  또는 직접 분당 호흡수 입력 (회/분)
                </label>
                <input
                  id="srr-manual"
                  type="number"
                  min={8}
                  max={100}
                  placeholder="예: 24"
                  value={srrManualBpm}
                  onChange={(e) => setSrrManualBpm(e.target.value)}
                  className="input-field tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="srr-notes" className="mb-1 block text-xs font-semibold">
                  측정 메모
                </label>
                <input
                  id="srr-notes"
                  type="text"
                  placeholder="예: 심장약 복용 2시간 후 깊은 수면"
                  value={srrNotes}
                  onChange={(e) => setSrrNotes(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>

            {computedSrrBpm > 0 && (
              <div
                className={`rounded-[var(--radius-md)] p-3 text-sm font-medium ${
                  computedSrrBpm >= 40
                    ? 'badge-danger'
                    : computedSrrBpm >= 30
                      ? 'badge-warn'
                      : 'badge-safe'
                }`}
              >
                계산된 안정시 호흡수: <strong className="tabular-nums">{computedSrrBpm}회/분</strong> —{' '}
                {computedSrrBpm >= 40
                  ? '즉시 동물병원 연락이 필요한 응급 범위입니다.'
                  : computedSrrBpm >= 30
                    ? '주의 범위(30회/분 이상)입니다. 1~2시간 뒤 재측정하고 지속 시 진료를 권장합니다.'
                    : '안정적인 정상 범위(30회/분 미만)입니다.'}
              </div>
            )}

            <button
              type="button"
              onClick={handleSaveSrr}
              disabled={!computedSrrBpm || computedSrrBpm < 5}
              className="btn-primary w-full"
            >
              호흡수 기록 저장 ({computedSrrBpm > 0 ? `${computedSrrBpm}회/분` : '측정 필요'})
            </button>
          </section>

          <section className="surface-panel p-5 lg:col-span-5">
            <h2 className="text-base font-bold">안정시 호흡수(SRR) 기록 ({petSrr.length}건)</h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              정상: 15~29회/분 · 주의: 30~39회/분 · 응급 확인: 40회/분 이상
            </p>
            <ul className="mt-4 space-y-2.5">
              {petSrr.map((rec) => (
                <li
                  key={rec.id}
                  className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5"
                >
                  <div>
                    <div className="text-xs font-medium text-[var(--text-muted)] tabular-nums">
                      {rec.date} {rec.time} · {rec.state === 'deep_sleep' ? '깊은 수면' : '휴식'}
                    </div>
                    {rec.notes && (
                      <div className="mt-0.5 text-xs text-[var(--text-secondary)]">{rec.notes}</div>
                    )}
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-sm font-bold tabular-nums ${
                      rec.bpm >= 40 ? 'badge-danger' : rec.bpm >= 30 ? 'badge-warn' : 'badge-safe'
                    }`}
                  >
                    {rec.bpm} 회/분
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
