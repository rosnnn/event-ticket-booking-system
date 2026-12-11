import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, LogIn, MapPin, ShieldCheck, Sparkles, User as UserIcon } from 'lucide-react';
import { PassIcon } from '../components/PassIcon';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
  };

  return (
    <div className="mx-auto grid min-h-[calc(100vh-5.5rem)] max-w-6xl items-center gap-6 px-3 py-6 sm:px-6 sm:py-10 lg:grid-cols-2 lg:gap-10 lg:px-8">
      {/* Left Editorial Pass Showcase */}
      <div className="hidden space-y-6 lg:block">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1 text-xs font-semibold text-slate-200 backdrop-blur-xl">
          <Sparkles className="h-3.5 w-3.5 text-sky-300" />
          Curated Live Experiences
        </span>

        <h1 className="font-display text-4xl font-extrabold leading-tight tracking-tight text-white xl:text-5xl">
          Your front-row pass to concerts, conferences &amp; live sports.
        </h1>

        <p className="max-w-lg text-base text-slate-300">
          Instant seat confirmation, transparent pricing locked at booking time, and effortless
          self-serve cancellations.
        </p>

        {/* Floating Sample Liquid-Glass Ticket Preview */}
        <div className="ticket-glass max-w-sm">
          <div className="bg-gradient-to-r from-fuchsia-600/45 via-rose-500/30 to-amber-500/30 p-4">
            <div className="flex items-center justify-between">
              <span className="rounded-full border border-white/25 bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                Concert
              </span>
              <span className="font-mono text-xs text-white/80">CON-2026-01</span>
            </div>
            <div className="font-display mt-3 text-lg font-bold text-white">
              Midnight Neon Symphony
            </div>
          </div>
          <div className="p-4 text-xs text-slate-300">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                Grand Civic Amphitheatre
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                8:00 PM
              </span>
            </div>
            <div className="ticket-seam" />
            <div className="flex items-center justify-between">
              <span className="font-display text-base font-extrabold text-white">$79.00</span>
              <span className="rounded-full border border-emerald-300/30 bg-emerald-500/15 px-2.5 py-0.5 font-semibold text-emerald-200">
                140 seats left
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Glass Auth Card */}
      <div className="liquid-glass mx-auto w-full max-w-md p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-white/10 p-1.5 shadow-md backdrop-blur-md">
            <PassIcon className="h-9 w-9" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-white">
              Welcome back
            </h2>
            <p className="text-xs text-slate-300">Sign in to access your StagePass account</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold text-slate-300">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="liquid-input mt-1.5"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-semibold text-slate-300">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="liquid-input mt-1.5"
            />
          </div>

          {error && (
            <div className="rounded-2xl border border-rose-400/30 bg-rose-500/15 px-3.5 py-2.5 text-sm text-rose-200">
              {error}
            </div>
          )}

          <button type="submit" disabled={loading} className="liquid-btn-primary w-full">
            <LogIn className="h-4 w-4" />
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 border-t border-white/10 pt-5">
          <p className="text-center text-[11px] font-semibold uppercase tracking-widest text-slate-400">
            Quick Demo Fill
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => fillDemo('user@eventbook.com', 'User@123')}
              className="liquid-btn-ghost py-2 text-xs"
            >
              <UserIcon className="h-3.5 w-3.5 text-sky-300" />
              Demo User
            </button>
            <button
              type="button"
              onClick={() => fillDemo('admin@eventbook.com', 'Admin@123')}
              className="liquid-btn-ghost py-2 text-xs"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
              Demo Admin
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-slate-300">
          New to StagePass?{' '}
          <Link to="/register" className="font-semibold text-white underline-offset-4 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
