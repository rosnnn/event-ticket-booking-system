import React, { useCallback, useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, RotateCcw, Search, Sparkles } from 'lucide-react';
import { apiClient } from '../api/client';
import { BookingModal } from '../components/BookingModal';
import { EventCard } from '../components/EventCard';
import { useAuth } from '../context/AuthContext';
import { EventItem, EventSearchParams } from '../types';

const INITIAL_FILTERS: EventSearchParams = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: ''
};

export function EventsPage() {
  const { token } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventSearchParams>(INITIAL_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const loadAllEvents = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.getEvents(token);
      setEvents(res.events);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load upcoming events.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadAllEvents();
  }, [loadAllEvents]);

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const hasAnyFilter = Object.values(filters).some((v) => v && v.trim() !== '');
      const res = hasAnyFilter
        ? await apiClient.searchEvents(token, filters)
        : await apiClient.getEvents(token);
      setEvents(res.events);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to search events.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetFilters = async () => {
    setFilters(INITIAL_FILTERS);
    await loadAllEvents();
  };

  const handleBookConfirm = async (eventId: number, tickets: number) => {
    if (!token) return;
    await apiClient.bookTickets(token, eventId, tickets);
    const bookedName = selectedEvent?.name ?? 'Event';
    setSelectedEvent(null);
    setToast(`Successfully booked ${tickets} ticket${tickets > 1 ? 's' : ''} for ${bookedName}!`);
    await loadAllEvents();
  };

  const totalSeatsRemaining = events.reduce((sum, evt) => sum + evt.seatsAvailable, 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Liquid Glass Hero Banner */}
      <section className="glass-panel relative overflow-hidden p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-400/15 px-3 py-1 text-xs font-semibold text-cyan-200">
              <Sparkles className="h-3.5 w-3.5" />
              Live Upcoming Events
            </span>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Discover &amp; Book Unforgettable Experiences
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300 sm:text-base">
              Browse concerts, conferences, sports matches, and theatre performances with real-time
              seat availability.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <div className="rounded-2xl border border-white/15 bg-white/[0.06] px-5 py-3.5 backdrop-blur-xl">
              <div className="text-xs font-medium text-cyan-200/80">Upcoming Events</div>
              <div className="mt-1 text-2xl font-extrabold text-white">{events.length}</div>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/[0.06] px-5 py-3.5 backdrop-blur-xl">
              <div className="text-xs font-medium text-violet-200/80">Seats Available</div>
              <div className="mt-1 text-2xl font-extrabold text-white">{totalSeatsRemaining}</div>
            </div>
          </div>
        </div>
      </section>

      {toast && (
        <div className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-500/15 px-4 py-3 text-sm font-medium text-emerald-200 backdrop-blur-xl">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-300" />
            <span>{toast}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-xs font-semibold text-emerald-200 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Search & Filters */}
      <form onSubmit={handleSearchSubmit} className="glass-panel mt-6 p-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="filter-name" className="block text-xs font-semibold text-slate-300">
              Event Name
            </label>
            <input
              id="filter-name"
              type="text"
              placeholder="e.g. Symphony, AI..."
              value={filters.name}
              onChange={(e) => setFilters({ ...filters, name: e.target.value })}
              className="glass-input mt-1.5 py-2"
            />
          </div>

          <div>
            <label htmlFor="filter-venue" className="block text-xs font-semibold text-slate-300">
              Venue
            </label>
            <input
              id="filter-venue"
              type="text"
              placeholder="e.g. Arena, Hall..."
              value={filters.venue}
              onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
              className="glass-input mt-1.5 py-2"
            />
          </div>

          <div>
            <label htmlFor="filter-category" className="block text-xs font-semibold text-slate-300">
              Category
            </label>
            <select
              id="filter-category"
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value })}
              className="glass-input mt-1.5 py-2"
            >
              <option value="" className="bg-slate-900 text-white">
                All Categories
              </option>
              <option value="concert" className="bg-slate-900 text-white">
                Concert
              </option>
              <option value="conference" className="bg-slate-900 text-white">
                Conference
              </option>
              <option value="sports" className="bg-slate-900 text-white">
                Sports
              </option>
              <option value="theatre" className="bg-slate-900 text-white">
                Theatre
              </option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="filter-min-price" className="block text-xs font-semibold text-slate-300">
                Min Price ($)
              </label>
              <input
                id="filter-min-price"
                type="number"
                min={0}
                placeholder="0"
                value={filters.minPrice}
                onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
                className="glass-input mt-1.5 py-2"
              />
            </div>
            <div>
              <label htmlFor="filter-max-price" className="block text-xs font-semibold text-slate-300">
                Max Price ($)
              </label>
              <input
                id="filter-max-price"
                type="number"
                min={0}
                placeholder="500"
                value={filters.maxPrice}
                onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
                className="glass-input mt-1.5 py-2"
              />
            </div>
          </div>

          <div>
            <label htmlFor="filter-start-date" className="block text-xs font-semibold text-slate-300">
              From Date
            </label>
            <input
              id="filter-start-date"
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
              className="glass-input mt-1.5 py-2"
            />
          </div>

          <div>
            <label htmlFor="filter-end-date" className="block text-xs font-semibold text-slate-300">
              To Date
            </label>
            <input
              id="filter-end-date"
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
              className="glass-input mt-1.5 py-2"
            />
          </div>

          <div className="flex items-end gap-2 sm:col-span-2">
            <button type="submit" className="glass-btn-primary flex-1 py-2">
              <Search className="h-4 w-4" />
              Search Events
            </button>
            <button type="button" onClick={handleResetFilters} className="glass-btn-secondary py-2">
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
          </div>
        </div>
      </form>

      {error && (
        <div className="mt-6 rounded-2xl border border-rose-400/30 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {/* Event Grid */}
      <section className="mt-6">
        {loading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="glass-panel h-64 animate-pulse p-5" />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="glass-panel flex flex-col items-center justify-center py-16 text-center">
            <CalendarDays className="h-10 w-10 text-slate-400" />
            <h2 className="mt-3 text-lg font-bold text-white">No upcoming events found</h2>
            <p className="mt-1 text-sm text-slate-300">
              Try adjusting your search filters or check back later for new schedules.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onBookClick={(evt) => setSelectedEvent(evt)}
              />
            ))}
          </div>
        )}
      </section>

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onConfirm={handleBookConfirm}
        />
      )}
    </div>
  );
}
