import { ModuleProgressRecord, SavedExperimentSession } from '@/src/types/biolab';

const SESSIONS_STORAGE_KEY = 'biolab_interactive_sessions_v1';
const PROGRESS_STORAGE_KEY = 'biolab_interactive_progress_v1';
const RECENT_EXPERIMENTS_KEY = 'biolab_interactive_recent_v1';

export interface SupabaseStatus {
  configured: boolean;
  mode: 'local-browser' | 'supabase-cloud';
  endpointLabel: string;
}

export function getPersistenceStatus(): SupabaseStatus {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

  if (url && anonKey && url.startsWith('https://')) {
    return {
      configured: true,
      mode: 'supabase-cloud',
      endpointLabel: 'Supabase PostgreSQL Configured',
    };
  }

  return {
    configured: false,
    mode: 'local-browser',
    endpointLabel: 'Local Browser Storage (Anonymous Mode)',
  };
}

export function loadSavedSessions(): SavedExperimentSession[] {
  try {
    const raw = window.localStorage.getItem(SESSIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveExperimentSession(session: SavedExperimentSession): SavedExperimentSession[] {
  const existing = loadSavedSessions();
  const updated = [session, ...existing.filter((item) => item.id !== session.id)].slice(0, 50);
  try {
    window.localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors gracefully
  }
  return updated;
}

export function deleteExperimentSession(sessionId: string): SavedExperimentSession[] {
  const existing = loadSavedSessions();
  const updated = existing.filter((item) => item.id !== sessionId);
  try {
    window.localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
  return updated;
}

export function loadModuleProgress(): Record<string, ModuleProgressRecord> {
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveModuleProgressRecord(
  record: ModuleProgressRecord,
): Record<string, ModuleProgressRecord> {
  const existing = loadModuleProgress();
  const updated = {
    ...existing,
    [record.moduleId]: record,
  };
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
  return updated;
}

export function recordRecentExperimentAccess(experimentType: string): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_EXPERIMENTS_KEY);
    const prev: string[] = raw ? JSON.parse(raw) : [];
    const updated = [experimentType, ...prev.filter((id) => id !== experimentType)].slice(0, 6);
    window.localStorage.setItem(RECENT_EXPERIMENTS_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [experimentType];
  }
}

export function loadRecentExperiments(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_EXPERIMENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function clearAllLocalLabData(): void {
  try {
    window.localStorage.removeItem(SESSIONS_STORAGE_KEY);
    window.localStorage.removeItem(PROGRESS_STORAGE_KEY);
    window.localStorage.removeItem(RECENT_EXPERIMENTS_KEY);
  } catch {
    // Ignore
  }
}
