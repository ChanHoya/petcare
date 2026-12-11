import type {
  AbnormalBehaviorRecord,
  CirclingDirection,
  DailyHealthRecord,
  EmergencyFlag,
} from '../types/petcare';

export interface ParsedQuickLog {
  dailyPatch: Partial<DailyHealthRecord>;
  behaviorDraft?: Omit<AbnormalBehaviorRecord, 'id' | 'petId' | 'date'>;
  extractedTags: string[];
}

const KOREAN_NUMBERS: Record<string, number> = {
  한: 1,
  일: 1,
  두: 2,
  둘: 2,
  세: 3,
  셋: 3,
  네: 4,
  넷: 4,
  다섯: 5,
  여섯: 6,
  일곱: 7,
  여덟: 8,
  아홉: 9,
  열: 10,
};

function extractCountNear(text: string, pattern: RegExp, fallback = 1): number {
  const match = text.match(pattern);
  if (!match) return fallback;
  const raw = match[1];
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isNaN(parsed)) return parsed;
  return KOREAN_NUMBERS[raw] ?? fallback;
}

/**
 * Parses a Korean natural-language caregiver note into structured daily check & behavior drafts.
 * Example: "오늘 새벽에 시계방향으로 세 번 돌았고 소변 실수도 1번 했어. 물 많이 마심"
 */
