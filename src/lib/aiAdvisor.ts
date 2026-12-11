import { DISEASE_GUIDES } from '../data/diseases';
import { LIFE_CHALLENGE_GUIDES } from '../data/lifeChallenges';
import type {
  AbnormalBehaviorRecord,
  ChatMessage,
  CognitiveAssessment,
  DailyHealthRecord,
  Medication,
  PetProfile,
  RespiratoryRecord,
  RiskAssessmentResult,
  RiskLevel,
} from '../types/petcare';
import { getLifeStageLabel } from '../types/petcare';

export interface AdvisorContext {
  pet: PetProfile;
  risk: RiskAssessmentResult;
  dailyRecords: DailyHealthRecord[];
  behaviorRecords: AbnormalBehaviorRecord[];
  cognitiveRecords: CognitiveAssessment[];
  respiratoryRecords: RespiratoryRecord[];
  medications: Medication[];
}

export const QUICK_CONSULT_PROMPTS = [
  '우리 아이가 한쪽으로 계속 도는(선회) 이유는 무엇인가요?',
  '밤에 계속 깨서 돌아다니는데 어떻게 도와주면 좋을까요?',
  '물을 갑자기 많이 마시고 소변 실수가 늘었어요.',
  '안정시 호흡수(SRR)와 심장 기침은 어떻게 관리하나요?',
  '사료를 잘 안 먹고 약 먹이기가 너무 힘들어요.',
  '지금 기록을 바탕으로 동물병원 진료 시 물어볼 질문을 정리해 줘.',
];

