import React, { useCallback, useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, RotateCcw, Search, SlidersHorizontal, Sparkles } from 'lucide-react';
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

const CATEGORIES = [
  { value: '', label: 'All Events' },
  { value: 'concert', label: 'Concerts' },
  { value: 'conference', label: 'Conferences' },
  { value: 'sports', label: 'Sports' },
  { value: 'theatre', label: 'Theatre' }
];

export function EventsPage() {
  const { token } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventSearchParams>(INITIAL_FILTERS);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const fetchWithFilters = useCallback(
    async (activeFilters: EventSearchParams) => {
      if (!token) return;
      setLoading(true);
      setError(null);
      try {
        const hasFilter = Object.values(activeFilters).some((v) => v && v.trim() !== '');
        const res = hasFilter
          ? await apiClient.searchEvents(token, activeFilters)
          : await apiClient.getEvents(token);
        setEvents(res.events);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load upcoming events.');
      } finally {
        setLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    fetchWithFilters(INITIAL_FILTERS);
  }, [fetchWithFilters]);

  const handleCategorySelect = async (category: string) => {
    const next = { ...filters, category };
    setFilters(next);
    await fetchWithFilters(next);
  };

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetchWithFilters(filters);
  };

  const handleResetFilters = async () => {
    setFilters(INITIAL_FILTERS);
    await fetchWithFilters(INITIAL_FILTERS);
  };

  const handleBookConfirm = async (eventId: number, tickets: number) => {
    if (!token) return;
    await apiClient.bookTickets(token, eventId, tickets);
    const bookedName = selectedEvent?.name ?? 'Event';
    setSelectedEvent(null);
    setToast(`Confirmed ${tickets} ticket${tickets > 1 ? 's' : ''} for ${bookedName}.`);
    await fetchWithFilters(filters);
  };

  const totalSeatsRemaining = events.reduce((sum, evt) => sum + evt.seatsAvailable, 0);
  const hasActiveFilters = Object.values(filters).some((v) => v && v.trim() !== '');

  return (
    <div className="mx-auto max-w-7xl px-3 pt-5 sm:px-6 sm:pt-8 lg:px-8">
      {/* Compact Editorial Header */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-xs font-semibold text-slate-200 backdrop-blur-xl">
            <Sparkles className="h-3.5 w-3.5 text-sky-300" />
            Live Box Office
          </span>
          <h1 className="font-display mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
            Upcoming Events
          </h1>
          <p className="mt-1.5 text-sm text-slate-300 sm:text-base">
            Pick your seats from live schedules with instant confirmation.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:flex">
          <div className="liquid-glass rounded-2xl px-4 py-2.5 text-center">
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Events
            </div>
            <div className="font-display text-lg font-extrabold text-white">{events.length}</div>
          </div>
          <div className="liquid-glass rounded-2xl px-4 py-2.5 text-center">
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Seats Open
            </div>
            <div className="font-display text-lg font-extrabold text-emerald-300">
              {totalSeatsRemaining}
            </div>
          </div>
        </div>
      </div>

      {toast && (
        <div className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-emerald-300/30 bg-emerald-500/15 px-4 py-3 text-sm font-medium text-emerald-200 backdrop-blur-xl">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-300" />
            <span>{toast}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-xs font-semibold text-emerald-100 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Spotlight Search + Category Pill Strip */}
      <form onSubmit={handleSearchSubmit} className="liquid-glass mt-6 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((cat) => {
              const active = filters.category === cat.value;
              return (
                <button
                  key={cat.value || 'all'}
                  type="button"
                  onClick={() => handleCategorySelect(cat.value)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-white text-slate-950 shadow-sm'
                      : 'border border-white/15 bg-white/[0.05] text-slate-300 hover:bg-white/[0.12] hover:text-white'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowAdvanced((prev) => !prev)}
            className="liquid-btn-ghost rounded-full px-3.5 py-1.5 text-xs"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {showAdvanced ? 'Hide Filters' : 'Date & Price'}
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label htmlFor="filter-name" className="sr-only">
              Event Name
            </label>
            <input
              id="filter-name"
              type="text"
              placeholder="Search event name (e.g. Symphony, AI)..."
              value={filters.name}
              onChange={(e) => setFilters({ ...filters, name: e.target.value })}
              className="liquid-input"
            />
          </div>

          <div className="sm:col-span-4">
            <label htmlFor="filter-venue" className="sr-only">
              Venue
            </label>
            <input
              id="filter-venue"
              type="text"
              placeholder="Filter by venue (e.g. Arena, Hall)..."
              value={filters.venue}
              onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
              className="liquid-input"
            />
          </div>

          <div className="flex items-center gap-2 sm:col-span-3">
            <button type="submit" className="liquid-btn-primary flex-1">
              <Search className="h-4 w-4" />
              Search
            </button>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                aria-label="Reset filters"
                className="liquid-btn-ghost px-3"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {showAdvanced && (
          <div className="mt-4 grid grid-cols-1 gap-3 border-t border-white/10 pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="filter-start-date" className="block text-xs font-medium text-slate-300">
                From Date
              </label>
              <input
                id="filter-start-date"
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                className="liquid-input mt-1 py-2"
              />
            </div>

            <div>
              <label htmlFor="filter-end-date" className="block text-xs font-medium text-slate-300">
                To Date
              </label>
              <input
                id="filter-end-date"
                type="date"
                value={filters.endDate}
                onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                className="liquid-input mt-1 py-2"
              />
            </div>

            <div>
              <label htmlFor="filter-min-price" className="block text-xs font-medium text-slate-300">
                Min Price ($)
              </label>
              <input
                id="filter-min-price"
                type="number"
                min={0}
                placeholder="0"
                value={filters.minPrice}
                onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
                className="liquid-input mt-1 py-2"
              />
            </div>

            <div>
              <label htmlFor="filter-max-price" className="block text-xs font-medium text-slate-300">
                Max Price ($)
              </label>
              <input
                id="filter-max-price"
                type="number"
                min={0}
                placeholder="500"
                value={filters.maxPrice}
                onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
                className="liquid-input mt-1 py-2"
              />
            </div>
          </div>
        )}
      </form>

      {error && (
        <div className="mt-6 rounded-2xl border border-rose-400/30 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {/* Ticket Grid */}
      <section className="mt-7">
        {loading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="liquid-glass h-80 animate-pulse p-5" />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="liquid-glass flex flex-col items-center justify-center py-16 text-center">
            <CalendarDays className="h-10 w-10 text-slate-400" />
            <h2 className="font-display mt-3 text-lg font-bold text-white">
              No matching upcoming events
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Try clearing your filters or picking another category.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="liquid-btn-ghost mt-4"
              >
                Clear All Filters
              </button>
            )}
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
