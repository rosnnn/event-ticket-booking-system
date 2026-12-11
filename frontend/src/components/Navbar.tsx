import { Calendar, LogOut, ShieldCheck } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PassIcon } from './PassIcon';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 text-xs font-medium transition sm:flex-initial sm:px-4 sm:py-1.5 sm:text-sm ${
      isActive
        ? 'bg-white text-slate-950 shadow-sm'
        : 'text-slate-300 hover:bg-white/10 hover:text-white'
    }`;

  return (
    <header className="sticky top-2 z-30 mx-auto max-w-7xl px-3 sm:top-3 sm:px-6 lg:px-8">
      <div className="liquid-glass flex flex-wrap items-center justify-between gap-2.5 rounded-2xl px-3.5 py-2.5 sm:rounded-full sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 p-1 shadow-md backdrop-blur-md sm:h-10 sm:w-10">
            <PassIcon className="h-6 w-6 sm:h-7 sm:w-7" />
          </div>
          <span className="font-display text-base font-extrabold tracking-tight text-white sm:text-lg">
            StagePass
          </span>
        </Link>

        {user && (
          <nav className="order-3 flex w-full items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1 md:order-none md:w-auto">
            <NavLink to="/" end className={navLinkClass}>
              <Calendar className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              Events
            </NavLink>
            <NavLink to="/bookings" className={navLinkClass}>
              <PassIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              My Bookings
            </NavLink>
            {user.role === 'admin' && (
              <NavLink to="/admin" className={navLinkClass}>
                <ShieldCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                Admin
              </NavLink>
            )}
          </nav>
        )}

        {user && (
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/10 text-xs font-bold text-white">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div className="hidden text-left leading-tight sm:block">
                <div className="text-xs font-semibold text-white">{user.name}</div>
                <div className="text-[11px] text-slate-400">
                  {user.role === 'admin' ? 'Administrator' : 'Member'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="liquid-btn-ghost min-h-[36px] rounded-full px-3 py-1.5 text-xs"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
