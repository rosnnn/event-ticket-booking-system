import React, { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, PlusCircle, ShieldCheck, Trash2, X } from 'lucide-react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { EventFormPayload, EventItem } from '../types';
import {
  formatCurrency,
  formatDateTime,
  getCategoryBadgeClass,
  toDateTimeLocalValue
} from '../utils/format';

const EMPTY_FORM: EventFormPayload = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  dateTime: '',
  ticketPrice: 50,
  seatsAvailable: 100
};

export function AdminPage() {
  const { token, user } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [showEventModal, setShowEventModal] = useState(false);
  const [formState, setFormState] = useState<EventFormPayload>(EMPTY_FORM);
  const [savingEvent, setSavingEvent] = useState(false);

  const [seatTarget, setSeatTarget] = useState<EventItem | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState<number>(20);
  const [addingSeats, setAddingSeats] = useState(false);

  const loadEvents = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.getEvents(token, true);
      setEvents(res.events);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  if (user?.role !== 'admin') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="liquid-glass p-8">
          <h1 className="font-display text-2xl font-bold text-white">Admin Access Required</h1>
          <p className="mt-2 text-sm text-slate-300">
            You need administrator permissions to manage events and seat allocations.
          </p>
        </div>
      </div>
    );
  }

  const openCreateModal = () => {
    const nextWeek = new Date(Date.now() + 7 * 86400_000).toISOString();
    setEditingEvent(null);
    setFormState({ ...EMPTY_FORM, dateTime: toDateTimeLocalValue(nextWeek) });
    setError(null);
    setShowEventModal(true);
  };

  const openEditModal = (evt: EventItem) => {
    setEditingEvent(evt);
    setFormState({
      eventCode: evt.eventCode,
      name: evt.name,
      venue: evt.venue,
      category: evt.category,
      dateTime: toDateTimeLocalValue(evt.dateTime),
      ticketPrice: evt.ticketPrice,
      seatsAvailable: evt.seatsAvailable
    });
    setError(null);
    setShowEventModal(true);
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSavingEvent(true);
    setError(null);

    const payload: EventFormPayload = {
      ...formState,
      dateTime: new Date(formState.dateTime).toISOString(),
      ticketPrice: Number(formState.ticketPrice),
      seatsAvailable: Number(formState.seatsAvailable)
    };

    try {
      if (editingEvent) {
        await apiClient.updateEvent(token, editingEvent.id, payload);
        setToast(`Updated event "${payload.name}".`);
      } else {
        await apiClient.createEvent(token, payload);
        setToast(`Created new event "${payload.name}".`);
      }
      setShowEventModal(false);
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save event.');
    } finally {
      setSavingEvent(false);
    }
  };

  const handleDeleteEvent = async (evt: EventItem) => {
    if (!token) return;
    setError(null);
    try {
      await apiClient.deleteEvent(token, evt.id);
      setToast(`Deleted event "${evt.name}".`);
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete event.');
    }
  };

  const handleAddSeatsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !seatTarget) return;
    setAddingSeats(true);
    setError(null);
    try {
      await apiClient.addSeats(token, seatTarget.id, seatsToAdd);
      setToast(`Added ${seatsToAdd} seats to "${seatTarget.name}".`);
      setSeatTarget(null);
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add seats.');
    } finally {
      setAddingSeats(false);
    }
  };

  const soldOutCount = events.filter((e) => e.seatsAvailable === 0).length;
  const totalSeats = events.reduce((sum, e) => sum + e.seatsAvailable, 0);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/30 bg-emerald-500/15 px-3 py-0.5 text-xs font-semibold text-emerald-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin Studio
          </span>
          <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-white">
            Events &amp; Seat Inventory
          </h1>
        </div>

        <button type="button" onClick={openCreateModal} className="liquid-btn-primary">
          <PlusCircle className="h-4 w-4" />
          Add New Event
        </button>
      </div>

      {/* Compact KPI Strip */}
      <div className="mt-6 grid grid-cols-3 gap-4">
        <div className="liquid-glass p-4">
          <div className="text-xs font-medium text-slate-400">Total Events</div>
          <div className="font-display mt-1 text-2xl font-extrabold text-white">
            {events.length}
          </div>
        </div>
        <div className="liquid-glass p-4">
          <div className="text-xs font-medium text-slate-400">Total Seats</div>
          <div className="font-display mt-1 text-2xl font-extrabold text-emerald-300">
            {totalSeats}
          </div>
        </div>
        <div className="liquid-glass p-4">
          <div className="text-xs font-medium text-slate-400">Sold Out</div>
          <div className="font-display mt-1 text-2xl font-extrabold text-rose-300">
            {soldOutCount}
          </div>
        </div>
      </div>

      {toast && (
        <div className="mt-5 rounded-2xl border border-emerald-300/30 bg-emerald-500/15 px-4 py-3 text-sm font-medium text-emerald-200 backdrop-blur-xl">
          {toast}
        </div>
      )}

      {error && !showEventModal && !seatTarget && (
        <div className="mt-5 rounded-2xl border border-rose-400/30 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      <div className="liquid-glass mt-6 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-white/10 text-left text-sm">
            <thead className="bg-white/[0.04] text-xs font-semibold uppercase tracking-wider text-slate-300">
              <tr>
                <th className="px-5 py-3.5">Code</th>
                <th className="px-5 py-3.5">Event</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Date &amp; Time</th>
                <th className="px-5 py-3.5">Price</th>
                <th className="px-5 py-3.5">Seats</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-slate-400">
                    Loading events...
                  </td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-slate-300">
                    No events created yet. Click &ldquo;Add New Event&rdquo; to create one.
                  </td>
                </tr>
              ) : (
                events.map((evt) => (
                  <tr key={evt.id} className="transition hover:bg-white/[0.04]">
                    <td className="whitespace-nowrap px-5 py-4 font-mono text-xs font-semibold text-slate-200">
                      {evt.eventCode}
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-semibold text-white">{evt.name}</div>
                      <div className="text-xs text-slate-400">{evt.venue}</div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${getCategoryBadgeClass(
                          evt.category
                        )}`}
                      >
                        {evt.category}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-slate-300">
                      {formatDateTime(evt.dateTime)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 font-semibold text-white">
                      {formatCurrency(evt.ticketPrice)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          evt.seatsAvailable === 0
                            ? 'border-rose-300/30 bg-rose-500/15 text-rose-200'
                            : 'border-emerald-300/30 bg-emerald-500/15 text-emerald-200'
                        }`}
                      >
                        {evt.seatsAvailable}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSeatTarget(evt);
                            setSeatsToAdd(25);
                            setError(null);
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-sky-300/30 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add Seats
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(evt)}
                          className="liquid-btn-ghost rounded-xl px-3 py-1.5 text-xs"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteEvent(evt)}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-300/30 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Event Modal */}
      {showEventModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
        >
          <div className="liquid-modal w-full max-w-lg p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-white">
                {editingEvent ? 'Update Event' : 'Create New Event'}
              </h2>
              <button
                type="button"
                onClick={() => setShowEventModal(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="evt-code" className="block text-xs font-semibold text-slate-300">
                    Event Code
                  </label>
                  <input
                    id="evt-code"
                    type="text"
                    required
                    value={formState.eventCode}
                    onChange={(e) => setFormState({ ...formState, eventCode: e.target.value })}
                    placeholder="CON-2026-10"
                    className="liquid-input mt-1 py-2 uppercase"
                  />
                </div>
                <div>
                  <label htmlFor="evt-cat" className="block text-xs font-semibold text-slate-300">
                    Category
                  </label>
                  <select
                    id="evt-cat"
                    value={formState.category}
                    onChange={(e) => setFormState({ ...formState, category: e.target.value })}
                    className="liquid-input mt-1 py-2"
                  >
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
              </div>

              <div>
                <label htmlFor="evt-name" className="block text-xs font-semibold text-slate-300">
                  Event Name
                </label>
                <input
                  id="evt-name"
                  type="text"
                  required
                  value={formState.name}
                  onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  className="liquid-input mt-1 py-2"
                />
              </div>

              <div>
                <label htmlFor="evt-venue" className="block text-xs font-semibold text-slate-300">
                  Venue
                </label>
                <input
                  id="evt-venue"
                  type="text"
                  required
                  value={formState.venue}
                  onChange={(e) => setFormState({ ...formState, venue: e.target.value })}
                  className="liquid-input mt-1 py-2"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="evt-price" className="block text-xs font-semibold text-slate-300">
                    Ticket Price ($)
                  </label>
                  <input
                    id="evt-price"
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    value={formState.ticketPrice}
                    onChange={(e) =>
                      setFormState({ ...formState, ticketPrice: Number(e.target.value) })
                    }
                    className="liquid-input mt-1 py-2"
                  />
                </div>
                <div>
                  <label htmlFor="evt-seats" className="block text-xs font-semibold text-slate-300">
                    Seats Available
                  </label>
                  <input
                    id="evt-seats"
                    type="number"
                    min={0}
                    step={1}
                    required
                    value={formState.seatsAvailable}
                    onChange={(e) =>
                      setFormState({ ...formState, seatsAvailable: Number(e.target.value) })
                    }
                    className="liquid-input mt-1 py-2"
                  />
                </div>
                <div>
                  <label htmlFor="evt-dt" className="block text-xs font-semibold text-slate-300">
                    Date &amp; Time
                  </label>
                  <input
                    id="evt-dt"
                    type="datetime-local"
                    required
                    value={formState.dateTime}
                    onChange={(e) => setFormState({ ...formState, dateTime: e.target.value })}
                    className="liquid-input mt-1 py-2"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-2xl border border-rose-400/30 bg-rose-500/15 px-3 py-2 text-sm text-rose-200">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEventModal(false)}
                  className="liquid-btn-ghost"
                >
                  Cancel
                </button>
                <button type="submit" disabled={savingEvent} className="liquid-btn-primary">
                  {savingEvent ? 'Saving...' : editingEvent ? 'Save Changes' : 'Create Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Seats Modal */}
      {seatTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
        >
          <div className="liquid-modal w-full max-w-sm p-6">
            <h2 className="font-display text-lg font-bold text-white">
              Add Seats to {seatTarget.name}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Current availability: {seatTarget.seatsAvailable} seats
            </p>

            <form onSubmit={handleAddSeatsSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="seats-to-add" className="block text-sm font-semibold text-slate-200">
                  Seats to add
                </label>
                <input
                  id="seats-to-add"
                  type="number"
                  min={1}
                  step={1}
                  required
                  value={seatsToAdd}
                  onChange={(e) => setSeatsToAdd(Number(e.target.value))}
                  className="liquid-input mt-1.5 py-2"
                />
              </div>

              {error && (
                <div className="rounded-2xl border border-rose-400/30 bg-rose-500/15 px-3 py-2 text-sm text-rose-200">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSeatTarget(null)}
                  className="liquid-btn-ghost"
                >
                  Cancel
                </button>
                <button type="submit" disabled={addingSeats} className="liquid-btn-primary">
                  {addingSeats ? 'Adding...' : 'Confirm Seats'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