export function generateAdvisorReply(question: string, ctx: AdvisorContext): ChatMessage {
  const q = question.trim();
  const { pet, risk } = ctx;
  const activeMeds = ctx.medications.filter((m) => m.petId === pet.id && m.active);
  const conditionNames = pet.chronicConditions
    .map((id) => DISEASE_GUIDES.find((d) => d.id === id)?.name)
    .filter(Boolean);

  const relatedDiseaseIds: string[] = [];
  const relatedChallengeIds: string[] = [];
  const vetQuestions: string[] = [];
  let urgency: RiskLevel = risk.level;

  const isEmergencyQuery =
    /발작|경련|의식|숨.*못|호흡\s*곤란|청색증|혀.*파|마비|일어나지\s*못|쓰러|실신|혈변|포도|초콜릿|자일리톨|안진|눈동자\s*떨/.test(
      q,
    );

  if (isEmergencyQuery) {
    urgency = 3;
    relatedDiseaseIds.push('cds-neuro-vestibular', 'mmvd-heart');
    vetQuestions.push(
      '현재 증상이 즉시 응급 처치가 필요한 상태인지, 이동 중 주의할 자세나 조치는 무엇인가요?',
      '발생 시각·지속시간·촬영 영상 기준으로 우선 필요한 응급 검사는 무엇인가요?',
      '기존 복용 약물과 응급 처치 간 주의해야 할 상호작용이 있나요?',
    );
    return {
      id: `msg-${Date.now()}`,
      role: 'assistant',
      timestamp: new Date().toISOString(),
      urgency: 3,
      relatedDiseaseIds,
      relatedChallengeIds: ['caregiver-burnout-qol'],
      vetQuestions,
      content: `[즉시 진료 우선 안내] 질문하신 내용에 응급 확인이 필요한 증상이 포함되어 있습니다.\n\n${pet.name}(${pet.ageYears}세 ${pet.breed})의 나이와 상태를 고려할 때, 가정 내 경과 관찰이나 AI 상담보다 즉시 주치 동물병원(${pet.hospitalName || '가까운 24시 응급동물병원'})에 전화하여 증상을 알리고 내원하시는 것이 가장 안전합니다.\n\n• 이동 전 확인: 증상 시작 시각 기록, 가능하면 15초 내 짧은 영상 촬영, 현재 복용약(${activeMeds.map((m) => m.name).join(', ') || '등록 약물 없음'}) 목록 지참\n• 주의: 의식이 흐리거나 호흡이 힘들 때 억지로 물·약을 먹이지 마세요.\n\n※ 본 안내는 수의학적 진단이나 응급 처치를 대체하지 않습니다.`,
    };
  }

  const sections: string[] = [];
  sections.push(
    `**${pet.name}**(${pet.ageYears}세 ${pet.breed}, ${getLifeStageLabel(pet.ageYears)})의 등록 정보와 최근 건강 기록을 함께 참고해 정리해 드립니다.`,
  );

  if (/선회|뱅뱅|한쪽.*돌|돌아다|치매|인지|배회|야간|밤/.test(q)) {
    relatedDiseaseIds.push('cds-neuro-vestibular', 'cataract-eye-ear');
    relatedChallengeIds.push('night-wandering', 'vision-hearing-loss');
    sections.push(
      `\n**1. 관찰 기록 요약**\n• 최근 선회 기록: ${risk.metrics.recentCirclingCount}회 (최근 인지 관찰 점수: ${risk.metrics.latestDishaaScore ?? '미기록'}${risk.metrics.latestDishaaScore !== null ? '/27점' : ''})\n• 한 방향으로 반복해서 도는 선회 행동은 **인지기능장애(치매/CDS)**뿐 아니라 **전정계 질환·중추신경계 질환·통증·시력 저하**에서도 나타날 수 있어 수의사의 감별 진료가 중요합니다.`,
    );
    sections.push(
      `\n**2. 가정에서 바로 해볼 케어**\n• 선회나 야간 배회가 나타날 때 15~30초 영상을 찍어두면 진료 정확도가 크게 높아집니다.\n• 낮 시간 자연광 노출과 가벼운 후각 자극(노즈워크)을 늘리고, 밤에는 은은한 간접등과 원형 쿠션/펜스로 구석 갇힘과 낙상을 막아주세요.\n• 머리 기울임이나 눈동자 떨림(안진), 갑작스러운 넘어짐이 동반되면 즉시 병원에 연락하세요.`,
    );
    vetQuestions.push(
      '촬영한 선회·배회 영상을 볼 때 단순 인지기능 저하인지, 전정계·신경계 정밀 검사가 필요한가요?',
      '야간 배회와 불안을 완화할 수 있는 보조제나 처방 약물 옵션이 있을까요?',
      '관절 통증이나 시력 저하가 야간 각성에 영향을 주고 있는지도 함께 확인해 주실 수 있나요?',
    );
  } else if (/물|음수|소변|배뇨|실수|요실금|신장|방광|쿠싱|당뇨/.test(q)) {
    relatedDiseaseIds.push('ckd-kidney', 'urinary-stone-uti', 'cushing-diabetes');
    relatedChallengeIds.push('toilet-accidents');
    sections.push(
      `\n**1. 관찰 기록 요약**\n• 최근 5일 배뇨 실수: ${risk.metrics.recentAccidentCount}회\n• 평소보다 물을 많이 마시거나 소변 실수가 늘어나는 변화는 단순 노화·치매로 넘기지 말고 **만성신부전(CKD), 방광염·결석, 쿠싱증후군, 당뇨병** 등 치료 가능한 내과·비뇨기 원인을 확인해야 합니다.`,
    );
    sections.push(
      `\n**2. 가정 케어 및 준비 사항**\n• 2~3일간 하루 물 섭취량(ml)과 소변 색·횟수를 기록해 주세요. 물을 임의로 제한하면 탈수와 신장 악화 위험이 있어 절대 제한하지 마세요.\n• 잠자리 주변에 방수 커버와 넓은 패드를 추가 배치하고, 소변이 묻은 피부는 미지근한 물로 닦아 건조해 짓무름을 예방해 주세요.`,
    );
    vetQuestions.push(
      '최근 음수량과 배뇨 실수 증가와 관련해 소변검사, 신장 수치(BUN/CREA/SDMA), 혈당 검사가 필요할까요?',
      '요실금(괄약근 약화)인지 방광염·결석인지 구분하기 위해 방광 초음파를 권장하시나요?',
      '현재 식단이나 간식 중 신장·비뇨기에 부담을 주는 성분을 조정해야 할까요?',
    );
  } else if (/심장|호흡|srr|기침|폐수종|숨/.test(q)) {
    relatedDiseaseIds.push('mmvd-heart');
    relatedChallengeIds.push('senior-enrichment');
    sections.push(
      `\n**1. 관찰 기록 요약**\n• 최근 안정시 호흡수(SRR): ${risk.metrics.latestSrrBpm ? `${risk.metrics.latestSrrBpm}회/분` : '아직 기록 없음'}\n• 소형 중·노령견에서 기침이나 호흡 변화는 **이첨판 폐쇄부전증(MMVD)** 또는 호흡기 질환 점검이 중요하며, 깊이 잠든 상태의 SRR이 30회/분 이상으로 지속 상승하면 병원 상담이 필요합니다.`,
    );
    sections.push(
      `\n**2. 가정 케어 수칙**\n• 앱의 [건강·증상 기록 → 안정시 호흡수(SRR) 측정기]로 매일 같은 시간 깊은 수면 중 호흡수를 측정해 추세를 비교하세요.\n• 흥분·더위·목줄 압박을 피하고 가슴줄(하네스)과 처방약 정시 투약을 유지하세요.`,
    );
    vetQuestions.push(
      '현재 안정시 호흡수(SRR) 추이와 간헐적 기침을 기준으로 흉부 X-ray나 심장 초음파 재검 시기를 당겨야 할까요?',
      '복용 중인 심장약의 용량이나 투여 시간 조정이 필요한가요?',
      '집에서 호흡수가 몇 회/분 이상일 때 즉시 응급 내원해야 하는지 아이 기준치를 알려주세요.',
    );
  } else if (/밥|사료|식욕|안\s*먹|약|투약|치아|구토|설사/.test(q)) {
    relatedDiseaseIds.push('periodontal-dental', 'pancreatitis-gi', 'ckd-kidney');
    relatedChallengeIds.push('appetite-meds');
    sections.push(
      `\n**1. 원인 점검 포인트**\n• 식욕 저하는 치아·잇몸 통증, 후각 저하, 위장·췌장 불편, 또는 신장·심장 질환의 구역감 때문에 나타날 수 있습니다. 24시간 이상 절식하거나 구토·무기력이 동반되면 병원 진료가 우선입니다.`,
    );
    sections.push(
      `\n**2. 실전 급여·투약 팁**\n• 건사료는 38~40°C 따뜻한 물로 살짝 불려 향을 높여주고 하루 3~4회 소량씩 급여해 보세요.\n• 알약은 필포켓이나 허용된 습식 소량에 감싸 "간식 → 약 간식 → 간식" 순서로 주면 거부감을 줄일 수 있습니다. 약물 임의 중단은 피하고, 투약이 계속 어렵다면 수의사와 제형 변경을 상의하세요.`,
    );
    vetQuestions.push(
      '식욕 저하 원인으로 구강 통증이나 내과적 구역감(신장·췌장·위장) 확인이 필요할까요?',
      '투약 스트레스를 줄이기 위해 물약·츄어블·다른 제형으로 변경하거나 식욕 촉진제를 고려할 수 있나요?',
      '현재 질환에 맞춰 안전하게 섞어 먹여도 되는 습식이나 토핑을 추천해 주실 수 있나요?',
    );
  } else if (/관절|슬개골|다리|미끄|산책|보행|디스크/.test(q)) {
    relatedDiseaseIds.push('joint-patella-oa');
    relatedChallengeIds.push('slippery-floor-joint', 'senior-enrichment');
    sections.push(
      `\n**1. 관절·보행 케어 핵심**\n• 실내 미끄럼 방지 매트를 동선 전체에 끊김 없이 깔고, 침대·소파 점프를 슬로프로 대체하는 것만으로도 관절 통증과 디스크 위험을 크게 줄일 수 있습니다.\n• 발바닥 털과 발톱 정리, 적정 체중 유지(현재 ${risk.metrics.latestWeightKg ?? pet.weightKg}kg), 10~15분 평지 분할 산책을 권장합니다.`,
    );
    vetQuestions.push(
      '현재 보행 상태를 볼 때 관절염 통증 관리 약물이나 재활·물리치료가 도움이 될까요?',
      '우리 아이에게 적절한 목표 체중과 하루 산책 시간은 어느 정도인가요?',
      '관절 영양제 외에 추가로 필요한 홈케어가 있을까요?',
    );
  } else {
    // General comprehensive summary & vet visit preparation
    relatedDiseaseIds.push(...risk.suggestedDiseaseIds.slice(0, 3));
    relatedChallengeIds.push(...risk.suggestedChallengeIds.slice(0, 2));
    sections.push(
      `\n**1. 현재 종합 건강 요약 (${risk.label})**\n• 관리 질환: ${conditionNames.length > 0 ? conditionNames.join(', ') : '특이 등록 질환 없음'}\n• 복용 중 약물: ${activeMeds.length > 0 ? activeMeds.map((m) => `${m.name}(${m.schedule})`).join(', ') : '없음'}\n• 주요 관찰 신호: ${risk.signals.length > 0 ? risk.signals.map((s) => s.title).join(' / ') : '현재 특이 경고 신호 없음'}`,
    );
    sections.push(
      `\n**2. 추천 다음 단계**\n• ${risk.recommendedActions.join('\n• ')}\n• [병원·리포트] 탭의 **수의사 제출용 건강 리포트**를 인쇄/PDF로 저장해 가시면 진료 시 최근 변화 추이를 한눈에 전달하실 수 있습니다.`,
    );
    vetQuestions.push(
      `최근 관찰된 변화(${risk.signals[0]?.title ?? '일상 건강 추이'})와 관련해 이번에 우선 확인할 검사는 무엇인가요?`,
      `현재 ${pet.ageYears}세 연령과 체중(${risk.metrics.latestWeightKg ?? pet.weightKg}kg)에 맞춰 식이·복약 계획에서 조정할 부분이 있나요?`,
      '집에서 어떤 증상이 나타나면 정기 예약일보다 빨리 내원해야 하나요?',
    );
  }

  // Filter valid IDs
  const validDiseases = Array.from(new Set(relatedDiseaseIds)).filter((id) =>
    DISEASE_GUIDES.some((d) => d.id === id),
  );
  const validChallenges = Array.from(new Set(relatedChallengeIds)).filter((id) =>
    LIFE_CHALLENGE_GUIDES.some((c) => c.id === id),
  );

  sections.push(
    `\n---\n*안내: 이 답변은 등록된 관찰 기록과 일반 수의학 정보를 토대로 정리한 참고용 가이드이며, 수의사의 진단과 처방을 대체하지 않습니다.*`,
  );

  return {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    role: 'assistant',
    content: sections.join('\n'),
    timestamp: new Date().toISOString(),
    urgency,
    vetQuestions,
    relatedDiseaseIds: validDiseases,
    relatedChallengeIds: validChallenges,
  };
}
