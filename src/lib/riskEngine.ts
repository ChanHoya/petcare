import type {
  AbnormalBehaviorRecord,
  CognitiveAssessment,
  DailyHealthRecord,
  EmergencyFlag,
  PetProfile,
  RespiratoryRecord,
  RiskAssessmentResult,
  RiskLevel,
  RiskSignal,
} from '../types/petcare';

const EMERGENCY_LABELS: Record<EmergencyFlag, string> = {
  seizure: '발작 또는 의식 저하',
  collapse: '실신 또는 갑작스러운 쓰러짐',
  dyspnea: '호흡곤란 또는 청색증',
  repeated_vomiting: '반복 구토 및 심한 무기력',
  sudden_paralysis: '갑작스러운 기립 불능 또는 마비',
  severe_pain: '극심한 통증 호소',
};

function sortByDateDesc<T extends { date: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => b.date.localeCompare(a.date));
}

function addUnique(list: string[], value: string) {
  if (!list.includes(value)) list.push(value);
}

export function evaluatePetRisk(
  pet: PetProfile,
  dailyRecords: DailyHealthRecord[],
  behaviorRecords: AbnormalBehaviorRecord[],
  cognitiveRecords: CognitiveAssessment[],
  respiratoryRecords: RespiratoryRecord[],
): RiskAssessmentResult {
  const petDaily = sortByDateDesc(dailyRecords.filter((r) => r.petId === pet.id));
  const petBehavior = sortByDateDesc(behaviorRecords.filter((r) => r.petId === pet.id));
  const petCog = sortByDateDesc(cognitiveRecords.filter((r) => r.petId === pet.id));
  const petSrr = sortByDateDesc(respiratoryRecords.filter((r) => r.petId === pet.id));

  const recent5Daily = petDaily.slice(0, 5);
  const recent3Daily = petDaily.slice(0, 3);
  const latestDaily = petDaily[0];
  const latestSrr = petSrr[0] ?? null;
  const latestCog = petCog[0] ?? null;

  const signals: RiskSignal[] = [];
  const recommendedActions: string[] = [];
  const suggestedDiseaseIds: string[] = [...pet.chronicConditions];
  const suggestedChallengeIds: string[] = [];
  let redFlagTriggered = false;

  // 1. Immediate Emergency Red Flags (never wait for score aggregation)
  if (latestDaily && latestDaily.emergencyFlags.length > 0) {
    redFlagTriggered = true;
    for (const flag of latestDaily.emergencyFlags) {
      signals.push({
        id: `redflag-${flag}`,
        level: 3,
        category: '즉시 응급',
        title: EMERGENCY_LABELS[flag],
        detail: `${latestDaily.date} 기록에 즉시 진료가 필요한 응급 징후가 체크되었습니다.`,
      });
    }
    addUnique(
      recommendedActions,
      '즉시 다니는 동물병원 또는 가까운 24시 응급동물병원에 전화하여 증상을 알리고 내원하세요.',
    );
  }

  if (latestDaily?.coughBreath === 'labored') {
    redFlagTriggered = true;
    signals.push({
      id: 'redflag-labored-breath',
      level: 3,
      category: '호흡 응급',
      title: '호흡 불편/호흡곤란 관찰',
      detail: '안정 시 호흡 불편이나 호흡곤란은 심부전·폐수종 등 응급 감별이 필요합니다.',
    });
    addUnique(suggestedDiseaseIds, 'mmvd-heart');
  }

  if (latestDaily?.urineColor === 'bloody' || latestDaily?.urination === 'straining') {
    signals.push({
      id: 'warn-urinary-acute',
      level: latestDaily.urination === 'straining' ? 3 : 2,
      category: '비뇨기',
      title: latestDaily.urination === 'straining' ? '배뇨 시 힘줌·배뇨 곤란' : '혈뇨 의심',
      detail:
        latestDaily.urination === 'straining'
          ? '소변이 나오지 않거나 배뇨 시 힘들어하면 요도 폐색·방광결석 여부를 신속히 확인해야 합니다.'
          : '소변 색 변화(혈뇨)는 방광염·결석 감별을 위해 소변검사가 권장됩니다.',
    });
    if (latestDaily.urination === 'straining') redFlagTriggered = true;
    addUnique(suggestedDiseaseIds, 'urinary-stone-uti');
    addUnique(suggestedChallengeIds, 'toilet-accidents');
  }

  // 2. Resting Respiratory Rate (SRR)
  if (latestSrr) {
    if (latestSrr.bpm >= 40) {
      redFlagTriggered = true;
      signals.push({
        id: 'srr-urgent',
        level: 3,
        category: '호흡수(SRR)',
        title: `안정시 호흡수 ${latestSrr.bpm}회/분 (응급 주의)`,
        detail: '수면·안정 중 40회/분 이상은 심폐 이상 가능성이 높아 즉시 동물병원 연락을 권장합니다.',
      });
      addUnique(suggestedDiseaseIds, 'mmvd-heart');
    } else if (latestSrr.bpm >= 30) {
      signals.push({
        id: 'srr-warn',
        level: 2,
        category: '호흡수(SRR)',
        title: `안정시 호흡수 ${latestSrr.bpm}회/분 (주의 범위)`,
        detail: '정상 기준(30회/분 미만)을 초과했습니다. 1~2시간 뒤 깊은 수면 상태에서 재측정하고 지속 시 진료를 권장합니다.',
      });
      addUnique(suggestedDiseaseIds, 'mmvd-heart');
      addUnique(recommendedActions, '깊은 수면 중 안정시 호흡수(SRR)를 재측정하고 30회/분 이상 지속되면 병원에 연락하세요.');
    }
  }

  // 3. Circling & Neurologic/Vestibular Abnormal Behavior Analysis
  const recentBehaviors = petBehavior.slice(0, 4);
  const recentCircling = recentBehaviors.filter((b) => b.type === 'circling');
  const recentCirclingCount = recentCircling.reduce((acc, b) => acc + b.frequency, 0);
  const olderCircling = petBehavior.slice(4, 8).filter((b) => b.type === 'circling');
  const prevCirclingCount = olderCircling.reduce((acc, b) => acc + b.frequency, 0);

  const hasNystagmus = recentBehaviors.some((b) => b.nystagmus);
  const hasSeizureBehavior = recentBehaviors.some((b) => b.type === 'seizure');
  const hasHeadTilt = recentBehaviors.some((b) => b.headTilt);
  const hasFall = recentBehaviors.some((b) => b.fellDown);
  const oneDirectionCircling =
    recentCircling.length >= 2 &&
    recentCircling.every(
      (b) =>
        b.circlingDirection === recentCircling[0].circlingDirection &&
        (b.circlingDirection === 'clockwise' || b.circlingDirection === 'counterclockwise'),
    );

  if (hasSeizureBehavior) {
    redFlagTriggered = true;
    signals.push({
      id: 'behavior-seizure',
      level: 3,
      category: '신경계 응급',
      title: '발작 이상행동 기록됨',
      detail: '발작 지속시간과 영상을 확보하여 즉시 수의사 진료를 받으세요.',
    });
    addUnique(suggestedDiseaseIds, 'cds-neuro-vestibular');
  }

  if (hasNystagmus && (hasHeadTilt || hasFall)) {
    redFlagTriggered = true;
    signals.push({
      id: 'behavior-vestibular-urgent',
      level: 3,
      category: '전정·신경계',
      title: '눈동자 떨림(안진)과 균형장애/머리 기울임 동반',
      detail: '단순 치매가 아닌 급성 전정계 또는 중추신경계 질환 가능성이 있어 신속한 진료가 필요합니다.',
    });
    addUnique(suggestedDiseaseIds, 'cds-neuro-vestibular');
  } else if (recentCirclingCount >= 5 || oneDirectionCircling || hasHeadTilt) {
    const dirLabel =
      recentCircling[0]?.circlingDirection === 'clockwise'
        ? '시계방향'
        : recentCircling[0]?.circlingDirection === 'counterclockwise'
          ? '반시계방향'
          : '반복';
    signals.push({
      id: 'behavior-circling-trend',
      level: 2,
      category: '선회·신경계',
      title: `${oneDirectionCircling ? `한 방향(${dirLabel}) ` : ''}선회 행동 증가 (${recentCirclingCount}회)`,
      detail: `최근 기록에서 선회 행동${hasHeadTilt ? ' 및 머리 기울임' : ''}${hasFall ? '·넘어짐' : ''}이 관찰되었습니다. 인지기능장애(치매)뿐 아니라 전정계·신경계 질환 감별을 위해 촬영 영상과 함께 병원 진료를 권장합니다.`,
    });
    addUnique(suggestedDiseaseIds, 'cds-neuro-vestibular');
    addUnique(suggestedChallengeIds, 'night-wandering');
    addUnique(
      recommendedActions,
      '선회·균형장애 발생 시 15~30초 동영상을 촬영해 수의사에게 보여주고 신경계/전정계 평가를 상담하세요.',
    );
  }

  // 4. Multi-day Daily Record Trend Detection (PU/PD, Appetite, Night Wandering, Mobility)
  const increasedWaterDays = recent5Daily.filter((r) => r.waterIntake === 'increased').length;
  const recentAccidentCount = recent5Daily.reduce((acc, r) => acc + r.urinationAccidents, 0);
  const reducedAppetiteDays = recent5Daily.filter(
    (r) => r.appetite === 'reduced' || r.appetite === 'minimal',
  ).length;
  const nightWanderingDays = recent5Daily.filter((r) => r.sleep === 'night_wandering').length;
  const mobilityIssueDays = recent3Daily.filter(
    (r) => r.mobility === 'stiff' || r.mobility === 'assistance',
  ).length;
  const coughDays = recent5Daily.filter(
    (r) => r.coughBreath === 'frequent_cough' || r.coughBreath === 'mild_cough',
  ).length;

  if (increasedWaterDays >= 3 && recentAccidentCount >= 2) {
    signals.push({
      id: 'trend-pupd',
      level: 2,
      category: '음수·배뇨 변화',
      title: `최근 5일 음수 증가(${increasedWaterDays}일) 및 배뇨 실수(${recentAccidentCount}회)`,
      detail:
        '음수량 증가와 배뇨 실수 증가는 신장질환(CKD), 내분비질환(쿠싱·당뇨), 비뇨기 감염 등 다양한 원인을 확인할 필요가 있습니다.',
    });
    addUnique(suggestedDiseaseIds, 'ckd-kidney');
    addUnique(suggestedDiseaseIds, 'cushing-diabetes');
    addUnique(suggestedDiseaseIds, 'urinary-stone-uti');
    addUnique(suggestedChallengeIds, 'toilet-accidents');
    addUnique(recommendedActions, '하루 실제 음수량(ml)과 배뇨 횟수를 3일간 측정해 소변·혈액검사를 상담하세요.');
  } else if (recentAccidentCount >= 3) {
    signals.push({
      id: 'trend-urination-accidents',
      level: 2,
      category: '배뇨 패턴',
      title: `최근 5일 배뇨 실수 ${recentAccidentCount}회 발생`,
      detail: '배뇨 실수가 반복되고 있습니다. 비뇨기계 감염·요실금 또는 인지 변화 점검이 권장됩니다.',
    });
    addUnique(suggestedDiseaseIds, 'urinary-stone-uti');
    addUnique(suggestedChallengeIds, 'toilet-accidents');
  }

  if (reducedAppetiteDays >= 3 || recent3Daily.some((r) => r.appetite === 'minimal')) {
    signals.push({
      id: 'trend-appetite',
      level: 2,
      category: '식욕 저하',
      title: `최근 식욕 감소 지속 (${reducedAppetiteDays}일)`,
      detail: '노령견의 지속적 식욕 감소는 구강 통증, 신장·소화기·심장 질환의 초기 신호일 수 있습니다.',
    });
    addUnique(suggestedDiseaseIds, 'periodontal-dental');
    addUnique(suggestedDiseaseIds, 'pancreatitis-gi');
    addUnique(suggestedChallengeIds, 'appetite-meds');
    addUnique(recommendedActions, '사료를 따뜻하게 불려 급여해 반응을 살피고, 24시간 이상 절식 시 바로 내원하세요.');
  }

  if (nightWanderingDays >= 3) {
    signals.push({
      id: 'trend-night-wandering',
      level: 2,
      category: '수면·인지',
      title: `야간 배회 ${nightWanderingDays}일 연속 관찰`,
      detail: '낮·밤 수면 리듬 저하와 야간 불안이 지속되고 있습니다. 수면 환경 조정과 인지기능 평가를 권장합니다.',
    });
    addUnique(suggestedDiseaseIds, 'cds-neuro-vestibular');
    addUnique(suggestedChallengeIds, 'night-wandering');
  }

  if (mobilityIssueDays >= 2) {
    addUnique(suggestedDiseaseIds, 'joint-patella-oa');
    addUnique(suggestedChallengeIds, 'slippery-floor-joint');
  }

  if (coughDays >= 2 || recent5Daily.some((r) => r.coughBreath === 'frequent_cough')) {
    signals.push({
      id: 'trend-cough',
      level: 2,
      category: '호흡·기침',
      title: '기침 빈도 관찰',
      detail: '반복되는 기침은 심장(MMVD)·기관지·호흡기 질환 점검이 필요합니다. 안정시 호흡수(SRR)를 함께 기록해 주세요.',
    });
    addUnique(suggestedDiseaseIds, 'mmvd-heart');
  }

  // 5. Cognitive DISHAA score progression
  if (latestCog && latestCog.totalScore >= 14) {
    const prevCog = petCog[1];
    const delta = prevCog ? latestCog.totalScore - prevCog.totalScore : null;
    signals.push({
      id: 'cog-elevated',
      level: 2,
      category: '인지기능(DISHAA)',
      title: `인지 관찰 점수 ${latestCog.totalScore}/27점${delta && delta > 0 ? ` (이전 대비 +${delta}점)` : ''}`,
      detail: '중등도 이상의 인지·행동 변화가 기록되었습니다. 치매 외에도 통증·시력·신경계 원인을 수의사와 함께 감별하세요.',
    });
    addUnique(suggestedDiseaseIds, 'cds-neuro-vestibular');
    addUnique(suggestedChallengeIds, 'night-wandering');
    addUnique(suggestedChallengeIds, 'caregiver-burnout-qol');
  }

  // Life-stage default content personalization
  if (pet.baseline.vision !== 'normal' || pet.baseline.hearing !== 'normal') {
    addUnique(suggestedDiseaseIds, 'cataract-eye-ear');
    addUnique(suggestedChallengeIds, 'vision-hearing-loss');
  }
  if (pet.ageYears >= 10) {
    addUnique(suggestedChallengeIds, 'senior-enrichment');
    addUnique(suggestedChallengeIds, 'caregiver-burnout-qol');
  } else {
    addUnique(suggestedChallengeIds, 'slippery-floor-joint');
    addUnique(suggestedChallengeIds, 'senior-enrichment');
  }

  // Determine overall 3-stage risk level
  let level: RiskLevel = 1;
  if (redFlagTriggered || signals.some((s) => s.level === 3)) {
    level = 3;
  } else if (signals.some((s) => s.level === 2)) {
    level = 2;
  }

  let label = '1단계 · 일반 관찰';
  let headline = `${pet.name}의 최근 건강 기록은 안정적인 범위입니다.`;
  let summary = '일상적인 식사·음수·배변·호흡 기록을 이어가며 작은 변화를 꾸준히 관찰해 주세요.';

  if (level === 3) {
    label = '3단계 · 신속한 진료 필요';
    headline = `${pet.name}에게 신속한 동물병원 진료가 필요한 신호가 감지되었습니다.`;
    summary =
      '응급 레드플래그 또는 급성 위험 지표가 확인되었습니다. 점수 합산을 기다리지 말고 즉시 주치 병원이나 24시 응급동물병원에 연락해 주세요.';
  } else if (level === 2) {
    label = '2단계 · 주의 필요';
    headline = `${pet.name}에게 평소와 다른 건강 변화 ${signals.length}건이 관찰되었습니다.`;
    summary =
      '단일 증상으로 병명을 단정할 수는 없으나, 누적된 변화 패턴을 수의사에게 공유해 조기 상담·검진을 받는 것을 권장합니다.';
    addUnique(recommendedActions, '병원 방문 전 "병원·리포트" 탭에서 수의사 제출용 건강 리포트를 인쇄/PDF로 준비하세요.');
  } else {
    addUnique(recommendedActions, '하루 1~2분 일일 건강 체크와 주 2~3회 수면 중 안정시 호흡수(SRR) 기록을 유지하세요.');
    addUnique(recommendedActions, `${pet.name}의 연령과 관리 질환에 맞춘 케어 백과·주거환경 체크리스트를 확인해 보세요.`);
  }

  const latestWeightKg =
    petDaily.find((r) => typeof r.weightKg === 'number')?.weightKg ?? pet.weightKg ?? null;

  return {
    level,
    label,
    headline,
    summary,
    redFlagTriggered,
    signals,
    recommendedActions,
    suggestedDiseaseIds: suggestedDiseaseIds.slice(0, 5),
    suggestedChallengeIds: suggestedChallengeIds.slice(0, 4),
    metrics: {
      recentDaysCount: recent5Daily.length,
      recentCirclingCount,
      prevCirclingCount,
      recentAccidentCount,
      latestSrrBpm: latestSrr ? latestSrr.bpm : null,
      latestDishaaScore: latestCog ? latestCog.totalScore : null,
      latestWeightKg,
    },
  };
}
