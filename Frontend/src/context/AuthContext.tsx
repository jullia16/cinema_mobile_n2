import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { tokenStorage, UNAUTHORIZED_EVENT } from '../api/client';
import { authApi } from '../api/services';

interface AuthState {
  email: string | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

/** Lê o e-mail do payload do JWT, descartando tokens expirados. */
function decodeToken(token: string | null): string | null {
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (payload.exp && payload.exp * 1000 < Date.now()) return null;
    return payload.email ?? null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [email, setEmail] = useState<string | null>(() => {
    const e = decodeToken(tokenStorage.get());
    if (!e) tokenStorage.clear();
    return e;
  });

  const logout = useCallback(() => {
    tokenStorage.clear();
    setEmail(null);
  }, []);

  const login = useCallback(async (mail: string, password: string) => {
    const { access_token } = await authApi.login(mail, password);
    tokenStorage.set(access_token);
    setEmail(decodeToken(access_token) ?? mail);
  }, []);

  useEffect(() => {
    window.addEventListener(UNAUTHORIZED_EVENT, logout);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, logout);
  }, [logout]);

  const value = useMemo(
    () => ({ email, isAuthenticated: email !== null, login, logout }),
    [email, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de <AuthProvider>');
  return ctx;
}
