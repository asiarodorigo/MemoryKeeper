import { DEMO_USER_PROFILE } from '../data/demoData';
import { AuthSession } from '../types/domain';

const AUTH_STORAGE_KEY = 'memorykeeper_auth_session_v1';

export interface AuthService {
  getSession(): AuthSession;
  loginDemo(email?: string, displayName?: string): AuthSession;
  registerDemo(displayName: string, email: string): AuthSession;
  logout(): AuthSession;
}

const DEFAULT_UNAUTHENTICATED_SESSION: AuthSession = {
  isAuthenticated: false,
  userId: DEMO_USER_PROFILE.id,
  email: DEMO_USER_PROFILE.email,
  displayName: DEMO_USER_PROFILE.displayName,
  lastLoginAt: new Date().toISOString(),
};

export class LocalStorageAuthService implements AuthService {
  getSession(): AuthSession {
    try {
      const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
      if (!raw) return DEFAULT_UNAUTHENTICATED_SESSION;
      const parsed = JSON.parse(raw) as AuthSession;
      return parsed;
    } catch {
      return DEFAULT_UNAUTHENTICATED_SESSION;
    }
  }

  loginDemo(email?: string, displayName?: string): AuthSession {
    const session: AuthSession = {
      isAuthenticated: true,
      userId: DEMO_USER_PROFILE.id,
      email: email?.trim() || DEMO_USER_PROFILE.email,
      displayName: displayName?.trim() || DEMO_USER_PROFILE.displayName,
      lastLoginAt: new Date().toISOString(),
    };
    this.saveSession(session);
    return session;
  }

  registerDemo(displayName: string, email: string): AuthSession {
    const session: AuthSession = {
      isAuthenticated: true,
      userId: `usr-${Date.now()}`,
      email: email.trim() || DEMO_USER_PROFILE.email,
      displayName: displayName.trim() || DEMO_USER_PROFILE.displayName,
      lastLoginAt: new Date().toISOString(),
    };
    this.saveSession(session);
    return session;
  }

  logout(): AuthSession {
    const next: AuthSession = {
      ...DEFAULT_UNAUTHENTICATED_SESSION,
      isAuthenticated: false,
    };
    this.saveSession(next);
    return next;
  }

  private saveSession(session: AuthSession): void {
    try {
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
    } catch {
      // ignore storage errors
    }
  }
}

export const authService = new LocalStorageAuthService();
