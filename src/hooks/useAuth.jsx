import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]     = useState(null);
  const [token, setToken]   = useState(() => localStorage.getItem('fdm_token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = localStorage.getItem('fdm_token');
    const u = localStorage.getItem('fdm_user');
    if (t && u) {
      try { setUser(JSON.parse(u)); setToken(t); } catch {}
    }
    setLoading(false);
  }, []);

  function login(t, userData) {
    localStorage.setItem('fdm_token', t);
    localStorage.setItem('fdm_user', JSON.stringify(userData));
    setToken(t);
    setUser(userData);
  }

  function logout() {
    localStorage.removeItem('fdm_token');
    localStorage.removeItem('fdm_user');
    localStorage.removeItem('fdm_pass');
    setToken(null);
    setUser(null);
  }

  // Wrapper around fetch that auto-logs-out on 401
  const apiFetch = useCallback(async (url, opts = {}) => {
    const t = localStorage.getItem('fdm_token');
    const headers = { ...(opts.headers || {}), Authorization: `Bearer ${t}` };
    const res = await fetch(url, { ...opts, headers });
    if (res.status === 401) {
      localStorage.removeItem('fdm_token');
      localStorage.removeItem('fdm_user');
      localStorage.removeItem('fdm_pass');
      setToken(null);
      setUser(null);
      // redirect to login
      window.location.href = '/';
    }
    return res;
  }, []);

  return <AuthCtx.Provider value={{ user, token, loading, login, logout, apiFetch }}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  return useContext(AuthCtx);
}
