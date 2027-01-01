import type { AppSettings, BackupData, QrPreset, ScanRecord } from '../types/kyur';

const SETTINGS_KEY = 'kyur:settings:v1';
const DB_NAME = 'kyur-db';
const DB_VERSION = 1;
const STORE_SCANS = 'scans';
const STORE_PRESETS = 'presets';

export const DEFAULT_SETTINGS: AppSettings = {
  language: 'en',
  theme: 'light',
  haptics: true,
  defaultEcc: 'M',
  showSafetyTips: true,
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
      return { ...DEFAULT_SETTINGS, theme: prefersDark ? 'dark' : 'light' };
    }
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AppSettings>) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore quota errors
  }
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_SCANS)) {
        const scans = db.createObjectStore(STORE_SCANS, { keyPath: 'id' });
        scans.createIndex('timestamp', 'timestamp', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_PRESETS)) {
        const presets = db.createObjectStore(STORE_PRESETS, { keyPath: 'id' });
        presets.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function runTx<T>(
  storeName: string,
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = fn(store);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
        tx.oncomplete = () => db.close();
        tx.onerror = () => db.close();
      })
  );
}

export async function getAllScans(): Promise<ScanRecord[]> {
  try {
    const items = await runTx<ScanRecord[]>(STORE_SCANS, 'readonly', (s) => s.getAll());
    return items.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.timestamp - a.timestamp;
    });
  } catch {
    return [];
  }
}

export async function putScan(record: ScanRecord): Promise<void> {
  await runTx(STORE_SCANS, 'readwrite', (s) => s.put(record));
}

export async function deleteScan(id: string): Promise<void> {
  await runTx(STORE_SCANS, 'readwrite', (s) => s.delete(id));
}

export async function clearUnpinnedScans(): Promise<void> {
  const all = await getAllScans();
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_SCANS, 'readwrite');
    const store = tx.objectStore(STORE_SCANS);
    for (const item of all) {
      if (!item.pinned) store.delete(item.id);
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
}

export async function getAllPresets(): Promise<QrPreset[]> {
  try {
    const items = await runTx<QrPreset[]>(STORE_PRESETS, 'readonly', (s) => s.getAll());
    return items.sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    return [];
  }
}

export async function putPreset(preset: QrPreset): Promise<void> {
  await runTx(STORE_PRESETS, 'readwrite', (s) => s.put(preset));
}

export async function deletePreset(id: string): Promise<void> {
  await runTx(STORE_PRESETS, 'readwrite', (s) => s.delete(id));
}

export async function buildBackupJson(settings: AppSettings): Promise<string> {
  const [scans, presets] = await Promise.all([getAllScans(), getAllPresets()]);
  const data: BackupData = {
    version: 1,
    exportedAt: Date.now(),
    scans,
    presets,
    settings,
  };
  return JSON.stringify(data, null, 2);
}

export async function importBackupJson(raw: string): Promise<{ scans: number; presets: number }> {
  const parsed = JSON.parse(raw) as Partial<BackupData>;
  if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.scans) || !Array.isArray(parsed.presets)) {
    throw new Error('Invalid backup format');
  }
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_SCANS, STORE_PRESETS], 'readwrite');
    const scanStore = tx.objectStore(STORE_SCANS);
    const presetStore = tx.objectStore(STORE_PRESETS);
    for (const s of parsed.scans ?? []) {
      if (s && typeof s.id === 'string' && typeof s.raw === 'string') {
        scanStore.put(s);
      }
    }
    for (const p of parsed.presets ?? []) {
      if (p && typeof p.id === 'string' && typeof p.name === 'string' && p.style) {
        presetStore.put(p);
      }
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
  return { scans: parsed.scans.length, presets: parsed.presets.length };
}
