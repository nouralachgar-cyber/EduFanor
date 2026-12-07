import React, { createContext, useCallback, useEffect, useRef, useState } from 'react';
import {
  apiRequest,
  clearStoredSession,
  getStoredSessionStorage,
  getStoredToken,
  setStoredToken,
  setStoredUser,
} from '../lib/api';
import { emitTifaEvent, TIFA_EVENTS } from '../lib/tifaState';

export const AuthContext = createContext();

const readStoredUser = () => {
  try {
    const storage = getStoredSessionStorage();
    const stored = storage?.getItem('edu_user');
    return stored ? JSON.parse(stored) : null;
  } catch {
    clearStoredSession();
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getStoredToken());
  const [loading, setLoading] = useState(true);
  const tokenRef = useRef(token);

  useEffect(() => {
    tokenRef.current = token;
  }, [token]);

  const persistSession = useCallback((nextUser, nextToken, remember = true) => {
    setUser(nextUser);
    setToken(nextToken || '');
    tokenRef.current = nextToken || '';
    setStoredToken(nextToken, remember);
    try {
      setStoredUser(nextUser, remember);
    } catch {
      /* Storage can be unavailable. */
    }
    // A student session was just established (login, OTP verification,
    // password-reset auto-login): TIFA greets the student happily.
    if (nextUser?.role === 'student') {
      emitTifaEvent(TIFA_EVENTS.AUTH_SUCCESS);
    }
  }, []);

  const clearSession = useCallback(() => {
    setUser(null);
    setToken('');
    tokenRef.current = '';
    clearStoredSession();
  }, []);

  useEffect(() => {
    let cancelled = false;
    const storedUser = readStoredUser();
    const storedToken = getStoredToken();

    // A user object without a token is not an authenticated session. This also
    // cleans up pending-registration data written by older app versions.
    if (!storedToken) {
      clearStoredSession();
      setLoading(false);
      return undefined;
    }

    if (storedUser) setUser(storedUser);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 8000);

    apiRequest('/auth/me', { auth: true, signal: controller.signal })
      .then((data) => {
        // Ignore a late response if the user logged out or switched sessions
        // while this request was in flight. Otherwise it could restore a
        // signed-out user from stale state.
        const currentToken = getStoredToken() || tokenRef.current;
        if (!cancelled && data?.user && currentToken === storedToken) {
          setUser(data.user);
          try {
            setStoredUser(data.user);
          } catch {
            /* Storage can be unavailable. */
          }
          // Validated restored (e.g. Remember-Me) student session.
          if (data.user.role === 'student') {
            emitTifaEvent(TIFA_EVENTS.SESSION_RESTORED);
          }
        }
      })
      .catch((error) => {
        const currentToken = getStoredToken() || tokenRef.current;
        if (!cancelled && error.status === 401 && storedToken && currentToken === storedToken) {
          clearSession();
        }
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [clearSession]);

  useEffect(() => {
    const handleUnauthorized = (event) => {
      const currentToken = getStoredToken() || tokenRef.current;
      const failedToken = event?.detail?.token;
      if (!currentToken || (failedToken && failedToken !== currentToken)) return;
      clearSession();
    };
    window.addEventListener('edu:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('edu:unauthorized', handleUnauthorized);
  }, [clearSession]);

  const login = async (email, password, remember = false) => {
    const cleanEmail = String(email || '').trim().toLowerCase();

    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: { email: cleanEmail, password },
      });
      const authenticatedUser = data?.user || data;

      // Validate response has required fields
      if (!data?.token) {
        return {
          success: false,
          code: 'MISSING_TOKEN',
          status: 0,
          message: 'Authentication response missing token',
        };
      }

      if (
        !authenticatedUser ||
        !['admin', 'student'].includes(String(authenticatedUser.role).toLowerCase())
      ) {
        return {
          success: false,
          code: 'INVALID_ROLE',
          status: 0,
          message: 'Invalid user role in authentication response',
        };
      }

      persistSession(authenticatedUser, data.token, remember);
      return { success: true, user: authenticatedUser };
    } catch (loginError) {
      return {
        success: false,
        message: loginError.message,
        code: loginError.code,
        status: loginError.status,
      };
    }
  };

  const register = async (name, email, password) => {
    const cleanEmail = String(email || '').trim().toLowerCase();

    try {
      const data = await apiRequest('/auth/register', {
        method: 'POST',
        body: { name, email: cleanEmail, password },
        // SMTP delivery happens during registration; never leave the form waiting.
        timeoutMs: 30000,
      });

      // Registration always requires OTP verification. Do not persist the
      // pending user as an authenticated session before verification.
      if (data.code === 'PENDING_REGISTRATION') {
        return { success: true, pending: true, data: data };
      }

      return {
        success: false,
        message: data.message || 'Unexpected registration response',
        code: 'INVALID_AUTH_RESPONSE',
      };
    } catch (error) {
      return { success: false, message: error.message, code: error.code, status: error.status };
    }
  };

  const updateUser = (updates) => {
    setUser((previous) => {
      if (!previous) return previous;
      const nextUser = { ...previous, ...updates };
      try {
        setStoredUser(nextUser);
      } catch {
        /* Storage can be unavailable. */
      }
      return nextUser;
    });
  };

  const refreshUser = async () => {
    if (!getStoredToken()) return null;
    try {
      const data = await apiRequest('/auth/me', { auth: true });
      if (data?.user) {
        setUser(data.user);
        try {
          setStoredUser(data.user);
        } catch {
          /* Storage can be unavailable. */
        }
      }
      return data?.user || null;
    } catch {
      return null;
    }
  };

  const logout = () => clearSession();

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        login,
        register,
        logout,
        updateUser,
        refreshUser,
        completeSession: persistSession,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