export function parseQuickLogText(rawText: string): ParsedQuickLog {
  const text = rawText.trim();
  const dailyPatch: Partial<DailyHealthRecord> = {
    notes: text,
  };
  const extractedTags: string[] = [];
  const emergencyFlags: EmergencyFlag[] = [];

  if (!text) {
    return { dailyPatch, extractedTags };
  }

  // Appetite
  if (/거의\s*안\s*먹|아예\s*안\s*먹|절식|입도\s*안\s*대/.test(text)) {
    dailyPatch.appetite = 'minimal';
    extractedTags.push('식욕: 거의 안 먹음');
  } else if (/식욕\s*(감소|저하|없)|밥\s*(남|덜|잘\s*안)|사료\s*(남|안\s*먹|거부)/.test(text)) {
    dailyPatch.appetite = 'reduced';
    extractedTags.push('식욕: 감소');
  } else if (/밥\s*잘\s*먹|식욕\s*(좋|정상)|사료\s*다\s*먹/.test(text)) {
    dailyPatch.appetite = 'normal';
    extractedTags.push('식욕: 정상');
  }

  // Water intake
  if (/물\s*(많이|자주|계속|급증)|음수\s*(증가|많)|다음/.test(text)) {
    dailyPatch.waterIntake = 'increased';
    extractedTags.push('음수: 증가');
  } else if (/물\s*(안\s*마|덜\s*마|적게)|음수\s*감소/.test(text)) {
    dailyPatch.waterIntake = 'decreased';
    extractedTags.push('음수: 감소');
  }

  // Urination
  if (/혈뇨|소변.*피|붉은\s*소변/.test(text)) {
    dailyPatch.urineColor = 'bloody';
    extractedTags.push('소변색: 혈뇨 의심');
  }
  if (/소변.*못\s*봄|배뇨.*힘들|소변.*안\s*나/.test(text)) {
    dailyPatch.urination = 'straining';
    extractedTags.push('배뇨: 힘들어함');
  } else if (/요실금|잠자리.*소변|자다가.*소변/.test(text)) {
    dailyPatch.urination = 'incontinence';
    dailyPatch.urinationAccidents = extractCountNear(
      text,
      /(?:소변|오줌|실수)[^0-9한두세네다섯]{0,8}(\d+|한|두|세|네|다섯)\s*(?:번|회)/,
      1,
    );
    extractedTags.push(`배뇨: 요실금 의심 (${dailyPatch.urinationAccidents}회)`);
  } else if (/(?:소변|오줌)\s*실수|실수\s*(?:도\s*)?(?:\d+|한|두|세|네|다섯)?\s*(?:번|회)?/.test(text)) {
    const count = extractCountNear(
      text,
      /(?:소변|오줌|실수)[^0-9한두세네다섯]{0,10}(\d+|한|두|세|네|다섯)\s*(?:번|회)/,
      1,
    );
    dailyPatch.urination = 'accident';
    dailyPatch.urinationAccidents = count;
    extractedTags.push(`배뇨 실수 ${count}회`);
  }

  // Defecation
  if (/설사|묽은\s*변|물설사/.test(text)) {
    dailyPatch.defecation = 'diarrhea';
    extractedTags.push('배변: 설사');
  } else if (/변비|대변.*못/.test(text)) {
    dailyPatch.defecation = 'constipation';
    extractedTags.push('배변: 변비');
  } else if (/대변\s*실수|배변\s*실수/.test(text)) {
    dailyPatch.defecation = 'accident';
    extractedTags.push('배변: 실수');
  }

  // Sleep & Night wandering
  if (/새벽|밤에\s*(?:계속|깨|돌아|배회|짖|낑낑)|야간\s*배회|잠을\s*못/.test(text)) {
    dailyPatch.sleep = 'night_wandering';
    extractedTags.push('수면: 야간 배회');
  } else if (/하루\s*종일\s*잠|너무\s*많이\s*잠|과수면/.test(text)) {
    dailyPatch.sleep = 'excessive';
    extractedTags.push('수면: 과수면');
  }

  // Mobility
  if (/일어나지\s*못|기립\s*불능|마비|다리를\s*끌/.test(text)) {
    dailyPatch.mobility = 'assistance';
    emergencyFlags.push('sudden_paralysis');
    extractedTags.push('응급: 기립 불능/마비 의심');
  } else if (/부축|넘어짐|주저앉|비틀/.test(text)) {
    dailyPatch.mobility = 'assistance';
    extractedTags.push('보행: 부축 필요/불안정');
  } else if (/절뚝|뻣뻣|미끄러|깨금발/.test(text)) {
    dailyPatch.mobility = 'stiff';
    extractedTags.push('보행: 불편/뻣뻣함');
  }

  // Cough & Breathing
  if (/호흡\s*곤란|숨.*힘들|헐떡|청색증|혀가\s*파/.test(text)) {
    dailyPatch.coughBreath = 'labored';
    emergencyFlags.push('dyspnea');
    extractedTags.push('응급: 호흡곤란 의심');
  } else if (/기침\s*(?:자주|심|계속)/.test(text)) {
    dailyPatch.coughBreath = 'frequent_cough';
    extractedTags.push('호흡: 잦은 기침');
  } else if (/기침|켁켁/.test(text)) {
    dailyPatch.coughBreath = 'mild_cough';
    extractedTags.push('호흡: 가벼운 기침');
  }

  // Other emergency keywords
  if (/발작|경련|의식\s*(?:없|저하)/.test(text)) {
    emergencyFlags.push('seizure');
    extractedTags.push('응급: 발작/의식 저하');
  }
  if (/실신|쓰러짐|기절/.test(text)) {
    emergencyFlags.push('collapse');
    extractedTags.push('응급: 실신/쓰러짐');
  }
  if (/구토.*(?:반복|계속|여러\s*번|토함)|계속\s*토/.test(text)) {
    emergencyFlags.push('repeated_vomiting');
    extractedTags.push('응급: 반복 구토');
  }

  if (emergencyFlags.length > 0) {
    dailyPatch.emergencyFlags = Array.from(new Set(emergencyFlags));
  }

  // Weight extraction e.g. "체중 3.4kg" or "3.4kg"
  const weightMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:kg|킬로)/i);
  if (weightMatch) {
    const w = Number.parseFloat(weightMatch[1]);
    if (!Number.isNaN(w) && w > 0.3 && w < 100) {
      dailyPatch.weightKg = w;
      extractedTags.push(`체중 ${w}kg`);
    }
  }

  // Abnormal behavior / Circling draft extraction
  let behaviorDraft: ParsedQuickLog['behaviorDraft'];
  const hasCircling = /선회|뱅뱅|빙글|돌았|돌고|한쪽.*돌|한\s*방향.*돌/.test(text);
  const hasHeadTilt = /머리\s*기울|고개.*기울|헤드틸트/.test(text);
  const hasNystagmus = /눈동자\s*떨|안진|눈이\s*흔들/.test(text);
  const hasFall = /넘어|쓰러|주저앉/.test(text);

  if (hasCircling || hasHeadTilt || hasNystagmus || emergencyFlags.includes('seizure')) {
    let circlingDirection: CirclingDirection = 'none';
    if (hasCircling) {
      if (/반시계|왼쪽/.test(text)) circlingDirection = 'counterclockwise';
      else if (/시계|오른쪽/.test(text)) circlingDirection = 'clockwise';
      else circlingDirection = 'irregular';
    }
    const frequency = extractCountNear(
      text,
      /(\d+|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열)\s*(?:번|회)\s*(?:정도\s*)?(?:뱅뱅|빙글|선회|돌)/,
      extractCountNear(text, /(?:선회|돌았|돌고)[^0-9한두세네다섯]{0,8}(\d+|한|두|세|네|다섯)\s*(?:번|회)/, 1),
    );
    const durationMatch = text.match(/(\d+)\s*분/);
    const durationMinutes = durationMatch ? Number.parseInt(durationMatch[1], 10) : 3;
    const isDawn = /새벽/.test(text);

    behaviorDraft = {
      time: isDawn ? '03:00' : '21:00',
      type: emergencyFlags.includes('seizure')
        ? 'seizure'
        : hasCircling
          ? 'circling'
          : 'head_tilt',
      circlingDirection,
      durationMinutes,
      frequency,
      fellDown: hasFall,
      headTilt: hasHeadTilt,
      nystagmus: hasNystagmus,
      respondsToOwner: !/반응\s*없|못\s*알아/.test(text),
      videoRecorded: /영상|동영상|촬영/.test(text),
      contextNotes: text,
    };

    if (hasCircling) {
      const dirText =
        circlingDirection === 'clockwise'
          ? '시계방향'
          : circlingDirection === 'counterclockwise'
            ? '반시계방향'
            : '방향 미상';
      extractedTags.push(`선회 ${frequency}회 (${dirText})`);
    }
    if (hasHeadTilt) extractedTags.push('머리 기울임');
    if (hasNystagmus) extractedTags.push('눈동자 떨림(안진)');
  }

  return {
    dailyPatch,
    behaviorDraft,
    extractedTags,
  };
}
