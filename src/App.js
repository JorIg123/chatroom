import './App.css';
import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import StartPage from './Componets/StartPage';
import ChatManager from './Componets/ChatManager';
import UserProfile from './UserProfile/UserProfile';
import { authFirebase } from './connections/ConnFirestore';
import SplashScreen from './SplashScreen/SplashScreen';

function App() {
  // Estado global de usuario para pasar a UserProfile
  const [user, setUser] = useState(null);
  // Splash screen visibility with fade and configurable delay
  const [showSplash, setShowSplash] = useState(true);
  const [hideSplash, setHideSplash] = useState(false);
  const [zoomSplash, setZoomSplash] = useState(false);
  const splashMsBase = parseInt(process.env.REACT_APP_SPLASH_MS || '4000', 10);
  const splashMs = splashMsBase + 1000; // extend by 1s as requested
  const splashFadeMs = parseInt(process.env.REACT_APP_SPLASH_FADE_MS || '3000', 10);

  useEffect(() => {
    const zoomStartAt = 3000; // start zoom-out at 3s
    const zoomTimer = setTimeout(() => setZoomSplash(true), Math.max(0, Math.min(zoomStartAt, splashMs)));
    const start = setTimeout(() => setHideSplash(true), splashMs);
    const end = setTimeout(() => setShowSplash(false), splashMs + splashFadeMs);
    return () => {
      clearTimeout(zoomTimer);
      clearTimeout(start);
      clearTimeout(end);
    };
  }, [splashMs, splashFadeMs]);

  // Handler de cambio de contraseña (debe implementarse con lógica real)
  const handleChangePassword = async (newPassword) => {
    try {
      const { updatePassword } = await import('firebase/auth');
      // user debe ser el usuario autenticado actual
      if (!user) throw new Error('No hay usuario autenticado');
      // authFirebase.currentUser es el usuario actual de Firebase Auth
      await updatePassword(authFirebase.currentUser, newPassword);
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(error);
    }
  };

  // Si user es null pero hay usuario autenticado y se navega a /profile, obtener datos de Firebase Auth o del location.state
  const [profileUser, setProfileUser] = useState(null);
  useEffect(() => {
    // Detectar navegación a /profile y location.state
    const path = window.location.pathname;
    if (path === '/profile') {
      // Si hay usuario global, usarlo
      if (user) {
        setProfileUser(user);
      } else {
        // Intentar obtener del location.state
        const navState = window.history.state && window.history.state.usr && window.history.state.usr.state;
        if (navState && navState.user) {
          setProfileUser(navState.user);
        } else if (authFirebase.currentUser) {
          // Fallback: obtener de Firebase Auth
          setProfileUser({
            uid: authFirebase.currentUser.uid,
            userName: authFirebase.currentUser.displayName || '',
            email: authFirebase.currentUser.email,
            UrlAvatar: authFirebase.currentUser.photoURL || ''
          });
        } else {
          setProfileUser(null);
        }
      }
    }
  }, [user]);

  return (
    <div className="App">
      {showSplash ? (
        <SplashScreen hide={hideSplash} fadeMs={splashFadeMs} zoom={zoomSplash} />
      ) : (
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<StartPage setUser={setUser} />} />
            <Route path="/chat" element={<ChatManager />} />
            <Route path="/profile" element={<UserProfile user={profileUser} onChangePassword={handleChangePassword} />} />
          </Routes>
        </BrowserRouter>
      )}
    </div>
  );
}

export default App;
