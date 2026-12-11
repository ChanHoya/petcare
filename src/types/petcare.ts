export type LifeStage = 'adult' | 'mature' | 'senior' | 'geriatric';

export type BaselineVision = 'normal' | 'reduced' | 'blind';
export type BaselineHearing = 'normal' | 'reduced' | 'deaf';
export type BaselineDental = 'good' | 'fair' | 'poor';
export type BaselineMobility = 'normal' | 'uncomfortable' | 'needs_support';
export type BaselineAppetite = 'normal' | 'reduced' | 'minimal';
export type BaselineThirst = 'normal' | 'increased' | 'decreased';
export type BaselineUrination = 'normal' | 'accident' | 'incontinence';
export type BaselineDefecation = 'normal' | 'constipation' | 'diarrhea' | 'accident';
export type BaselineCognition = 'normal' | 'suspected' | 'abnormal';

export interface PetBaselineStatus {
  vision: BaselineVision;
  hearing: BaselineHearing;
  dental: BaselineDental;
  mobility: BaselineMobility;
  appetite: BaselineAppetite;
  thirst: BaselineThirst;
  urination: BaselineUrination;
  defecation: BaselineDefecation;
  cognition: BaselineCognition;
}

export interface PetProfile {
  id: string;
  name: string;
  breed: string;
  ageYears: number;
  birthDate?: string;
  sex: 'male' | 'female';
  neutered: boolean;
  weightKg: number;
  pastHistory: string;
  chronicConditions: string[]; // DiseaseGuide IDs
  hospitalName: string;
  vetName: string;
  baseline: PetBaselineStatus;
  isSample?: boolean;
}

export type AppetiteLevel = 'normal' | 'reduced' | 'minimal';
export type WaterIntakeLevel = 'normal' | 'increased' | 'decreased';
export type UrinationStatus = 'normal' | 'accident' | 'incontinence' | 'straining';
export type UrineColor = 'normal' | 'dark' | 'bloody' | 'cloudy';
export type DefecationStatus = 'normal' | 'constipation' | 'diarrhea' | 'accident';
export type MobilityStatus = 'normal' | 'stiff' | 'assistance';
export type SleepStatus = 'normal' | 'excessive' | 'night_wandering';
export type CoughBreathStatus = 'normal' | 'mild_cough' | 'frequent_cough' | 'labored';

export type EmergencyFlag =
  | 'seizure'
  | 'collapse'
  | 'dyspnea'
  | 'repeated_vomiting'
  | 'sudden_paralysis'
  | 'severe_pain';

export interface DailyHealthRecord {
  id: string;
  petId: string;
  date: string; // YYYY-MM-DD
  appetite: AppetiteLevel;
  waterIntake: WaterIntakeLevel;
  waterMl?: number;
  urination: UrinationStatus;
  urinationAccidents: number;
  urineColor: UrineColor;
  defecation: DefecationStatus;
  mobility: MobilityStatus;
  sleep: SleepStatus;
  sleepHours?: number;
  coughBreath: CoughBreathStatus;
  weightKg?: number;
  emergencyFlags: EmergencyFlag[];
  notes: string;
}

export type AbnormalBehaviorType =
  | 'circling'
  | 'wandering'
  | 'fall'
  | 'head_tilt'
  | 'staring'
  | 'vocalizing'
  | 'seizure';

export type CirclingDirection = 'clockwise' | 'counterclockwise' | 'irregular' | 'none';

export interface AbnormalBehaviorRecord {
  id: string;
  petId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  type: AbnormalBehaviorType;
  circlingDirection: CirclingDirection;
  durationMinutes: number;
  frequency: number;
  fellDown: boolean;
  headTilt: boolean;
  nystagmus: boolean; // 눈동자 떨림
  respondsToOwner: boolean;
  videoRecorded: boolean;
  contextNotes: string;
}

export interface CognitiveScores {
  disorientation: number; // 방향감각 상실 0..3
  wandering: number; // 배회 0..3
  circling: number; // 선회 0..3
  sleepDisorder: number; // 수면장애 0..3
  houseSoiling: number; // 배변 실수 0..3
  reducedInteraction: number; // 상호작용 감소 0..3
  activityChange: number; // 활동 변화 0..3
  anxiety: number; // 불안·낑낑거림 0..3
  recognitionChange: number; // 인식 변화 0..3
}

export interface CognitiveAssessment {
  id: string;
  petId: string;
  date: string;
  scores: CognitiveScores;
  totalScore: number; // 0..27
  notes: string;
}

export interface RespiratoryRecord {
  id: string;
  petId: string;
  date: string;
  time: string;
  bpm: number;
  durationSeconds: number;
  state: 'deep_sleep' | 'resting';
  notes: string;
}

export interface MedicalLabSummary {
  bun?: number;
  crea?: number;
  sdma?: number;
  alt?: number;
  bp?: number;
}

export interface MedicalRecord {
  id: string;
  petId: string;
  date: string;
  hospitalName: string;
  vetName: string;
  diagnosis: string;
  prescriptionSummary: string;
  nextVisitDate?: string;
  labs?: MedicalLabSummary;
  notes: string;
}

export interface Medication {
  id: string;
  petId: string;
  name: string;
  purpose: string;
  dosage: string;
  schedule: '아침' | '저녁' | '아침·저녁' | '필요시';
  active: boolean;
  takenDates: string[]; // YYYY-MM-DD
}

