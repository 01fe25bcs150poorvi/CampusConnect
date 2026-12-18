import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
const Ctx = createContext();
export const useAuth = () => useContext(Ctx);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null), [ready, setReady] = useState(false);
  useEffect(() => { if (!localStorage.getItem('cc_token')) return setReady(true); api('/auth/me').then(setUser).catch(() => localStorage.removeItem('cc_token')).finally(() => setReady(true)); }, []);
  const finish = d => { localStorage.setItem('cc_token', d.token); setUser(d.user); return d.user; };
  const login = (email, password, asAdmin) => api('/auth/login', { method: 'POST', body: { email, password, asAdmin } }).then(finish);
  const register = body => api('/auth/register', { method: 'POST', body }).then(finish);
  const logout = () => { localStorage.removeItem('cc_token'); setUser(null); };
  return <Ctx.Provider value={{ user, ready, login, register, logout }}>{children}</Ctx.Provider>;
}
