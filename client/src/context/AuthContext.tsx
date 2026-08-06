import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Restaurant, User } from '@five-star-city/shared';
import * as api from '../services/api';
import { clearToken, getToken, setToken } from '../services/authToken';

type AuthStatus = 'loading' | 'anonymous' | 'authenticated';

interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  isAuthenticated: boolean;
  favoriteIds: Set<string>;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName: string) => Promise<void>;
  logout: () => void;
  isFavorite: (restaurantId: string) => boolean;
  toggleFavorite: (restaurant: Restaurant) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<User | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());

  const loadFavorites = useCallback(async () => {
    try {
      const favorites = await api.listFavorites();
      setFavoriteIds(new Set(favorites.map((f) => f.restaurantId)));
    } catch {
      setFavoriteIds(new Set());
    }
  }, []);

  // Restore a session on first load if a token is present.
  useEffect(() => {
    if (!getToken()) {
      setStatus('anonymous');
      return;
    }
    api
      .getMe()
      .then(async (me) => {
        setUser(me);
        setStatus('authenticated');
        await loadFavorites();
      })
      .catch(() => {
        clearToken();
        setStatus('anonymous');
      });
  }, [loadFavorites]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await api.login(email, password);
      setToken(res.token);
      setUser(res.user);
      setStatus('authenticated');
      await loadFavorites();
    },
    [loadFavorites],
  );

  const register = useCallback(async (email: string, password: string, displayName: string) => {
    const res = await api.register(email, password, displayName);
    setToken(res.token);
    setUser(res.user);
    setStatus('authenticated');
    setFavoriteIds(new Set());
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
    setFavoriteIds(new Set());
    setStatus('anonymous');
  }, []);

  const isFavorite = useCallback((id: string) => favoriteIds.has(id), [favoriteIds]);

  const toggleFavorite = useCallback(
    async (restaurant: Restaurant) => {
      const currentlyFavorite = favoriteIds.has(restaurant.id);
      // Optimistic update, rolled back on failure.
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (currentlyFavorite) next.delete(restaurant.id);
        else next.add(restaurant.id);
        return next;
      });
      try {
        if (currentlyFavorite) await api.removeFavorite(restaurant.id);
        else await api.addFavorite(restaurant, null);
      } catch {
        setFavoriteIds((prev) => {
          const next = new Set(prev);
          if (currentlyFavorite) next.add(restaurant.id);
          else next.delete(restaurant.id);
          return next;
        });
      }
    },
    [favoriteIds],
  );

  const value: AuthContextValue = {
    status,
    user,
    isAuthenticated: status === 'authenticated',
    favoriteIds,
    login,
    register,
    logout,
    isFavorite,
    toggleFavorite,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
