
// ==========================================
// IMPORTS
// ==========================================

import { useState } from 'react';

import {
  Link,
  useNavigate
} from 'react-router-dom';

import { useAuth } from '../context/AuthContext';


// ==========================================
// AUTHENTICATION PAGE
// ==========================================

export default function Auth({ mode }) {

  // ----------------------------------------
  // AUTHENTICATION AND NAVIGATION
  // ----------------------------------------

  const { login, register } = useAuth();
  const navigate = useNavigate();


  // ----------------------------------------
  // FORM STATE
  // ----------------------------------------

  const [f, setF] = useState({
    name: '',
    email: '',
    password: '',
    department: '',
    year: 1
  });

  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);


  // ----------------------------------------
  // FORM INPUT HANDLER
  // ----------------------------------------

  const set = (key) => (e) => {
    setF({
      ...f,
      [key]: e.target.value
    });
  };


  // ----------------------------------------
  // FORM SUBMISSION
  // ----------------------------------------

  const submit = async (e) => {

    e.preventDefault();
    setErr('');


    // Validate email

    if (!/^\S+@\S+\.\S+$/.test(f.email)) {
      setErr('Enter a valid email');
      return;
    }


    // Validate registration details

    if (
      mode === 'register' &&
      (
        f.name.trim().length < 2 ||
        f.password.length < 8
      )
    ) {
      setErr(
        'Name is required and password needs 8+ characters'
      );

      return;
    }


    setBusy(true);

    try {

      let user;

      // ------------------------------------
      // REGISTER STUDENT
      // ------------------------------------

      if (mode === 'register') {

        user = await register({
          ...f,
          year: Number(f.year)
        });

      }

      // ------------------------------------
      // LOGIN THROUGH SELECTED PORTAL
      // ------------------------------------

      else {

        const portal = mode === 'login'
          ? 'student'
          : mode;

        user = await login(
          f.email,
          f.password,
          portal
        );

      }


      // ------------------------------------
      // REDIRECT BASED ON USER ROLE
      // ------------------------------------

      const destinations = {
        student: '/app',
        club: '/app/club',
        mentor: '/app/mentor',
        admin: '/app/admin'
      };

      navigate(
        destinations[user.role] || '/'
      );

    } catch (error) {

      setErr(error.message);

    } finally {

      setBusy(false);

    }

  };


  // ----------------------------------------
  // PAGE TITLES
  // ----------------------------------------

  const titles = {
    login: 'Welcome back',
    admin: 'Admin sign in',
    club: 'Club representative sign in',
    mentor: 'Mentor sign in',
    register: 'Create your account'
  };

  const title = titles[mode] || 'Sign in';


  // ========================================
  // PAGE INTERFACE
  // ========================================

  return (

    <div className="center">

      <form
        className="card authbox"
        onSubmit={submit}
      >

        {/* BRAND */}

        <Link
          to="/"
          className="brand"
        >
          <span className="logo">∞</span>
          CampusConnect
        </Link>


        {/* PAGE TITLE */}

        <h2>{title}</h2>


        {/* REGISTRATION FIELDS */}

        {mode === 'register' && (

          <>

            <input
              placeholder="Full name"
              value={f.name}
              onChange={set('name')}
              required
            />


            <div className="row gap">

              <input
                placeholder="Department"
                value={f.department}
                onChange={set('department')}
              />

              <input
                type="number"
                min="1"
                max="6"
                value={f.year}
                onChange={set('year')}
                title="Year"
              />

            </div>

          </>

        )}


        {/* EMAIL FIELD */}

        <input
          type="email"
          placeholder="College email"
          value={f.email}
          onChange={set('email')}
          required
        />


        {/* PASSWORD FIELD */}

        <input
          type="password"
          placeholder="Password"
          value={f.password}
          onChange={set('password')}
          required
        />


        {/* ERROR MESSAGE */}

        {err && (
          <p className="err">{err}</p>
        )}


        {/* SUBMIT BUTTON */}

        <button
          className="btn"
          disabled={busy}
        >

          {busy
            ? 'Please wait…'
            : mode === 'register'
              ? 'Create account'
              : 'Sign in'
          }

        </button>


        {/* LOGIN / REGISTRATION LINK */}

        <p className="muted small">

          {mode === 'register' ? (

            <>
              Have an account?{' '}
              <Link to="/login">Sign in</Link>
            </>

          ) : (

            <>
              New here?{' '}
              <Link to="/register">Join now</Link>
            </>

          )}

        </p>

      </form>

    </div>

  );

}
