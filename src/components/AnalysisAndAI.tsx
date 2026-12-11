import { useEffect, useRef, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BookOpen, MessageSquareHeart, Send, ShieldAlert, Stethoscope } from 'lucide-react';
import { DISEASE_GUIDES } from '../data/diseases';
import { LIFE_CHALLENGE_GUIDES } from '../data/lifeChallenges';
import { QUICK_CONSULT_PROMPTS } from '../lib/aiAdvisor';
import type {
  AbnormalBehaviorRecord,
  AppTab,
  ChatMessage,
  CognitiveAssessment,
  DailyHealthRecord,
  PetProfile,
  RespiratoryRecord,
  RiskAssessmentResult,
} from '../types/petcare';
import { RiskBadge } from './RiskBadge';

interface AnalysisAndAIProps {
  pet: PetProfile;
  risk: RiskAssessmentResult;
  dailyRecords: DailyHealthRecord[];
  behaviorRecords: AbnormalBehaviorRecord[];
  cognitiveRecords: CognitiveAssessment[];
  respiratoryRecords: RespiratoryRecord[];
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
  onNavigate: (
    tab: AppTab,
    options?: { careSubTab?: string; diseaseId?: string; challengeId?: string },
  ) => void;
}

function renderFormattedLine(line: string, idx: number) {
  const trimmed = line.trim();
  if (trimmed === '---') {
    return <hr key={idx} className="my-2.5 border-[var(--border-subtle)]" />;
  }
  if (trimmed === '') {
    return <div key={idx} className="h-2" />;
  }
  if (trimmed.startsWith('*') && trimmed.endsWith('*') && !trimmed.startsWith('**')) {
    return (
      <p key={idx} className="text-xs italic text-[var(--text-muted)]">
        {trimmed.slice(1, -1)}
      </p>
    );
  }
  const segments = line.split(/(\*\*[^*]+\*\*)/g);
  return (
    <p key={idx} className="leading-relaxed">
      {segments.map((seg, i) =>
        seg.startsWith('**') && seg.endsWith('**') ? (
          <strong key={i} className="font-bold">
            {seg.slice(2, -2)}
          </strong>
        ) : (
          <span key={i}>{seg}</span>
        ),
      )}
    </p>
  );
}

