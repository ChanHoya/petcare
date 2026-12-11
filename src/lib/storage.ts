import { createSampleState } from '../data/sampleData';
import type { PetCareStoreState } from '../types/petcare';

const STORAGE_KEY = 'petcare_app_state_v2';

export function loadState(): PetCareStoreState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSampleState();
    const parsed = JSON.parse(raw) as Partial<PetCareStoreState>;
    if (!parsed || !Array.isArray(parsed.pets) || parsed.pets.length === 0) {
      return createSampleState();
    }
    const fallback = createSampleState();
    return {
      version: 2,
      pets: parsed.pets,
      activePetId:
        parsed.activePetId && parsed.pets.some((p) => p.id === parsed.activePetId)
          ? parsed.activePetId
          : parsed.pets[0].id,
      dailyRecords: Array.isArray(parsed.dailyRecords) ? parsed.dailyRecords : fallback.dailyRecords,
      behaviorRecords: Array.isArray(parsed.behaviorRecords)
        ? parsed.behaviorRecords
        : fallback.behaviorRecords,
      cognitiveRecords: Array.isArray(parsed.cognitiveRecords)
        ? parsed.cognitiveRecords
        : fallback.cognitiveRecords,
      respiratoryRecords: Array.isArray(parsed.respiratoryRecords)
        ? parsed.respiratoryRecords
        : fallback.respiratoryRecords,
      medicalRecords: Array.isArray(parsed.medicalRecords)
        ? parsed.medicalRecords
        : fallback.medicalRecords,
      medications: Array.isArray(parsed.medications) ? parsed.medications : fallback.medications,
      qolRecords: Array.isArray(parsed.qolRecords) ? parsed.qolRecords : fallback.qolRecords,
      homeEnvChecked: parsed.homeEnvChecked ?? {},
      chatHistory: parsed.chatHistory ?? {},
      backdropSettings: parsed.backdropSettings ?? {},
    };
  } catch {
    return createSampleState();
  }
}

export function saveState(state: PetCareStoreState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota or private browsing fallback — keep in-memory state intact
  }
}

export function resetState(): PetCareStoreState {
  const fresh = createSampleState();
  saveState(fresh);
  return fresh;
}

export function exportStateJson(state: PetCareStoreState): string {
  return JSON.stringify(state, null, 2);
}

export function parseImportedState(jsonText: string): PetCareStoreState | null {
  try {
    const parsed = JSON.parse(jsonText) as Partial<PetCareStoreState>;
    if (!parsed || !Array.isArray(parsed.pets) || parsed.pets.length === 0) {
      return null;
    }
    const firstPet = parsed.pets[0];
    if (!firstPet.id || !firstPet.name) return null;
    return {
      version: 2,
      pets: parsed.pets,
      activePetId:
        parsed.activePetId && parsed.pets.some((p) => p.id === parsed.activePetId)
          ? parsed.activePetId
          : firstPet.id,
      dailyRecords: Array.isArray(parsed.dailyRecords) ? parsed.dailyRecords : [],
      behaviorRecords: Array.isArray(parsed.behaviorRecords) ? parsed.behaviorRecords : [],
      cognitiveRecords: Array.isArray(parsed.cognitiveRecords) ? parsed.cognitiveRecords : [],
      respiratoryRecords: Array.isArray(parsed.respiratoryRecords) ? parsed.respiratoryRecords : [],
      medicalRecords: Array.isArray(parsed.medicalRecords) ? parsed.medicalRecords : [],
      medications: Array.isArray(parsed.medications) ? parsed.medications : [],
      qolRecords: Array.isArray(parsed.qolRecords) ? parsed.qolRecords : [],
      homeEnvChecked: parsed.homeEnvChecked ?? {},
      chatHistory: parsed.chatHistory ?? {},
      backdropSettings: parsed.backdropSettings ?? {},
    };
  } catch {
    return null;
  }
}

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function nowTimeHHMM(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}
