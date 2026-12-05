import type {
  AuthSession,
  StudentProfile,
  TopicSession,
} from '../types/platform';

const AUTH_STORAGE_KEY = 'mindmate.auth.v1';
const PROFILE_STORAGE_KEY = 'mindmate.profile.v1';
const SESSIONS_STORAGE_KEY = 'mindmate.sessions.v1';

export const DEFAULT_SAMPLE_PROFILE: StudentProfile = {
  id: 'student-aarav-mehta',
  fullName: 'Aarav Mehta',
  email: 'aarav.mehta@example.edu',
  phone: '',
  educationCategory: 'College student',
  institutionName: 'National Institute of Engineering',
  degreeProgram: 'B.Tech Computer Science',
  branchSpecialization: 'Systems & Algorithms',
  yearSemester: 'Year 2 · Semester 4',
  interests: [
    'Data Structures & Algorithms',
    'Java',
    'Python',
    'Operating Systems',
    'DBMS',
  ],
  preferredLevel: 'Intermediate',
  authMode: 'demo_local',
  createdAt: '2026-12-01T09:00:00.000Z',
  updatedAt: '2026-12-05T09:00:00.000Z',
};

function safeRead<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues in restricted browsers
  }
}

function safeRemove(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Local persistence adapter.
 * Structured behind simple read/write methods so a backend API can replace
 * localStorage cleanly without changing UI components.
 */
export const storageService = {
  getAuthSession(): AuthSession | null {
    return safeRead<AuthSession>(AUTH_STORAGE_KEY);
  },

  saveAuthSession(session: AuthSession): void {
    safeWrite(AUTH_STORAGE_KEY, session);
  },

  clearAuthSession(): void {
    safeRemove(AUTH_STORAGE_KEY);
  },

  getProfile(): StudentProfile | null {
    return safeRead<StudentProfile>(PROFILE_STORAGE_KEY);
  },

  saveProfile(profile: StudentProfile): void {
    safeWrite(PROFILE_STORAGE_KEY, profile);
  },

  clearProfile(): void {
    safeRemove(PROFILE_STORAGE_KEY);
  },

  getSessions(): TopicSession[] {
    return safeRead<TopicSession[]>(SESSIONS_STORAGE_KEY) ?? [];
  },

  saveSessions(sessions: TopicSession[]): void {
    safeWrite(SESSIONS_STORAGE_KEY, sessions);
  },
};
