
// ==========================================
// REACT IMPORTS
// ==========================================

import React from 'react';
import ReactDOM from 'react-dom/client';

// ==========================================
// ROUTING
// ==========================================

import { BrowserRouter } from 'react-router-dom';

// ==========================================
// APPLICATION COMPONENTS
// ==========================================

import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';

// ==========================================
// GLOBAL STYLESHEET
// ==========================================

import './styles/main.css';

// ==========================================
// RENDER APPLICATION
// ==========================================

ReactDOM.createRoot(
  document.getElementById('root')
).render(
  <BrowserRouter>
    <AuthProvider>
      <App />
    </AuthProvider>
  </BrowserRouter>
);
