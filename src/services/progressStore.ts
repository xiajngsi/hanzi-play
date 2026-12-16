import type { LearningProgress } from '../types/literacy';
import {
  createDefaultProgress,
  validateImportedProgress,
} from '../utils/literacyEngine';

const STORAGE_KEY = 'ziqu_qimeng_progress_v1';

export function loadProgress(): LearningProgress {
  if (typeof window === 'undefined') return createDefaultProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProgress();
    const parsed = JSON.parse(raw) as unknown;
    return validateImportedProgress(parsed) ?? createDefaultProgress();
  } catch {
    return createDefaultProgress();
  }
}

export function saveProgress(progress: LearningProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage errors in private browsing
  }
}

export function exportProgressJson(progress: LearningProgress): void {
  const blob = new Blob([JSON.stringify(progress, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ziqu-qimeng-progress-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