export function AnalysisAndAI({
  pet,
  risk,
  dailyRecords,
  behaviorRecords,
  cognitiveRecords,
  respiratoryRecords,
  messages,
  onSendMessage,
  onNavigate,
}: AnalysisAndAIProps) {
  const [daysWindow, setDaysWindow] = useState<7 | 14 | 30>(14);
  const [input, setInput] = useState('');
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const prevMsgCountRef = useRef(messages.length);

  useEffect(() => {
    if (messages.length > prevMsgCountRef.current && chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
    prevMsgCountRef.current = messages.length;
  }, [messages.length]);

  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - daysWindow);
  const cutoffIso = cutoff.toISOString().slice(0, 10);

  const petDaily = dailyRecords
    .filter((r) => r.petId === pet.id && r.date >= cutoffIso)
    .sort((a, b) => a.date.localeCompare(b.date));

  const petBehavior = behaviorRecords
    .filter((r) => r.petId === pet.id && r.date >= cutoffIso)
    .sort((a, b) => a.date.localeCompare(b.date));

  const petSrr = respiratoryRecords
    .filter((r) => r.petId === pet.id && r.date >= cutoffIso)
    .sort((a, b) => a.date.localeCompare(b.date));

  const petCog = cognitiveRecords
    .filter((r) => r.petId === pet.id)
    .sort((a, b) => a.date.localeCompare(b.date));

  // Build daily combined chart series
  const circlingByDate = new Map<string, number>();
  for (const bh of petBehavior) {
    if (bh.type === 'circling') {
      circlingByDate.set(bh.date, (circlingByDate.get(bh.date) ?? 0) + bh.frequency);
    }
  }

  const dailySeries = petDaily.map((d) => ({
    date: d.date.slice(5),
    weightKg: d.weightKg ?? pet.weightKg,
    waterMl: d.waterMl ?? (d.waterIntake === 'increased' ? 260 : d.waterIntake === 'decreased' ? 120 : 190),
    accidents: d.urinationAccidents,
    circling: circlingByDate.get(d.date) ?? 0,
  }));

  const srrSeries = petSrr.map((s) => ({
    date: s.date.slice(5),
    bpm: s.bpm,
  }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    onSendMessage(input.trim());
    setInput('');
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">{pet.name} 건강 변화 분석 & AI 건강상담</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            누적된 일일 건강 데이터와 이상행동 추세를 시각화하고, 기록을 바탕으로 맞춤 상담을 제공합니다.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <RiskBadge level={risk.level} label={risk.label} size="sm" />
          <div className="flex rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1">
            {([7, 14, 30] as const).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setDaysWindow(days)}
                className={`min-h-[36px] rounded-[var(--radius-sm)] px-3 text-xs font-semibold tabular-nums ${
                  daysWindow === days
                    ? 'bg-[var(--bg-surface)] text-[var(--brand-primary)] shadow-[var(--shadow-xs)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                최근 {days}일
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Trend Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Chart 1: Circling & Urination Accidents */}
        <section className="surface-panel p-5">
          <h2 className="text-base font-bold">선회 횟수 & 배뇨 실수 변화</h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            일별 선회 발생 횟수와 배뇨 실수 횟수의 동반 증가 여부를 확인합니다.
          </p>
          {dailySeries.length === 0 ? (
            <div className="mt-6 rounded-[var(--radius-md)] bg-[var(--bg-subtle)] p-8 text-center text-sm text-[var(--text-muted)]">
              선택한 기간({daysWindow}일) 내 기록이 없습니다.
            </div>
          ) : (
            <div className="mt-4 h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailySeries} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="circling" name="선회 횟수" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="accidents" name="배뇨 실수" fill="var(--chart-3)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Chart 2: Water Intake & Weight */}
        <section className="surface-panel p-5">
          <h2 className="text-base font-bold">음수량(ml) & 체중(kg) 추이</h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            다음·다뇨(신장·쿠싱·당뇨) 및 노령견 체중 감소 여부를 함께 관찰합니다.
          </p>
          {dailySeries.length === 0 ? (
            <div className="mt-6 rounded-[var(--radius-md)] bg-[var(--bg-subtle)] p-8 text-center text-sm text-[var(--text-muted)]">
              선택한 기간({daysWindow}일) 내 기록이 없습니다.
            </div>
          ) : (
            <div className="mt-4 h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dailySeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
                  <YAxis yAxisId="left" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    width={42}
                    domain={[
                      (dataMin: number) => Math.max(0, Math.floor((dataMin - 0.3) * 10) / 10),
                      (dataMax: number) => Math.ceil((dataMax + 0.3) * 10) / 10,
                    ]}
                    tickFormatter={(v: number) => Number(v).toFixed(1)}
                    tick={{ fontSize: 12, fill: 'var(--text-muted)' }}
                  />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="waterMl"
                    name="음수량(ml)"
                    stroke="var(--chart-1)"
                    strokeWidth={2.5}
                    dot={{ r: 3.5 }}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="weightKg"
                    name="체중(kg)"
                    stroke="var(--chart-4)"
                    strokeWidth={2.5}
                    dot={{ r: 3.5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Chart 3: Resting Respiratory Rate (SRR) */}
        <section className="surface-panel p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold">안정시 호흡수(SRR) & 치매(DISHAA) 요약</h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                점선(30회/분)은 심장·호흡기 주의 기준선입니다.
              </p>
            </div>
            {petCog.length > 0 && (
              <div className="rounded-[var(--radius-md)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold tabular-nums">
                치매(DISHAA) 최근 추이:{' '}
                {petCog.map((c) => `${c.date.slice(5)}(${c.totalScore}점)`).join(' → ')}
              </div>
            )}
          </div>

          {srrSeries.length === 0 ? (
            <div className="mt-4 rounded-[var(--radius-md)] bg-[var(--bg-subtle)] p-6 text-center text-sm text-[var(--text-muted)]">
              안정시 호흡수(SRR) 측정 기록이 없습니다. [건강·증상 기록 → 호흡수(SRR)]에서 측정해 보세요.
            </div>
          ) : (
            <div className="mt-4 h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={srrSeries} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
                  <YAxis domain={[10, 45]} tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
                  <Tooltip />
                  <ReferenceLine
                    y={30}
                    stroke="var(--status-danger-text)"
                    strokeDasharray="4 4"
                    label={{ value: '주의 30회/분', position: 'insideTopRight', fontSize: 11, fill: 'var(--status-danger-text)' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="bpm"
                    name="안정시 호흡수(BPM)"
                    stroke="var(--chart-1)"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {/* AI Health Advisor Section */}
      <section className="surface-panel p-5 sm:p-6" aria-labelledby="ai-advisor-heading">
        <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <MessageSquareHeart className="h-5 w-5 text-[var(--brand-primary)]" aria-hidden="true" />
            <div>
              <h2 id="ai-advisor-heading" className="text-lg font-bold">
                {pet.name} 맞춤 AI 건강상담 도우미
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                등록된 나이·질환·최근 기록을 자동 반영해 케어 방향과 병원 질문 목록을 정리해 드립니다.
              </p>
            </div>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--status-info-border)] bg-[var(--status-info-bg)] px-3 py-1.5 text-xs font-medium text-[var(--status-info-text)]">
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            수의사 진단·처방 대체 불가 (응급 시 즉시 내원)
          </div>
        </div>

        {/* Quick Consult Prompts */}
        <div className="mt-4 flex flex-wrap gap-2">
          {QUICK_CONSULT_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => onSendMessage(prompt)}
              className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-left text-xs font-medium text-[var(--text-primary)] hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary-soft)]"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Conversation Thread */}
        <div
          ref={chatScrollRef}
          className="mt-4 max-h-[460px] space-y-4 overflow-y-auto rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4"
        >
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[90%] rounded-[var(--radius-lg)] px-4 py-3 text-sm leading-relaxed sm:max-w-[80%] ${
                  msg.role === 'user'
                    ? 'bg-[var(--brand-primary)] text-[var(--text-inverse)]'
                    : msg.urgency === 3
                      ? 'border-2 border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger-text)]'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                }`}
              >
                <div className="space-y-1">
                  {msg.content.split('\n').map((line, i) => renderFormattedLine(line, i))}
                </div>

                {/* Suggested Vet Questions */}
                {msg.vetQuestions && msg.vetQuestions.length > 0 && (
                  <div className="mt-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-primary)]">
                    <div className="flex items-center gap-1.5 font-bold text-[var(--brand-primary)]">
                      <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" />
                      병원 진료 시 수의사에게 물어볼 질문
                    </div>
                    <ol className="mt-1.5 list-decimal space-y-1 pl-4">
                      {msg.vetQuestions.map((vq) => (
                        <li key={vq}>{vq}</li>
                      ))}
                    </ol>
                  </div>
                )}

                {/* Related Guides Links */}
                {((msg.relatedDiseaseIds && msg.relatedDiseaseIds.length > 0) ||
                  (msg.relatedChallengeIds && msg.relatedChallengeIds.length > 0)) && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {msg.relatedDiseaseIds?.map((did) => {
                      const d = DISEASE_GUIDES.find((item) => item.id === did);
                      if (!d) return null;
                      return (
                        <button
                          key={did}
                          type="button"
                          onClick={() =>
                            onNavigate('care', { careSubTab: 'diseases', diseaseId: did })
                          }
                          className="inline-flex items-center gap-1 rounded-full border border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--brand-primary)] hover:underline"
                        >
                          <BookOpen className="h-3 w-3" aria-hidden="true" />
                          {d.name.split('(')[0]} 가이드
                        </button>
                      );
                    })}
                    {msg.relatedChallengeIds?.map((cid) => {
                      const c = LIFE_CHALLENGE_GUIDES.find((item) => item.id === cid);
                      if (!c) return null;
                      return (
                        <button
                          key={cid}
                          type="button"
                          onClick={() =>
                            onNavigate('care', { careSubTab: 'challenges', challengeId: cid })
                          }
                          className="inline-flex items-center gap-1 rounded-full border border-[var(--brand-accent-border)] bg-[var(--brand-accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--brand-accent)] hover:underline"
                        >
                          생활고충: {c.categoryLabel}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
          <label htmlFor="ai-chat-input" className="sr-only">
            반려견 건강 질문 입력
          </label>
          <input
            id="ai-chat-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`${pet.name}의 증상, 생활고충, 병원 준비에 대해 물어보세요...`}
            className="input-field flex-1"
          />
          <button type="submit" className="btn-primary shrink-0" disabled={!input.trim()}>
            <Send className="h-4 w-4" aria-hidden="true" />
            질문하기
          </button>
        </form>
      </section>
    </div>
  );
}
