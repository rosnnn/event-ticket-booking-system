import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AdminPage } from './pages/AdminPage';
import { EventsPage } from './pages/EventsPage';
import { LoginPage } from './pages/LoginPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { RegisterPage } from './pages/RegisterPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { token } = useAuth();
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function PublicOnlyRoute({ children }: { children: React.ReactNode }) {
  const { token } = useAuth();
  if (token) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

function AuroraBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#090d16]"
    >
      {/* Multi-layered liquid aurora light bands for glass refraction */}
      <div
        className="absolute -left-1/4 -top-40 h-[44rem] w-[60rem] rotate-12 rounded-full opacity-55 blur-[130px]"
        style={{
          background:
            'radial-gradient(circle at 35% 40%, rgba(56, 189, 248, 0.35), rgba(99, 102, 241, 0.28) 45%, transparent 72%)'
        }}
      />
      <div
        className="absolute -right-1/4 top-12 h-[42rem] w-[54rem] -rotate-12 rounded-full opacity-55 blur-[135px]"
        style={{
          background:
            'radial-gradient(circle at 60% 45%, rgba(232, 121, 249, 0.28), rgba(244, 114, 182, 0.18) 45%, transparent 72%)'
        }}
      />
      <div
        className="absolute -bottom-48 left-1/4 h-[38rem] w-[52rem] rounded-full opacity-45 blur-[140px]"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(16, 185, 129, 0.22), rgba(59, 130, 246, 0.2) 50%, transparent 72%)'
        }}
      />
      {/* Subtle hairline grid for architectural depth */}
      <div
        className="absolute inset-0 opacity-[0.045]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.4) 1px, transparent 1px)',
          backgroundSize: '64px 64px'
        }}
      />
    </div>
  );
}

export function AppRoutes() {
  return (
    <div className="relative min-h-screen text-slate-100">
      <AuroraBackdrop />
      <Navbar />
      <main className="pb-16">
        <Routes>
          <Route
            path="/login"
            element={
              <PublicOnlyRoute>
                <LoginPage />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/register"
            element={
              <PublicOnlyRoute>
                <RegisterPage />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <EventsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/bookings"
            element={
              <ProtectedRoute>
                <MyBookingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <AdminPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
