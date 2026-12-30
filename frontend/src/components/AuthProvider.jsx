import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';
import { AuthContext } from '../lib/auth';
import { clearSession, readUser, saveSession, SESSION_EXPIRED_EVENT } from '../lib/session';
import { writeTab } from '../lib/storage';

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readUser);
  const [expired, setExpired] = useState(false);

  const enter = useCallback((session) => {
    saveSession(session);
    setUser(readUser());
    setExpired(false);
  }, []);

  const logout = useCallback(() => {
    clearSession();
    writeTab('course', null);
    writeTab('quiz', null);
    setUser(null);
    setExpired(false);
  }, []);

  useEffect(() => {
    const onExpired = () => {
      clearSession();
      setUser(null);
      setExpired(true);
    };
    // Logging in or out in one tab updates the others.
    const onStorage = () => setUser(readUser());
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const value = useMemo(() => ({
    user,
    expired,
    logout,
    login: async (body) => enter(await api.login(body)),
    signup: async (body) => enter(await api.signup(body))
  }), [user, expired, enter, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthProvider;
