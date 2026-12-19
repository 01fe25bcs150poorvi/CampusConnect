
// ==========================================
// AUTH CONTEXT
// ==========================================

import {
  createContext,
  useContext,
  useEffect,
  useState
} from 'react';

import { api } from '../services/api';


// ==========================================
// CREATE AUTHENTICATION CONTEXT
// ==========================================

const Ctx = createContext();

export const useAuth = () => useContext(Ctx);


// ==========================================
// AUTHENTICATION PROVIDER
// ==========================================

export function AuthProvider({ children }) {

  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);


  // ----------------------------------------
  // CHECK EXISTING LOGIN SESSION
  // ----------------------------------------

  useEffect(() => {
    const token = localStorage.getItem('cc_token');

    if (!token) {
      setReady(true);
      return;
    }

    api('/auth/me')
      .then(setUser)
      .catch(() => {
        localStorage.removeItem('cc_token');
      })
      .finally(() => {
        setReady(true);
      });

  }, []);


  // ----------------------------------------
  // SAVE LOGIN DETAILS
  // ----------------------------------------

  const finish = (data) => {
    localStorage.setItem('cc_token', data.token);
    setUser(data.user);

    return data.user;
  };


  // ----------------------------------------
  // LOGIN FOR FOUR PORTALS
  // ----------------------------------------

  const login = (email, password, portal) => {
    return api('/auth/login', {
      method: 'POST',
      body: {
        email,
        password,
        portal
      }
    }).then(finish);
  };


  // ----------------------------------------
  // STUDENT REGISTRATION
  // ----------------------------------------

  const register = (body) => {
    return api('/auth/register', {
      method: 'POST',
      body
    }).then(finish);
  };


  // ----------------------------------------
  // LOGOUT
  // ----------------------------------------

  const logout = () => {
    localStorage.removeItem('cc_token');
    setUser(null);
  };


  // ----------------------------------------
  // PROVIDE AUTHENTICATION FUNCTIONS
  // ----------------------------------------

  return (
    <Ctx.Provider
      value={{
        user,
        ready,
        login,
        register,
        logout
      }}
    >
      {children}
    </Ctx.Provider>
  );

}
