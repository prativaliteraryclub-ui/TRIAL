import type {
  ActivityActionType,
  ActivityLogEntry,
  DataDumpItem,
  TrashedProject,
  WorkbookProject,
} from '../types/sheetcraft';

const MAX_ACTIVITY_ITEMS = 80;

function activityKey(uid: string) {
  return `sheetcraft_activity_${uid}`;
}

function trashKey(uid: string) {
  return `sheetcraft_trash_${uid}`;
}

export function loadActivityLogs(uid: string): ActivityLogEntry[] {
  try {
    const raw = localStorage.getItem(activityKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendActivityLog(
  uid: string,
  entry: {
    type: ActivityActionType;
    title: string;
    detail: string;
    targetName?: string;
  }
): ActivityLogEntry[] {
  const next: ActivityLogEntry = {
    id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type: entry.type,
    title: entry.title,
    detail: entry.detail,
    targetName: entry.targetName,
    timestamp: new Date().toISOString(),
  };
  const updated = [next, ...loadActivityLogs(uid)].slice(0, MAX_ACTIVITY_ITEMS);
  try {
    localStorage.setItem(activityKey(uid), JSON.stringify(updated));
  } catch {
    // ignore storage quota failures
  }
  return updated;
}

export function clearActivityLogs(uid: string): void {
  try {
    localStorage.removeItem(activityKey(uid));
  } catch {
    // ignore
  }
}

export function loadTrashedProjects(uid: string): TrashedProject[] {
  try {
    const raw = localStorage.getItem(trashKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveTrashedProjects(uid: string, items: TrashedProject[]): void {
  try {
    localStorage.setItem(trashKey(uid), JSON.stringify(items.slice(0, 30)));
  } catch {
    // ignore
  }
}

export function computeStorageBytes(projects: WorkbookProject[], dumps: DataDumpItem[]): number {
  let bytes = 0;
  for (const p of projects) {
    bytes += new Blob([JSON.stringify(p.sheets || [])]).size;
  }
  for (const d of dumps) {
    bytes += new Blob([d.rawContent || '']).size;
  }
  return bytes;
}

export function formatStorageSize(bytes: number): string {
  if (bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export function formatRelativeTime(iso?: string): string {
  if (!iso) return 'Never';
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return 'Unknown';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatShortDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function countAiOperations(logs: ActivityLogEntry[]): number {
  return logs.filter(
    (l) => l.type === 'ai_generated' || l.type === 'formula_generated' || l.type === 'data_cleaned'
  ).length;
}
