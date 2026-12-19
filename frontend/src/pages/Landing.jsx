
// ==========================================
// IMPORTS
// ==========================================

import { useState } from 'react';

import {
  Link,
  useNavigate
} from 'react-router-dom';

import { useAuth } from '../context/AuthContext';
import { Badge } from '../components/UI';


// ==========================================
// LANDING PAGE FEATURES
// ==========================================

const feats = [
  [
    '🎓',
    'A dashboard that knows your semester',
    'See your clubs, study groups, mentor chats and campus alerts the moment you sign in.',
    'wide lavbg'
  ],
  [
    '🎭',
    'Clubs and communities',
    'Browse by interest, then join in one tap.'
  ],
  [
    '📚',
    'Study partner finder',
    'Match by subject, goal and study style.'
  ],
  [
    '🧭',
    'Peer mentorship',
    'Ask seniors who walked your path.'
  ],
  [
    '🩺',
    'Support directory',
    'Academic, medical and counselling help with timings and contacts.'
  ],
  [
    '🔒',
    'Anonymous feedback',
    'Share concerns without your name attached.'
  ],
  [
    '🛠️',
    'Admin tools that keep it healthy',
    'Admins manage users, resources and feedback from one dashboard.',
    'wide lavbg'
  ]
];


// ==========================================
// LANDING PAGE COMPONENT
// ==========================================

export default function Landing() {

  // ----------------------------------------
  // AUTHENTICATION AND NAVIGATION
  // ----------------------------------------

  const { login, user } = useAuth();
  const navigate = useNavigate();


  // ----------------------------------------
  // LOGIN FORM STATE
  // ----------------------------------------

  const [f, setF] = useState({
    email: '',
    password: ''
  });

  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);


  // ----------------------------------------
  // SCROLL TO PAGE SECTION
  // ----------------------------------------

  const go = (id) => {
    document
      .getElementById(id)
      ?.scrollIntoView({
        behavior: 'smooth'
      });
  };


  // ----------------------------------------
  // LOGIN HANDLER
  // ----------------------------------------

  const submit = async (e) => {

    e.preventDefault();

    setBusy(true);
    setErr('');

    try {

      // Quick login is for students

      const loggedInUser = await login(
        f.email,
        f.password,
        'student'
      );

      navigate(
        loggedInUser.role === 'admin'
          ? '/app/admin'
          : loggedInUser.role === 'club'
            ? '/app/club'
            : loggedInUser.role === 'mentor'
              ? '/app/mentor'
              : '/app'
      );

    } catch (error) {

      setErr(error.message);

    } finally {

      setBusy(false);

    }

  };


  // ========================================
  // PAGE INTERFACE
  // ========================================

  return (

    <div>

      {/* ================================== */}
      {/* HEADER / NAVIGATION */}
      {/* ================================== */}

      <header className="topbar">

        <div className="wrap row between">

          <div className="brand">
            <span className="logo">∞</span>
            CampusConnect
          </div>


          <nav className="row gap tabs">

            <a onClick={() => go('features')}>
              Features
            </a>

            <a onClick={() => go('try')}>
              Try the app
            </a>

            <Link to="/login">
              Sign in
            </Link>

          </nav>


          <Link
            className="btn sm"
            to="/register"
          >
            Join now
          </Link>

        </div>

      </header>


      {/* ================================== */}
      {/* HERO SECTION */}
      {/* ================================== */}

      <section className="wrap hero">

        <div>

          <h1>
            Find your people on{' '}
            <span className="hl">campus</span>.
          </h1>


          <p className="lead">
            Clubs, study partners, senior mentors and support
            services, all in one place. And a safe way to
            speak up when you need to.
          </p>


          <div className="row gap">

            <Link
              className="btn"
              to="/register"
            >
              Create your account
            </Link>


            <button
              className="btn ghost"
              onClick={() => user ? navigate('/app') : go('try')}
            >
              Explore the app
            </button>

          </div>


          {/* QUICK STUDENT LOGIN */}

          <form
            className="card mini"
            onSubmit={submit}
          >

            <div className="row gap">

              <input
                type="email"
                placeholder="College email"
                required
                value={f.email}
                onChange={(e) => {
                  setF({
                    ...f,
                    email: e.target.value
                  });
                }}
              />


              <input
                type="password"
                placeholder="Password"
                required
                value={f.password}
                onChange={(e) => {
                  setF({
                    ...f,
                    password: e.target.value
                  });
                }}
              />

            </div>


            {err && (
              <p className="err">{err}</p>
            )}


            <button
              className="btn sm"
              disabled={busy}
            >
              {busy ? 'Signing in…' : 'Sign in'}
            </button>

          </form>

        </div>


        {/* FLOATING FEATURE CARDS */}

        <div className="floats">

          <div className="fc c1">

            <Badge c="lav">Club</Badge>

            <b>Robotics Society</b>

            <small>
              Open build night, Friday 6 PM
            </small>

          </div>


          <div className="fc c2">

            <Badge c="grn">Study partner</Badge>

            <b>DSA revision, 2 seats left</b>

            <small>
              Evenings, library group room
            </small>

          </div>


          <div className="fc c3 yel">

            <Badge c="dark">Mentor</Badge>

            <b>"Ask me about placements."</b>

            <small>
              Final-year CSE, 4 slots this week
            </small>

          </div>


          <div className="fc c4">

            <Badge c="pink">Anonymous</Badge>

            <b>Lab timings are too short</b>

            <small>
              Posted without a name, 18 students agree
            </small>

          </div>

        </div>

      </section>


      {/* ================================== */}
      {/* FEATURES SECTION */}
      {/* ================================== */}

      <section
        id="features"
        className="wrap"
      >

        <h2>
          Everything a student needs, one login away
        </h2>

        <p className="muted">
          No more hunting through notice boards,
          group chats and spreadsheets.
        </p>


        <div className="grid3">

          {feats.map(([icon, title, description, style]) => (

            <div
              key={title}
              className={'card feat ' + (style || '')}
            >

              <div className="ico">
                {icon}
              </div>

              <h3>{title}</h3>

              <p>{description}</p>

            </div>

          ))}

        </div>

      </section>


      {/* ================================== */}
      {/* TRY THE APPLICATION */}
      {/* ================================== */}

      <section
        id="try"
        className="wrap"
      >

        <h2>Take it for a spin</h2>

        <p className="muted">
          Choose your portal to access the appropriate dashboard.
        </p>


        <div className="row gap">

          <Link
            className="btn"
            to="/login"
          >
            Student sign in
          </Link>


          <Link
            className="btn ghost"
            to="/club-login"
          >
            Club representative
          </Link>


          <Link
            className="btn ghost"
            to="/mentor-login"
          >
            Mentor sign in
          </Link>


          <Link
            className="btn ghost"
            to="/admin-login"
          >
            Admin sign in
          </Link>

        </div>

      </section>


      {/* ================================== */}
      {/* FOOTER */}
      {/* ================================== */}

      <footer className="wrap muted foot">

        Supports SDG 3 (Good Health),
        SDG 4 (Quality Education) and
        SDG 10 (Reduced Inequalities).

      </footer>

    </div>

  );

}
