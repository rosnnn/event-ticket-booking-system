import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, MapPin, Ticket, XCircle } from 'lucide-react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { BookingItem } from '../types';
import { formatCurrency, formatDateTime, getCategoryBadgeClass } from '../utils/format';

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
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            View your ticket reservations and cancel upcoming bookings before event start time.
          </p>
        </div>
        <Link to="/" className="glass-btn-secondary">
          Browse Events
        </Link>
      </div>

      {toast && (
        <div className="mt-5 flex items-center gap-2 rounded-2xl border border-emerald-400/30 bg-emerald-500/15 px-4 py-3 text-sm font-medium text-emerald-200 backdrop-blur-xl">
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
              <div key={n} className="glass-panel h-32 animate-pulse" />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <div className="glass-panel flex flex-col items-center justify-center py-16 text-center">
            <Ticket className="h-10 w-10 text-slate-400" />
            <h2 className="mt-3 text-lg font-bold text-white">No bookings yet</h2>
            <p className="mt-1 text-sm text-slate-300">
              Reserve tickets from the events dashboard to see them here.
            </p>
            <Link to="/" className="glass-btn-primary mt-5">
              Explore Events
            </Link>
          </div>
        ) : (
          bookings.map((booking) => {
            const cancellable = canCancelBooking(booking);
            return (
              <article
                key={booking.id}
                className="glass-card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${getCategoryBadgeClass(
                        booking.event.category
                      )}`}
                    >
                      {booking.event.category}
                    </span>
                    <span className="rounded-lg border border-white/10 bg-white/[0.06] px-2 py-0.5 font-mono text-xs font-medium text-slate-300">
                      {booking.event.eventCode}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        booking.status === 'confirmed'
                          ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-200'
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

                  <h2 className="text-lg font-bold text-white">{booking.event.name}</h2>

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-slate-300">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-cyan-300/75" />
                      {booking.event.venue}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-violet-300/75" />
                      {formatDateTime(booking.event.dateTime)}
                    </span>
                  </div>

                  <p className="text-xs text-slate-400">
                    Booked on {formatDateTime(booking.bookedAt)} &middot; Booking #{booking.id}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-5 border-t border-white/10 pt-4 sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <div className="text-xs font-medium text-slate-400">
                      {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                    </div>
                    <div className="text-xl font-extrabold text-white">
                      {formatCurrency(booking.totalPrice)}
                    </div>
                  </div>

                  {cancellable && (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking.id)}
                      className="rounded-xl border border-rose-400/30 bg-rose-500/15 px-4 py-2 text-sm font-semibold text-rose-200 transition hover:bg-rose-500/25 disabled:opacity-60"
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
