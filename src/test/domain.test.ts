import { describe, expect, it } from 'vitest';
import { DISEASE_GUIDES } from '../data/diseases';
import {
  EMERGENCY_GUIDES,
  HOME_ENV_CHECKLIST,
  LIFE_CHALLENGE_GUIDES,
} from '../data/lifeChallenges';
import { createSampleState } from '../data/sampleData';
import { generateAdvisorReply } from '../lib/aiAdvisor';
import {
  clearAllPhotos,
  deletePhotosByPetIds,
  loadAllPhotos,
  savePhotoRecord,
} from '../lib/photoStorage';
import { resolveBackdropPool, resolveProfilePhoto } from '../lib/photoUtils';
import { parseQuickLogText } from '../lib/quickLogParser';
import { evaluatePetRisk } from '../lib/riskEngine';
import { exportStateJson, parseImportedState } from '../lib/storage';
import { DEFAULT_BACKDROP_SETTINGS, type PetPhoto } from '../types/petcare';

describe('PetCare veterinary content datasets', () => {
  it('provides 10 comprehensive disease guides, 8 life challenges, 15 env checks, and 6 emergency guides', () => {
    expect(DISEASE_GUIDES).toHaveLength(10);
    expect(LIFE_CHALLENGE_GUIDES).toHaveLength(8);
    expect(HOME_ENV_CHECKLIST).toHaveLength(15);
    expect(EMERGENCY_GUIDES).toHaveLength(6);

    for (const d of DISEASE_GUIDES) {
      expect(d.earlySigns.length).toBeGreaterThanOrEqual(3);
      expect(d.redFlags.length).toBeGreaterThanOrEqual(2);
      expect(d.homeCareTips.length).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('evaluatePetRisk (3-stage risk & red-flag engine)', () => {
  it('flags Coco (17yo Toy Poodle sample) as Stage 2 caution with circling & PU/PD signals', () => {
    const sample = createSampleState(new Date('2026-12-11T12:00:00Z'));
    const coco = sample.pets[0];
    const result = evaluatePetRisk(
      coco,
      sample.dailyRecords,
      sample.behaviorRecords,
      sample.cognitiveRecords,
      sample.respiratoryRecords,
    );

    expect(result.level).toBe(2);
    expect(result.redFlagTriggered).toBe(false);
    expect(result.signals.some((s) => s.id === 'behavior-circling-trend')).toBe(true);
    expect(result.signals.some((s) => s.id === 'trend-pupd')).toBe(true);
    expect(result.suggestedDiseaseIds).toContain('cds-neuro-vestibular');
    expect(result.suggestedChallengeIds).toContain('night-wandering');
  });

  it('keeps Bori (9yo Maltese stable sample) at Stage 1 normal observation', () => {
    const sample = createSampleState(new Date('2026-12-11T12:00:00Z'));
    const bori = sample.pets[1];
    const result = evaluatePetRisk(
      bori,
      sample.dailyRecords,
      sample.behaviorRecords,
      sample.cognitiveRecords,
      sample.respiratoryRecords,
    );

    expect(result.level).toBe(1);
    expect(result.redFlagTriggered).toBe(false);
    expect(result.metrics.latestSrrBpm).toBe(23);
  });

  it('immediately escalates to Stage 3 on emergency red flag or SRR >= 40', () => {
    const sample = createSampleState(new Date('2026-12-11T12:00:00Z'));
    const bori = sample.pets[1];

    const withEmergencySrr = evaluatePetRisk(
      bori,
      sample.dailyRecords,
      sample.behaviorRecords,
      sample.cognitiveRecords,
      [
        {
          id: 'srr-urgent-test',
          petId: bori.id,
          date: '2026-12-11',
          time: '22:00',
          bpm: 44,
          durationSeconds: 30,
          state: 'deep_sleep',
          notes: '호흡 가쁨',
        },
        ...sample.respiratoryRecords,
      ],
    );

    expect(withEmergencySrr.level).toBe(3);
    expect(withEmergencySrr.redFlagTriggered).toBe(true);
    expect(withEmergencySrr.signals.some((s) => s.id === 'srr-urgent')).toBe(true);
  });

  it('escalates to Stage 3 when nystagmus and head tilt occur together', () => {
    const sample = createSampleState(new Date('2026-12-11T12:00:00Z'));
    const coco = sample.pets[0];

    const result = evaluatePetRisk(
      coco,
      sample.dailyRecords,
      [
        {
          id: 'bh-acute',
          petId: coco.id,
          date: '2026-12-11',
          time: '04:00',
          type: 'circling',
          circlingDirection: 'clockwise',
          durationMinutes: 5,
          frequency: 3,
          fellDown: true,
          headTilt: true,
          nystagmus: true,
          respondsToOwner: false,
          videoRecorded: true,
          contextNotes: '급성 안진 및 기울임',
        },
        ...sample.behaviorRecords,
      ],
      sample.cognitiveRecords,
      sample.respiratoryRecords,
    );

    expect(result.level).toBe(3);
    expect(result.redFlagTriggered).toBe(true);
  });
});

describe('parseQuickLogText (Korean natural-language log parser)', () => {
  it('extracts circling count, direction, urination accident, water intake, and weight', () => {
    const parsed = parseQuickLogText(
      '오늘 새벽에 시계방향으로 세 번 돌았고 소변 실수도 1번 했어. 물 많이 마심 체중 3.4kg',
    );

    expect(parsed.dailyPatch.waterIntake).toBe('increased');
    expect(parsed.dailyPatch.urination).toBe('accident');
    expect(parsed.dailyPatch.urinationAccidents).toBe(1);
    expect(parsed.dailyPatch.sleep).toBe('night_wandering');
    expect(parsed.dailyPatch.weightKg).toBe(3.4);
    expect(parsed.behaviorDraft).toBeDefined();
    expect(parsed.behaviorDraft?.type).toBe('circling');
    expect(parsed.behaviorDraft?.circlingDirection).toBe('clockwise');
    expect(parsed.behaviorDraft?.frequency).toBe(3);
  });

  it('detects emergency keywords into emergencyFlags', () => {
    const parsed = parseQuickLogText('갑자기 발작을 일으키고 호흡곤란이 왔어요');
    expect(parsed.dailyPatch.emergencyFlags).toContain('seizure');
    expect(parsed.dailyPatch.emergencyFlags).toContain('dyspnea');
    expect(parsed.dailyPatch.coughBreath).toBe('labored');
  });
});

describe('generateAdvisorReply (Context-aware AI advisor with safety guardrails)', () => {
  it('returns immediate urgency=3 directive for emergency questions', () => {
    const sample = createSampleState(new Date('2026-12-11T12:00:00Z'));
    const coco = sample.pets[0];
    const risk = evaluatePetRisk(
      coco,
      sample.dailyRecords,
      sample.behaviorRecords,
      sample.cognitiveRecords,
      sample.respiratoryRecords,
    );
    const reply = generateAdvisorReply('강아지가 지금 발작을 하고 눈동자가 떨려요', {
      pet: coco,
      risk,
      dailyRecords: sample.dailyRecords,
      behaviorRecords: sample.behaviorRecords,
      cognitiveRecords: sample.cognitiveRecords,
      respiratoryRecords: sample.respiratoryRecords,
      medications: sample.medications,
    });

    expect(reply.urgency).toBe(3);
    expect(reply.content).toContain('즉시 진료 우선 안내');
    expect(reply.vetQuestions?.length).toBeGreaterThanOrEqual(3);
  });

  it('includes pet circling metrics and non-diagnostic disclaimer for circling queries', () => {
    const sample = createSampleState(new Date('2026-12-11T12:00:00Z'));
    const coco = sample.pets[0];
    const risk = evaluatePetRisk(
      coco,
      sample.dailyRecords,
      sample.behaviorRecords,
      sample.cognitiveRecords,
      sample.respiratoryRecords,
    );
    const reply = generateAdvisorReply('한쪽으로 계속 도는 선회 행동이 늘었어요', {
      pet: coco,
      risk,
      dailyRecords: sample.dailyRecords,
      behaviorRecords: sample.behaviorRecords,
      cognitiveRecords: sample.cognitiveRecords,
      respiratoryRecords: sample.respiratoryRecords,
      medications: sample.medications,
    });

    expect(reply.content).toContain('코코');
    expect(reply.content).toContain('전정계');
    expect(reply.content).toContain('대체하지 않습니다');
    expect(reply.relatedDiseaseIds).toContain('cds-neuro-vestibular');
    expect(reply.vetQuestions?.length).toBe(3);
  });
});

describe('storage JSON export & import validation', () => {
  it('round-trips valid backup JSON and rejects invalid data', () => {
    const sample = createSampleState(new Date('2026-12-11T12:00:00Z'));
    const json = exportStateJson(sample);
    const parsed = parseImportedState(json);
    expect(parsed).not.toBeNull();
    expect(parsed?.pets).toHaveLength(2);
    expect(parseImportedState('{"bad": true}')).toBeNull();
    expect(parseImportedState('not-json')).toBeNull();
  });
});

describe('photoUtils & photoStorage (pet album and ambient backdrop resolution)', () => {
  const samplePhotos: PetPhoto[] = [
    {
      id: 'p1',
      petId: 'pet-a',
      dataUrl: 'data:image/png;base64,AAA',
      caption: '산책 사진',
      takenDate: '2026-12-10',
      createdAt: '2026-12-10T10:00:00Z',
      includeInRolling: true,
    },
    {
      id: 'p2',
      petId: 'pet-a',
      dataUrl: 'data:image/png;base64,BBB',
      caption: '낮잠 사진',
      takenDate: '2026-12-11',
      createdAt: '2026-12-11T10:00:00Z',
      includeInRolling: false,
    },
  ];

  it('resolves profile photo and rolling pool accurately across modes', () => {
    expect(resolveProfilePhoto(samplePhotos, DEFAULT_BACKDROP_SETTINGS)?.id).toBe('p1');
    expect(
      resolveProfilePhoto(samplePhotos, { ...DEFAULT_BACKDROP_SETTINGS, profilePhotoId: 'p2' })?.id,
    ).toBe('p2');

    // Profile mode returns only the chosen profile photo
    expect(
      resolveBackdropPool(samplePhotos, {
        ...DEFAULT_BACKDROP_SETTINGS,
        mode: 'profile',
        profilePhotoId: 'p2',
      }).map((p) => p.id),
    ).toEqual(['p2']);

    // Rolling mode honors includeInRolling filter
    expect(
      resolveBackdropPool(samplePhotos, {
        ...DEFAULT_BACKDROP_SETTINGS,
        mode: 'rolling',
      }).map((p) => p.id),
    ).toEqual(['p1']);

    // Off mode returns empty pool
    expect(
      resolveBackdropPool(samplePhotos, {
        ...DEFAULT_BACKDROP_SETTINGS,
        mode: 'off',
      }),
    ).toEqual([]);
  });

  it('persists and cascade-deletes photos by petId cleanly', async () => {
    await clearAllPhotos();
    await savePhotoRecord(samplePhotos[0]);
    await savePhotoRecord({ ...samplePhotos[1], id: 'p3', petId: 'pet-b' });

    const all = await loadAllPhotos();
    expect(all).toHaveLength(2);

    await deletePhotosByPetIds(new Set(['pet-a']));
    const remaining = await loadAllPhotos();
    expect(remaining).toHaveLength(1);
    expect(remaining[0].petId).toBe('pet-b');
    await clearAllPhotos();
  });
});
