import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, MapPin, XCircle } from 'lucide-react';
import { apiClient } from '../api/client';
import { PassIcon } from '../components/PassIcon';
import { useAuth } from '../context/AuthContext';
import { BookingItem } from '../types';
import {
  formatCurrency,
  formatDateParts,
  formatDateTime,
  getCategoryTheme
} from '../utils/format';

export function MyBookingsPage() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.getMyBookings(token);
      setBookings(res.bookings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load your bookings.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleCancel = async (bookingId: number) => {
    if (!token) return;
    setCancellingId(bookingId);
    setError(null);
    try {
      await apiClient.cancelBooking(token, bookingId);
      setToast('Booking cancelled and seats returned to event availability.');
      await loadBookings();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel booking.');
    } finally {
      setCancellingId(null);
    }
  };

  const canCancelBooking = (booking: BookingItem): boolean => {
    return booking.status === 'confirmed' && Date.parse(booking.event.dateTime) > Date.now();
  };

  return (
    <div className="mx-auto max-w-5xl px-3 pt-5 sm:px-6 sm:pt-8 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            My Passes
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            Digital tickets for your reservations. Upcoming bookings can be cancelled before start
            time.
          </p>
        </div>
        <Link to="/" className="liquid-btn-ghost">
          Browse Events
        </Link>
      </div>

      {toast && (
        <div className="mt-5 flex items-center gap-2 rounded-2xl border border-emerald-300/30 bg-emerald-500/15 px-4 py-3 text-sm font-medium text-emerald-200 backdrop-blur-xl">
          <CheckCircle2 className="h-5 w-5 text-emerald-300" />
          <span>{toast}</span>
        </div>
      )}

      {error && (
        <div className="mt-5 rounded-2xl border border-rose-400/30 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      <div className="mt-6 space-y-4">
        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((n) => (
              <div key={n} className="liquid-glass h-36 animate-pulse" />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <div className="liquid-glass flex flex-col items-center justify-center py-16 text-center">
            <PassIcon className="h-16 w-16" />
            <h2 className="font-display mt-3 text-lg font-bold text-white">No passes yet</h2>
            <p className="mt-1 text-sm text-slate-300">
              Reserve tickets from the events dashboard to see your digital passes here.
            </p>
            <Link to="/" className="liquid-btn-primary mt-5">
              Explore Events
            </Link>
          </div>
        ) : (
          bookings.map((booking) => {
            const cancellable = canCancelBooking(booking);
            const theme = getCategoryTheme(booking.event.category);
            const { month, day, time } = formatDateParts(booking.event.dateTime);

            return (
              <article
                key={booking.id}
                className="ticket-glass flex flex-col overflow-hidden sm:flex-row"
              >
                {/* Left Date & Category Accent Block */}
                <div
                  className={`flex shrink-0 flex-row items-center justify-between gap-3 bg-gradient-to-br ${theme.artwork} p-5 sm:w-32 sm:flex-col sm:justify-center sm:text-center`}
                >
                  <div>
                    <div className="text-[11px] font-bold tracking-widest text-slate-200">
                      {month}
                    </div>
                    <div className="font-display text-3xl font-extrabold leading-none text-white">
                      {day}
                    </div>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize backdrop-blur-md ${theme.badge}`}
                  >
                    {booking.event.category}
                  </span>
                </div>

                {/* Middle Pass Info */}
                <div className="flex min-w-0 flex-1 flex-col justify-center space-y-2 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg border border-white/10 bg-white/[0.06] px-2 py-0.5 font-mono text-xs text-slate-300">
                      {booking.event.eventCode}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        booking.status === 'confirmed'
                          ? 'border-emerald-300/30 bg-emerald-500/15 text-emerald-200'
                          : 'border-white/15 bg-white/10 text-slate-300'
                      }`}
                    >
                      {booking.status === 'confirmed' ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5" />
                      )}
                      {booking.status}
                    </span>
                  </div>

                  <h2 className="font-display text-xl font-bold text-white">
                    {booking.event.name}
                  </h2>

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-slate-300">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-slate-400" />
                      {booking.event.venue}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-slate-400" />
                      {time}
                    </span>
                  </div>

                  <p className="text-xs text-slate-400">
                    Booked {formatDateTime(booking.bookedAt)} &middot; Pass #{booking.id}
                  </p>
                </div>

                {/* Right Stub Summary & Action */}
                <div className="flex flex-row items-center justify-between gap-4 border-t border-dashed border-white/15 bg-white/[0.03] p-5 sm:w-52 sm:flex-col sm:items-end sm:justify-center sm:border-l sm:border-t-0">
                  <div className="text-left sm:text-right">
                    <div className="text-xs font-medium text-slate-400">
                      {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                    </div>
                    <div className="font-display text-2xl font-extrabold text-white">
                      {formatCurrency(booking.totalPrice)}
                    </div>
                  </div>

                  {cancellable && (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking.id)}
                      className="rounded-xl border border-rose-400/30 bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25 disabled:opacity-60"
                    >
                      {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                    </button>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
