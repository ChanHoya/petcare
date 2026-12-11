import { useState } from 'react';
import { Calendar, Check, FileText, Pill, Plus, Printer, Stethoscope } from 'lucide-react';
import { DISEASE_GUIDES } from '../data/diseases';
import { todayIsoDate } from '../lib/storage';
import type {
  AbnormalBehaviorRecord,
  CognitiveAssessment,
  DailyHealthRecord,
  MedicalRecord,
  Medication,
  PetProfile,
  RespiratoryRecord,
  RiskAssessmentResult,
} from '../types/petcare';
import { getLifeStageLabel } from '../types/petcare';
import { RiskBadge } from './RiskBadge';

interface HospitalAndReportProps {
  pet: PetProfile;
  risk: RiskAssessmentResult;
  dailyRecords: DailyHealthRecord[];
  behaviorRecords: AbnormalBehaviorRecord[];
  cognitiveRecords: CognitiveAssessment[];
  respiratoryRecords: RespiratoryRecord[];
  medicalRecords: MedicalRecord[];
  medications: Medication[];
  onAddMedicalRecord: (record: Omit<MedicalRecord, 'id'>) => void;
  onAddMedication: (med: Omit<Medication, 'id' | 'takenDates'>) => void;
  onToggleMedicationToday: (medId: string) => void;
}

const BASELINE_LABELS: Record<string, string> = {
  normal: '정상',
  good: '양호',
  fair: '보통',
  poor: '불량',
  reduced: '저하/감소',
  blind: '거의 안 보임',
  deaf: '거의 안 들림',
  uncomfortable: '불편',
  needs_support: '부축 필요',
  minimal: '거의 안 먹음',
  increased: '증가',
  decreased: '감소',
  accident: '실수 있음',
  incontinence: '요실금 의심',
  constipation: '변비',
  diarrhea: '설사',
  suspected: '의심',
  abnormal: '이상행동 있음',
};

