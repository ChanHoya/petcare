import type { PetPhoto } from '../types/petcare';

const DB_NAME = 'petcare_photo_album_db';
const DB_VERSION = 1;
const STORE_NAME = 'photos';
const FALLBACK_KEY = 'petcare_photos_fallback_v1';

function hasIndexedDb(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
  } catch {
    return false;
  }
}

function openPhotoDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('petId', 'petId', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB open failed'));
  });
}

function loadFallbackPhotos(): PetPhoto[] {
  try {
    const raw = window.localStorage.getItem(FALLBACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PetPhoto[]) : [];
  } catch {
    return [];
  }
}

function saveFallbackPhotos(photos: PetPhoto[]): void {
  try {
    window.localStorage.setItem(FALLBACK_KEY, JSON.stringify(photos));
  } catch {
    // ignore storage quota errors in fallback mode
  }
}

export async function loadAllPhotos(): Promise<PetPhoto[]> {
  if (!hasIndexedDb()) {
    return loadFallbackPhotos();
  }
  try {
    const db = await openPhotoDb();
    return await new Promise<PetPhoto[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        const rows = (req.result as PetPhoto[]) ?? [];
        rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        resolve(rows);
      };
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  } catch {
    return loadFallbackPhotos();
  }
}

export async function savePhotoRecord(photo: PetPhoto): Promise<void> {
  if (!hasIndexedDb()) {
    const list = loadFallbackPhotos().filter((p) => p.id !== photo.id);
    saveFallbackPhotos([photo, ...list]);
    return;
  }
  try {
    const db = await openPhotoDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(photo);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    const list = loadFallbackPhotos().filter((p) => p.id !== photo.id);
    saveFallbackPhotos([photo, ...list]);
  }
}

export async function deletePhotoRecord(photoId: string): Promise<void> {
  if (!hasIndexedDb()) {
    saveFallbackPhotos(loadFallbackPhotos().filter((p) => p.id !== photoId));
    return;
  }
  try {
    const db = await openPhotoDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(photoId);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    saveFallbackPhotos(loadFallbackPhotos().filter((p) => p.id !== photoId));
  }
}

export async function deletePhotosByPetIds(petIds: Set<string>): Promise<void> {
  if (petIds.size === 0) return;
  if (!hasIndexedDb()) {
    saveFallbackPhotos(loadFallbackPhotos().filter((p) => !petIds.has(p.petId)));
    return;
  }
  try {
    const all = await loadAllPhotos();
    const toDelete = all.filter((p) => petIds.has(p.petId));
    if (toDelete.length === 0) return;
    const db = await openPhotoDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      for (const p of toDelete) {
        store.delete(p.id);
      }
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    saveFallbackPhotos(loadFallbackPhotos().filter((p) => !petIds.has(p.petId)));
  }
}

export async function clearAllPhotos(): Promise<void> {
  if (!hasIndexedDb()) {
    saveFallbackPhotos([]);
    return;
  }
  try {
    const db = await openPhotoDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    saveFallbackPhotos([]);
  }
}