export interface QolAssessment {
  id: string;
  petId: string;
  date: string;
  hurt: number; // 통증 관리 0..10 (높을수록 통증 없음/좋음)
  hunger: number; // 식욕 0..10
  hydration: number; // 수분 섭취 0..10
  hygiene: number; // 위생 0..10
  happiness: number; // 행복/교감 0..10
  mobility: number; // 거동 0..10
  moreGoodDays: number; // 좋은 날의 비율 0..10
  totalScore: number; // 0..70
  notes: string;
}

export type DiseaseCategory =
  | 'heart'
  | 'kidney'
  | 'joint'
  | 'neuro_cognitive'
  | 'endocrine'
  | 'digestive'
  | 'eye_ear'
  | 'dental'
  | 'urinary'
  | 'skin_tumor';

export interface DiseaseGuide {
  id: string;
  category: DiseaseCategory;
  categoryLabel: string;
  name: string;
  englishName: string;
  targetAge: string;
  riskBreeds: string[];
  summary: string;
  earlySigns: string[];
  dailyMetrics: string[];
  redFlags: string[];
  homeCareTips: string[];
  relatedTracker: 'srr' | 'daily' | 'circling' | 'dishaa' | 'hospital';
  tags: string[];
}

export type LifeChallengeCategory =
  | 'night_care'
  | 'toilet'
  | 'home_env'
  | 'feeding_meds'
  | 'sensory'
  | 'exercise_enrichment'
  | 'caregiver_qol'
  | 'multi_pet';

export interface LifeChallengeGuide {
  id: string;
  category: LifeChallengeCategory;
  categoryLabel: string;
  title: string;
  empathyQuestion: string;
  summary: string;
  rootCauses: string[];
  actionSteps: string[];
  avoidTips: string[];
  relatedDiseaseIds: string[];
}

export interface HomeEnvCheckItem {
  id: string;
  area: '바닥·관절' | '수면·야간' | '식사·음수' | '배변·위생' | '시력·청력';
  label: string;
  tip: string;
}

export interface EmergencyGuide {
  id: string;
  title: string;
  severityLabel: string;
  immediateSigns: string[];
  doSteps: string[];
  dontSteps: string[];
  goldenTimeNote: string;
}

export type RiskLevel = 1 | 2 | 3;

export interface RiskSignal {
  id: string;
  level: RiskLevel;
  category: string;
  title: string;
  detail: string;
}

export interface RiskAssessmentResult {
  level: RiskLevel;
  label: string;
  headline: string;
  summary: string;
  redFlagTriggered: boolean;
  signals: RiskSignal[];
  recommendedActions: string[];
  suggestedDiseaseIds: string[];
  suggestedChallengeIds: string[];
  metrics: {
    recentDaysCount: number;
    recentCirclingCount: number;
    prevCirclingCount: number;
    recentAccidentCount: number;
    latestSrrBpm: number | null;
    latestDishaaScore: number | null;
    latestWeightKg: number | null;
  };
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  urgency?: RiskLevel;
  vetQuestions?: string[];
  relatedDiseaseIds?: string[];
  relatedChallengeIds?: string[];
}

export type AppTab = 'home' | 'record' | 'analysis' | 'care' | 'hospital' | 'pets';

export type BackdropMode = 'profile' | 'rolling' | 'off';
export type BackdropIntensity = 'subtle' | 'soft' | 'clear';

export interface PetPhoto {
  id: string;
  petId: string;
  dataUrl: string;
  caption: string;
  takenDate: string; // YYYY-MM-DD
  createdAt: string; // ISO
  includeInRolling: boolean;
}

export interface PetBackdropSettings {
  mode: BackdropMode;
  intensity: BackdropIntensity;
  intervalSeconds: 12 | 20 | 30;
  profilePhotoId: string | null;
}

export const DEFAULT_BACKDROP_SETTINGS: PetBackdropSettings = {
  mode: 'profile',
  intensity: 'subtle',
  intervalSeconds: 20,
  profilePhotoId: null,
};

export interface PetCareStoreState {
  version: number;
  pets: PetProfile[];
  activePetId: string;
  dailyRecords: DailyHealthRecord[];
  behaviorRecords: AbnormalBehaviorRecord[];
  cognitiveRecords: CognitiveAssessment[];
  respiratoryRecords: RespiratoryRecord[];
  medicalRecords: MedicalRecord[];
  medications: Medication[];
  qolRecords: QolAssessment[];
  homeEnvChecked: Record<string, string[]>;
  chatHistory: Record<string, ChatMessage[]>;
  backdropSettings: Record<string, PetBackdropSettings>;
}

export function getLifeStage(ageYears: number): LifeStage {
  if (ageYears >= 15) return 'geriatric';
  if (ageYears >= 10) return 'senior';
  if (ageYears >= 7) return 'mature';
  return 'adult';
}

export function getLifeStageLabel(ageYears: number): string {
  const stage = getLifeStage(ageYears);
  switch (stage) {
    case 'geriatric':
      return '초고령견 (15세+)';
    case 'senior':
      return '노령견 (10~14세)';
    case 'mature':
      return '중년·노령 진입 (7~9세)';
    default:
      return '성견 (1~6세)';
  }
}
