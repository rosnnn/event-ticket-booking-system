import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await register(name, email, password);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto grid min-h-[calc(100vh-5.5rem)] max-w-6xl items-center gap-6 px-3 py-6 sm:px-6 sm:py-10 lg:grid-cols-2 lg:gap-10 lg:px-8">
      <div className="hidden space-y-6 lg:block">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1 text-xs font-semibold text-slate-200 backdrop-blur-xl">
          <Sparkles className="h-3.5 w-3.5 text-fuchsia-300" />
          Join StagePass
        </span>
        <h1 className="font-display text-4xl font-extrabold leading-tight tracking-tight text-white xl:text-5xl">
          Reserve seats in seconds with zero guesswork.
        </h1>
        <p className="max-w-lg text-base text-slate-300">
          Create your member profile to search live events by venue, date, or budget and manage all
          your digital passes in one place.
        </p>
      </div>

      <div className="liquid-glass mx-auto w-full max-w-md p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-slate-950 shadow-md">
            <UserPlus className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-white">
              Create your account
            </h2>
            <p className="text-xs text-slate-300">Start booking live events today</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="register-name" className="block text-xs font-semibold text-slate-300">
              Full name
            </label>
            <input
              id="register-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Rivera"
              className="liquid-input mt-1.5"
            />
          </div>

          <div>
            <label htmlFor="register-email" className="block text-xs font-semibold text-slate-300">
              Email address
            </label>
            <input
              id="register-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@example.com"
              className="liquid-input mt-1.5"
            />
          </div>

          <div>
            <label htmlFor="register-password" className="block text-xs font-semibold text-slate-300">
              Password
            </label>
            <input
              id="register-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="liquid-input mt-1.5"
            />
          </div>

          {error && (
            <div className="rounded-2xl border border-rose-400/30 bg-rose-500/15 px-3.5 py-2.5 text-sm text-rose-200">
              {error}
            </div>
          )}

          <button type="submit" disabled={loading} className="liquid-btn-primary w-full">
            <UserPlus className="h-4 w-4" />
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-300">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-white underline-offset-4 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