export function HospitalAndReport({
  pet,
  risk,
  dailyRecords,
  behaviorRecords,
  cognitiveRecords,
  respiratoryRecords,
  medicalRecords,
  medications,
  onAddMedicalRecord,
  onAddMedication,
  onToggleMedicationToday,
}: HospitalAndReportProps) {
  const [reportDays, setReportDays] = useState<7 | 14 | 30>(14);
  const [guardianNoteForVet, setGuardianNoteForVet] = useState('');

  // New medical record form
  const [visitDate, setVisitDate] = useState(todayIsoDate());
  const [hospitalName, setHospitalName] = useState(pet.hospitalName);
  const [vetName, setVetName] = useState(pet.vetName);
  const [diagnosis, setDiagnosis] = useState('');
  const [prescriptionSummary, setPrescriptionSummary] = useState('');
  const [nextVisitDate, setNextVisitDate] = useState('');
  const [bun, setBun] = useState('');
  const [crea, setCrea] = useState('');
  const [sdma, setSdma] = useState('');
  const [visitNotes, setVisitNotes] = useState('');

  // New medication form
  const [medName, setMedName] = useState('');
  const [medPurpose, setMedPurpose] = useState('');
  const [medDosage, setMedDosage] = useState('');
  const [medSchedule, setMedSchedule] = useState<Medication['schedule']>('아침·저녁');

  const today = todayIsoDate();
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - reportDays);
  const cutoffIso = cutoff.toISOString().slice(0, 10);

  const petMeds = medications.filter((m) => m.petId === pet.id);
  const petMedical = medicalRecords
    .filter((m) => m.petId === pet.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const reportDaily = dailyRecords
    .filter((r) => r.petId === pet.id && r.date >= cutoffIso)
    .sort((a, b) => b.date.localeCompare(a.date));
  const reportBehavior = behaviorRecords
    .filter((b) => b.petId === pet.id && b.date >= cutoffIso)
    .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
  const reportSrr = respiratoryRecords
    .filter((s) => s.petId === pet.id && s.date >= cutoffIso)
    .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
  const latestCog = cognitiveRecords
    .filter((c) => c.petId === pet.id)
    .sort((a, b) => b.date.localeCompare(a.date))[0];

  const handleAddVisit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!diagnosis.trim()) return;
    onAddMedicalRecord({
      petId: pet.id,
      date: visitDate,
      hospitalName: hospitalName.trim() || pet.hospitalName || '동물병원',
      vetName: vetName.trim() || pet.vetName || '담당 수의사',
      diagnosis: diagnosis.trim(),
      prescriptionSummary: prescriptionSummary.trim(),
      nextVisitDate: nextVisitDate || undefined,
      labs:
        bun || crea || sdma
          ? {
              bun: bun ? Number(bun) : undefined,
              crea: crea ? Number(crea) : undefined,
              sdma: sdma ? Number(sdma) : undefined,
            }
          : undefined,
      notes: visitNotes.trim(),
    });
    setDiagnosis('');
    setPrescriptionSummary('');
    setBun('');
    setCrea('');
    setSdma('');
    setVisitNotes('');
  };

  const handleAddMed = (e: React.FormEvent) => {
    e.preventDefault();
    if (!medName.trim()) return;
    onAddMedication({
      petId: pet.id,
      name: medName.trim(),
      purpose: medPurpose.trim() || '건강 관리',
      dosage: medDosage.trim() || '처방 용량',
      schedule: medSchedule,
      active: true,
    });
    setMedName('');
    setMedPurpose('');
    setMedDosage('');
  };

  const conditionNames = pet.chronicConditions
    .map((id) => DISEASE_GUIDES.find((d) => d.id === id)?.name)
    .filter(Boolean);

  return (
    <div className="space-y-6">
      <header className="no-print flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">{pet.name} 병원·투약 관리 & 수의사 리포트</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            진료·검사 수치·복약 일정을 관리하고, 병원 방문 시 바로 제출할 수 있는 건강 요약서를 인쇄/PDF로 출력합니다.
          </p>
        </div>
        <button type="button" onClick={() => window.print()} className="btn-primary shrink-0">
          <Printer className="h-4 w-4" aria-hidden="true" />
          수의사 제출용 리포트 인쇄 / PDF 저장
        </button>
      </header>

      {/* Interactive Management Panels (hidden in print) */}
      <div className="no-print grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Medications Manager */}
        <section className="surface-panel space-y-4 p-5 lg:col-span-5">
          <div className="flex items-center gap-2">
            <Pill className="h-5 w-5 text-[var(--brand-primary)]" aria-hidden="true" />
            <h2 className="text-base font-bold">복용 약물 및 영양제 ({petMeds.length})</h2>
          </div>

          <ul className="space-y-2.5">
            {petMeds.map((med) => {
              const taken = med.takenDates.includes(today);
              return (
                <li
                  key={med.id}
                  className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold">{med.name}</div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {med.schedule} · {med.dosage} · {med.purpose}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleMedicationToday(med.id)}
                    aria-pressed={taken}
                    className={`inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-[var(--radius-md)] px-2.5 text-xs font-semibold ${
                      taken
                        ? 'badge-safe'
                        : 'border border-[var(--border-strong)] bg-[var(--bg-surface)]'
                    }`}
                  >
                    {taken && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                    {taken ? '복용 완료' : '오늘 체크'}
                  </button>
                </li>
              );
            })}
          </ul>

          <form
            onSubmit={handleAddMed}
            className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4"
          >
            <div className="text-xs font-bold text-[var(--text-secondary)]">새 처방약 / 영양제 추가</div>
            <input
              id="med-name"
              name="medName"
              type="text"
              value={medName}
              onChange={(e) => setMedName(e.target.value)}
              placeholder="약물·영양제 이름 (예: 피모벤단, 신장 보조제)"
              aria-label="약물 이름"
              className="input-field"
              required
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                id="med-dosage"
                name="medDosage"
                type="text"
                value={medDosage}
                onChange={(e) => setMedDosage(e.target.value)}
                placeholder="용량 (예: 0.5정)"
                aria-label="용량"
                className="input-field"
              />
              <select
                id="med-schedule"
                name="medSchedule"
                value={medSchedule}
                onChange={(e) => setMedSchedule(e.target.value as Medication['schedule'])}
                aria-label="복용 주기"
                className="input-field"
              >
                <option value="아침">아침</option>
                <option value="저녁">저녁</option>
                <option value="아침·저녁">아침·저녁</option>
                <option value="필요시">필요시</option>
              </select>
            </div>
            <input
              id="med-purpose"
              name="medPurpose"
              type="text"
              value={medPurpose}
              onChange={(e) => setMedPurpose(e.target.value)}
              placeholder="복용 목적 (예: 심장 관리, 관절 보호)"
              aria-label="복용 목적"
              className="input-field"
            />
            <button type="submit" className="btn-secondary w-full">
              <Plus className="h-4 w-4" aria-hidden="true" />
              복약 목록에 추가
            </button>
          </form>
        </section>

        {/* Medical Visits & Labs */}
        <section className="surface-panel space-y-4 p-5 lg:col-span-7">
          <div className="flex items-center gap-2">
            <Stethoscope className="h-5 w-5 text-[var(--brand-primary)]" aria-hidden="true" />
            <h2 className="text-base font-bold">동물병원 진료 및 검사 기록 ({petMedical.length})</h2>
          </div>

          <ul className="space-y-2.5">
            {petMedical.map((rec) => (
              <li
                key={rec.id}
                className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-bold">{rec.diagnosis}</div>
                  <span className="text-xs font-medium text-[var(--text-muted)] tabular-nums">
                    {rec.date} · {rec.hospitalName} ({rec.vetName})
                  </span>
                </div>
                {rec.prescriptionSummary && (
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    처방: {rec.prescriptionSummary}
                  </p>
                )}
                {rec.labs && (
                  <div className="mt-2 flex flex-wrap gap-2 text-xs tabular-nums">
                    {rec.labs.bun !== undefined && (
                      <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 font-medium">
                        BUN {rec.labs.bun}
                      </span>
                    )}
                    {rec.labs.crea !== undefined && (
                      <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 font-medium">
                        CREA {rec.labs.crea}
                      </span>
                    )}
                    {rec.labs.sdma !== undefined && (
                      <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 font-medium">
                        SDMA {rec.labs.sdma}
                      </span>
                    )}
                    {rec.labs.bp !== undefined && (
                      <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 font-medium">
                        혈압 {rec.labs.bp}
                      </span>
                    )}
                  </div>
                )}
                {rec.nextVisitDate && (
                  <div className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand-primary)] tabular-nums">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    다음 진료 예정일: {rec.nextVisitDate}
                  </div>
                )}
                {rec.notes && (
                  <p className="mt-1.5 text-xs text-[var(--text-secondary)]">{rec.notes}</p>
                )}
              </li>
            ))}
          </ul>

          <form
            onSubmit={handleAddVisit}
            className="space-y-3 border-t border-[var(--border-subtle)] pt-4"
          >
            <div className="text-xs font-bold text-[var(--text-secondary)]">새 진료 기록 추가</div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input
                id="visit-date"
                name="visitDate"
                type="date"
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
                aria-label="진료 날짜"
                className="input-field tabular-nums"
              />
              <input
                id="visit-hospital"
                name="hospitalName"
                type="text"
                value={hospitalName}
                onChange={(e) => setHospitalName(e.target.value)}
                placeholder="동물병원명"
                aria-label="동물병원명"
                className="input-field"
              />
              <input
                id="visit-vet"
                name="vetName"
                type="text"
                value={vetName}
                onChange={(e) => setVetName(e.target.value)}
                placeholder="담당 수의사"
                aria-label="담당 수의사"
                className="input-field"
              />
            </div>
            <input
              id="visit-diagnosis"
              name="diagnosis"
              type="text"
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              placeholder="진단 또는 주요 진료 내용 (필수)"
              aria-label="진단명"
              className="input-field"
              required
            />
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                id="visit-prescription"
                name="prescriptionSummary"
                type="text"
                value={prescriptionSummary}
                onChange={(e) => setPrescriptionSummary(e.target.value)}
                placeholder="처방 요약"
                aria-label="처방 요약"
                className="input-field"
              />
              <input
                id="visit-next-date"
                name="nextVisitDate"
                type="date"
                value={nextVisitDate}
                onChange={(e) => setNextVisitDate(e.target.value)}
                aria-label="다음 진료 예정일"
                className="input-field tabular-nums"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                id="lab-bun"
                name="bun"
                type="number"
                step="0.1"
                value={bun}
                onChange={(e) => setBun(e.target.value)}
                placeholder="BUN (선택)"
                aria-label="BUN 수치"
                className="input-field tabular-nums"
              />
              <input
                id="lab-crea"
                name="crea"
                type="number"
                step="0.1"
                value={crea}
                onChange={(e) => setCrea(e.target.value)}
                placeholder="CREA (선택)"
                aria-label="CREA 수치"
                className="input-field tabular-nums"
              />
              <input
                id="lab-sdma"
                name="sdma"
                type="number"
                step="0.1"
                value={sdma}
                onChange={(e) => setSdma(e.target.value)}
                placeholder="SDMA (선택)"
                aria-label="SDMA 수치"
                className="input-field tabular-nums"
              />
            </div>
            <input
              id="visit-notes"
              name="visitNotes"
              type="text"
              value={visitNotes}
              onChange={(e) => setVisitNotes(e.target.value)}
              placeholder="수의사 안내 메모"
              aria-label="진료 메모"
              className="input-field"
            />
            <button type="submit" className="btn-secondary w-full">
              <Plus className="h-4 w-4" aria-hidden="true" />
              진료 기록 저장
            </button>
          </form>
        </section>
      </div>

      {/* PRINTABLE / PDF VET SUMMARY REPORT */}
      <section
        aria-labelledby="vet-report-heading"
        className="surface-panel space-y-5 p-6 sm:p-8"
      >
        <div className="flex flex-col gap-3 border-b-2 border-[var(--text-primary)] pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--brand-primary)]">
              <FileText className="h-4 w-4" aria-hidden="true" />
              펫케어 (PetCare) 수의사 제출용 건강 요약 리포트
            </div>
            <h2 id="vet-report-heading" className="mt-1 text-xl font-bold">
              {pet.name} ({pet.breed} / {pet.ageYears}세 / {getLifeStageLabel(pet.ageYears)})
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)] tabular-nums">
              출력 기준일: {today} · 집계 기간: 최근 {reportDays}일 ({cutoffIso} ~ {today}) · 주치 병원:{' '}
              {pet.hospitalName || '미등록'}
            </p>
          </div>
          <div className="no-print flex items-center gap-2">
            {([7, 14, 30] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setReportDays(d)}
                className={`min-h-[36px] rounded-[var(--radius-sm)] border px-2.5 text-xs font-semibold tabular-nums ${
                  reportDays === d
                    ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                }`}
              >
                {d}일
              </button>
            ))}
          </div>
        </div>

        {/* Section 1: Profile & Risk Summary */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="surface-subtle p-4 text-xs leading-relaxed">
            <div className="font-bold text-[var(--text-primary)]">1. 기본 정보 및 병력</div>
            <div className="mt-1.5 space-y-1 text-[var(--text-secondary)]">
              <div>
                성별/중성화: {pet.sex === 'female' ? '여아' : '남아'} /{' '}
                {pet.neutered ? '중성화 완료' : '미중성화'} · 체중: {risk.metrics.latestWeightKg ?? pet.weightKg}kg
              </div>
              <div>관리 질환: {conditionNames.length > 0 ? conditionNames.join(', ') : '없음'}</div>
              <div>과거 병력: {pet.pastHistory || '특이사항 없음'}</div>
              <div>
                현재 복용약:{' '}
                {petMeds.filter((m) => m.active).map((m) => `${m.name}(${m.dosage}/${m.schedule})`).join(', ') ||
                  '없음'}
              </div>
            </div>
          </div>

          <div className="surface-subtle p-4 text-xs leading-relaxed">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-[var(--text-primary)]">2. 관찰 위험도 및 핵심 지표</span>
              <RiskBadge level={risk.level} label={risk.label} size="sm" />
            </div>
            <ul className="mt-2 space-y-1 text-[var(--text-secondary)]">
              {risk.signals.length === 0 ? (
                <li>• 최근 기간 특이 경고 신호 없음</li>
              ) : (
                risk.signals.map((sig) => (
                  <li key={sig.id}>
                    • <strong>{sig.title}</strong>: {sig.detail}
                  </li>
                ))
              )}
            </ul>
          </div>
        </div>

        {/* Section 2: 9-Domain Baseline */}
        <div>
          <h3 className="text-sm font-bold">3. 노령견 9대 기초 상태 평가</h3>
          <div className="mt-2 grid grid-cols-3 gap-2 text-xs sm:grid-cols-9">
            {[
              ['시력', pet.baseline.vision],
              ['청력', pet.baseline.hearing],
              ['치아', pet.baseline.dental],
              ['보행', pet.baseline.mobility],
              ['식욕', pet.baseline.appetite],
              ['음수', pet.baseline.thirst],
              ['배뇨', pet.baseline.urination],
              ['배변', pet.baseline.defecation],
              ['인지', pet.baseline.cognition],
            ].map(([label, val]) => (
              <div
                key={label}
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 text-center"
              >
                <div className="text-[11px] text-[var(--text-muted)]">{label}</div>
                <div className="mt-0.5 font-semibold text-[var(--text-primary)]">
                  {BASELINE_LABELS[val] ?? val}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 3: Abnormal Behavior / Circling Log */}
        <div>
          <h3 className="text-sm font-bold">
            4. 최근 {reportDays}일 선회·이상행동 기록 ({reportBehavior.length}건)
          </h3>
          {reportBehavior.length === 0 ? (
            <p className="mt-1.5 text-xs text-[var(--text-muted)]">기간 내 기록된 이상행동 없음</p>
          ) : (
            <div className="mt-2 overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-strong)] text-[var(--text-muted)]">
                    <th className="py-1.5 pr-2">일시</th>
                    <th className="py-1.5 pr-2">유형/방향</th>
                    <th className="py-1.5 pr-2">횟수·시간</th>
                    <th className="py-1.5 pr-2">동반 증상</th>
                    <th className="py-1.5">메모</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {reportBehavior.map((bh) => (
                    <tr key={bh.id}>
                      <td className="py-1.5 pr-2 tabular-nums">
                        {bh.date} {bh.time}
                      </td>
                      <td className="py-1.5 pr-2 font-medium">
                        {bh.type === 'circling'
                          ? `선회(${bh.circlingDirection === 'clockwise' ? '시계' : bh.circlingDirection === 'counterclockwise' ? '반시계' : '불규칙'})`
                          : bh.type}
                      </td>
                      <td className="py-1.5 pr-2 tabular-nums">
                        {bh.frequency}회 / {bh.durationMinutes}분
                      </td>
                      <td className="py-1.5 pr-2">
                        {[
                          bh.fellDown && '넘어짐',
                          bh.headTilt && '머리기울임',
                          bh.nystagmus && '안진',
                          !bh.respondsToOwner && '반응저하',
                          bh.videoRecorded && '영상보유',
                        ]
                          .filter(Boolean)
                          .join(', ') || '특이없음'}
                      </td>
                      <td className="py-1.5 text-[var(--text-secondary)]">{bh.contextNotes || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Section 4: Daily Logs & SRR Summary */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <h3 className="text-sm font-bold">
              5. 최근 일일 건강 추이 (최근 {Math.min(reportDaily.length, 7)}일 요약 / 총{' '}
              {reportDaily.length}일 기록)
            </h3>
            <ul className="mt-2 space-y-1 text-xs text-[var(--text-secondary)] tabular-nums">
              {reportDaily.slice(0, 7).map((d) => (
                <li key={d.id}>
                  • {d.date}: 식욕({d.appetite === 'normal' ? '정상' : '감소'}) / 음수(
                  {d.waterIntake === 'normal' ? '정상' : d.waterIntake === 'increased' ? '증가' : '감소'}
                  {d.waterMl ? ` ${d.waterMl}ml` : ''}) / 배뇨실수 {d.urinationAccidents}회 / 체중{' '}
                  {d.weightKg ?? '-'}kg
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-bold">6. 안정시 호흡수(SRR) & 인지(DISHAA)</h3>
            <ul className="mt-2 space-y-1 text-xs text-[var(--text-secondary)] tabular-nums">
              {reportSrr.slice(0, 5).map((s) => (
                <li key={s.id}>
                  • SRR {s.date} {s.time}: <strong>{s.bpm}회/분</strong> ({s.state === 'deep_sleep' ? '깊은 수면' : '휴식'})
                </li>
              ))}
              {latestCog && (
                <li>
                  • 최근 치매(DISHAA) 평가 ({latestCog.date}): <strong>{latestCog.totalScore}/27점</strong>
                </li>
              )}
            </ul>
          </div>
        </div>

        {/* Guardian Note for Veterinarian */}
        <div>
          <label htmlFor="vet-guardian-memo" className="block text-sm font-bold">
            7. 보호자 진료 질문 메모 (리포트에 함께 인쇄됨)
          </label>
          <textarea
            id="vet-guardian-memo"
            rows={2}
            value={guardianNoteForVet}
            onChange={(e) => setGuardianNoteForVet(e.target.value)}
            placeholder="진료실에서 수의사에게 꼭 물어보고 싶은 질문이나 최근 걱정되는 변화를 적어두세요."
            className="input-field mt-1.5"
          />
        </div>

        <p className="border-t border-[var(--border-subtle)] pt-3 text-[11px] text-[var(--text-muted)]">
          ※ 본 리포트는 보호자의 가정 내 관찰 기록을 진료 참고용으로 요약한 문서이며, 의학적 진단은 담당 수의사의 진찰과 검사를 따릅니다.
        </p>
      </section>
    </div>
  );
}
