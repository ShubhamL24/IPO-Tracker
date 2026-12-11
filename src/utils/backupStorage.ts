import { IPODetail, InvestorRecord } from '../types/ipo';

export type AppTheme =
  | 'slate'
  | 'ivory'
  | 'cobalt'
  | 'mint'
  | 'rosewood'
  | 'amber'
  | 'violet'
  | 'midnight'
  | 'graphite'
  | 'forest';

export const THEME_OPTIONS: Array<{ id: AppTheme; label: string; dark?: boolean }> = [
  { id: 'slate', label: 'Crisp Slate' },
  { id: 'ivory', label: 'Warm Ivory' },
  { id: 'cobalt', label: 'Sapphire' },
  { id: 'mint', label: 'Mint Reserve' },
  { id: 'rosewood', label: 'Rosewood' },
  { id: 'amber', label: 'Saffron Gold' },
  { id: 'violet', label: 'Royal Indigo' },
  { id: 'midnight', label: 'Midnight Dark', dark: true },
  { id: 'graphite', label: 'Graphite Dark', dark: true },
  { id: 'forest', label: 'Evergreen Dark', dark: true },
];

const DARK_THEMES = new Set<AppTheme>(['midnight', 'graphite', 'forest']);

export interface BackupSnapshot {
  id: string;
  createdAt: string;
  dateKey: string;
  kind: 'auto-crash-safe' | 'daily' | 'manual';
  ipoCount: number;
  recordCount: number;
  ipoDetails: IPODetail[];
  investorRecords: InvestorRecord[];
}

const DB_NAME = 'ipo_ledger_recovery_db';
const DB_VERSION = 1;
const STORE_NAME = 'snapshots';
const LAST_DAILY_KEY = 'ipo_ledger_last_daily_backup_date';
const SESSION_ACTIVE_KEY = 'ipo_ledger_session_active';
const THEME_STORAGE_KEY = 'ipo_ledger_theme';

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function loadSavedTheme(): AppTheme {
  try {
    const val = localStorage.getItem(THEME_STORAGE_KEY) as AppTheme | null;
    if (val && THEME_OPTIONS.some((t) => t.id === val)) {
      return val;
    }
  } catch {
    // ignore
  }
  return 'slate';
}

export function applyTheme(theme: AppTheme): void {
  const root = document.documentElement;
  root.setAttribute('data-theme', theme);
  if (DARK_THEMES.has(theme)) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // ignore
  }
}

function openRecoveryDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open recovery DB'));
  });
}

export async function saveBackupSnapshot(
  kind: BackupSnapshot['kind'],
  ipoDetails: IPODetail[],
  investorRecords: InvestorRecord[]
): Promise<BackupSnapshot | null> {
  try {
    const db = await openRecoveryDB();
    const now = new Date();
    const dateKey = getTodayDateKey();
    const id =
      kind === 'auto-crash-safe'
        ? 'latest_crash_checkpoint'
        : kind === 'daily'
          ? `daily_${dateKey}`
          : `manual_${now.getTime()}`;

    const snapshot: BackupSnapshot = {
      id,
      createdAt: now.toISOString(),
      dateKey,
      kind,
      ipoCount: ipoDetails.length,
      recordCount: investorRecords.length,
      ipoDetails,
      investorRecords,
    };

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(snapshot);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    if (kind === 'daily') {
      localStorage.setItem(LAST_DAILY_KEY, dateKey);
    }

    // Prune old manual snapshots if there are more than 20
    const all = await listBackupSnapshots();
    const manuals = all.filter((s) => s.kind === 'manual');
    if (manuals.length > 20) {
      const toDelete = manuals.slice(20);
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        for (const old of toDelete) {
          store.delete(old.id);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    }

    db.close();
    return snapshot;
  } catch {
    return null;
  }
}

export async function listBackupSnapshots(): Promise<BackupSnapshot[]> {
  try {
    const db = await openRecoveryDB();
    const items = await new Promise<BackupSnapshot[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as BackupSnapshot[]) ?? []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return items.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  } catch {
    return [];
  }
}

export function shouldRunDailyBackup(): boolean {
  try {
    const lastDate = localStorage.getItem(LAST_DAILY_KEY);
    return lastDate !== getTodayDateKey();
  } catch {
    return false;
  }
}

export function getLastDailyBackupDate(): string | null {
  try {
    return localStorage.getItem(LAST_DAILY_KEY);
  } catch {
    return null;
  }
}

export function markSessionStarted(): boolean {
  try {
    const wasUnclean = localStorage.getItem(SESSION_ACTIVE_KEY) === 'true';
    localStorage.setItem(SESSION_ACTIVE_KEY, 'true');
    return wasUnclean;
  } catch {
    return false;
  }
}

export function markSessionCleanlyClosed(): void {
  try {
    localStorage.setItem(SESSION_ACTIVE_KEY, 'false');
  } catch {
    // ignore
  }
}
