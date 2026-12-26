'use client';

import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import { auth } from '@/lib/api';
import { isPosthogEnabled, posthog } from '@/lib/posthog';
import type { LoginResponse, RegisterRequest, User } from '@/lib/types';

interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const me = await auth.me();
      setUser(me);
      // Tie product analytics events to the signed-in user (no-op when disabled).
      if (isPosthogEnabled()) {
        posthog.identify(me.id, { email: me.email, role: me.role?.slug });
      }
    } catch {
      setUser(null);
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      refresh().finally(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
  }, [refresh]);

  const startSession = async (res: LoginResponse) => {
    localStorage.setItem('accessToken', res.accessToken);
    localStorage.setItem('refreshToken', res.refreshToken);
    await refresh();
  };

  const login = async (email: string, password: string) =>
    startSession(await auth.login(email, password));

  const register = async (data: RegisterRequest) => startSession(await auth.register(data));

  const logout = async () => {
    try {
      await auth.logout();
    } catch {
      // ignore — clear local session regardless of the server response.
    }
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    setUser(null);
    // Drop the identified user so subsequent events are anonymous (no-op when disabled).
    if (isPosthogEnabled()) {
      posthog.reset();
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, isLoading, isAuthenticated: !!user, login, register, logout, refresh }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

// ============================================================================
// Permissions — CASL-style UI gating.
//
// This is a PLACEHOLDER client-side map for hiding/showing UI. Real
// authorization is enforced by the backend. Replace `roleRules` with rules that
// match your API's roles + subjects, or fetch them from the server. The slugs
// here (`admin`, `member`) are examples only.
// ============================================================================
type Action = 'manage' | 'create' | 'read' | 'update' | 'delete';
type Subject = 'all' | 'User' | 'Settings';

const roleRules: Record<string, { action: Action | Action[]; subject: Subject }[]> = {
  admin: [{ action: 'manage', subject: 'all' }],
  member: [
    { action: 'read', subject: 'User' },
    { action: 'read', subject: 'Settings' },
  ],
};

export function usePermissions() {
  const { user } = useAuth();

  const can = useCallback(
    (action: Action, subject: Subject): boolean => {
      if (!user?.role) return false;
      const rules = roleRules[user.role.slug] || [];
      return rules.some((rule) => {
        const actions = Array.isArray(rule.action) ? rule.action : [rule.action];
        const subjectMatch = rule.subject === 'all' || rule.subject === subject;
        const actionMatch = actions.includes('manage') || actions.includes(action);
        return subjectMatch && actionMatch;
      });
    },
    [user],
  );

  return { can };
}
