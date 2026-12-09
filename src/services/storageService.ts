import { INITIAL_APP_STATE } from '../data/seedData';
import type { AppState, GradeBand, GradeLevel } from '../types/domain';

const STORAGE_KEY = 'teman_ujianku_state_v1';

export function gradeToBand(grade: GradeLevel): GradeBand {
  if (grade <= 2) return '1-2';
  if (grade <= 4) return '3-4';
  return '5-6';
}

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_APP_STATE;
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || !Array.isArray(parsed.children)) {
      return INITIAL_APP_STATE;
    }
    return parsed;
  } catch {
    return INITIAL_APP_STATE;
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function deleteAllAccountData(): AppState {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
  return {
    ...INITIAL_APP_STATE,
    isAuthenticated: false,
    children: [],
    activeChildId: '',
    materials: [],
    quizzes: [],
    exams: [],
  };
}

export function restoreDemoData(): AppState {
  saveAppState(INITIAL_APP_STATE);
  return INITIAL_APP_STATE;
}
