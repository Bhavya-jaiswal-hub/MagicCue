import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import * as authApi from '../api/auth.api.js';

export const AuthContext = createContext(null);

/**
 * Provides authenticated user, subscription, and usage state hydrated from HttpOnly cookie session.
 */
export function AuthProvider({ children }) {
  const [session, setSession] = useState({
    user: null,
    subscription: null,
    usage: null,
  });
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const data = await authApi.getCurrentUser();
      setSession({
        user: data?.user || null,
        subscription: data?.subscription || null,
        usage: data?.usage || null,
      });
      return data;
    } catch {
      setSession({
        user: null,
        subscription: null,
        usage: null,
      });
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const loginWithGoogle = useCallback(async (idToken) => {
    const data = await authApi.googleLogin(idToken);
    setSession({
      user: data?.user || null,
      subscription: data?.subscription || null,
      usage: data?.usage || null,
    });
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logoutUser();
    } finally {
      setSession({
        user: null,
        subscription: null,
        usage: null,
      });
    }
  }, []);

  const value = useMemo(
    () => ({
      user: session.user,
      subscription: session.subscription,
      usage: session.usage,
      loading,
      isAuthenticated: Boolean(session.user),
      loginWithGoogle,
      logout,
      refreshSession,
    }),
    [session, loading, loginWithGoogle, logout, refreshSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
