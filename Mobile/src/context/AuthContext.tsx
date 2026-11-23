import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ApiError, setAuthToken, setUnauthorizedHandler } from '../api/client';
import { authApi } from '../api/services';
import type { User } from '../types';

const TOKEN_KEY = 'cineapp.token';

interface AuthContextValue {
  user: User | null;
  /** true enquanto lê o token salvo no aparelho na abertura do app */
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(async () => {
    setAuthToken(null);
    setUser(null);
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  }, []);

  // restaura a sessão salva no aparelho
  useEffect(() => {
    setUnauthorizedHandler(() => void logout());
    (async () => {
      try {
        const token = await SecureStore.getItemAsync(TOKEN_KEY);
        if (token) {
          setAuthToken(token);
          setUser(await authApi.me());
        }
      } catch (err) {
        // token expirado/inválido: volta para o login. Sem rede: mantém o token para tentar depois.
        if (err instanceof ApiError && err.status === 401) await logout();
        else setAuthToken(null);
      } finally {
        setLoading(false);
      }
    })();
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const login = useCallback(async (email: string, password: string) => {
    const { access_token, user } = await authApi.login(email.trim().toLowerCase(), password);
    setAuthToken(access_token);
    await SecureStore.setItemAsync(TOKEN_KEY, access_token);
    setUser(user);
  }, []);

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      await authApi.register(name.trim(), email.trim().toLowerCase(), password);
      await login(email, password);
    },
    [login],
  );

  const value = useMemo(() => ({ user, loading, login, register, logout }), [user, loading, login, register, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de <AuthProvider>');
  return ctx;
}
