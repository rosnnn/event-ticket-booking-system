import React, { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, PlusCircle, ShieldCheck, Trash2, X } from 'lucide-react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { EventFormPayload, EventItem } from '../types';
import { formatCurrency, formatDateTime, toDateTimeLocalValue } from '../utils/format';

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
        <h1 className="text-2xl font-bold text-slate-900">Admin Access Required</h1>
        <p className="mt-2 text-sm text-slate-600">
          You need administrator permissions to manage events and seat allocations.
        </p>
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

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin Console
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Manage Events &amp; Seat Inventory
          </h1>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          <PlusCircle className="h-4 w-4" />
          Add New Event
        </button>
      </div>

      {toast && (
        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {toast}
        </div>
      )}

      {error && !showEventModal && !seatTarget && (
        <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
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
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-slate-400">
                    Loading events...
                  </td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-slate-500">
                    No events created yet. Click &ldquo;Add New Event&rdquo; to create one.
                  </td>
                </tr>
              ) : (
                events.map((evt) => (
                  <tr key={evt.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-5 py-4 font-mono text-xs font-semibold text-slate-700">
                      {evt.eventCode}
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-semibold text-slate-900">{evt.name}</div>
                      <div className="text-xs text-slate-500">{evt.venue}</div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 capitalize text-slate-600">
                      {evt.category}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                      {formatDateTime(evt.dateTime)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-900">
                      {formatCurrency(evt.ticketPrice)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          evt.seatsAvailable === 0
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-emerald-50 text-emerald-700'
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
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add Seats
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(evt)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteEvent(evt)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">
                {editingEvent ? 'Update Event' : 'Create New Event'}
              </h2>
              <button
                type="button"
                onClick={() => setShowEventModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="evt-code" className="block text-xs font-semibold text-slate-700">
                    Event Code
                  </label>
                  <input
                    id="evt-code"
                    type="text"
                    required
                    value={formState.eventCode}
                    onChange={(e) => setFormState({ ...formState, eventCode: e.target.value })}
                    placeholder="CON-2026-10"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase"
                  />
                </div>
                <div>
                  <label htmlFor="evt-cat" className="block text-xs font-semibold text-slate-700">
                    Category
                  </label>
                  <select
                    id="evt-cat"
                    value={formState.category}
                    onChange={(e) => setFormState({ ...formState, category: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="concert">Concert</option>
                    <option value="conference">Conference</option>
                    <option value="sports">Sports</option>
                    <option value="theatre">Theatre</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="evt-name" className="block text-xs font-semibold text-slate-700">
                  Event Name
                </label>
                <input
                  id="evt-name"
                  type="text"
                  required
                  value={formState.name}
                  onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="evt-venue" className="block text-xs font-semibold text-slate-700">
                  Venue
                </label>
                <input
                  id="evt-venue"
                  type="text"
                  required
                  value={formState.venue}
                  onChange={(e) => setFormState({ ...formState, venue: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-1">
                  <label htmlFor="evt-price" className="block text-xs font-semibold text-slate-700">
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
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label htmlFor="evt-seats" className="block text-xs font-semibold text-slate-700">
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
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label htmlFor="evt-dt" className="block text-xs font-semibold text-slate-700">
                    Date &amp; Time
                  </label>
                  <input
                    id="evt-dt"
                    type="datetime-local"
                    required
                    value={formState.dateTime}
                    onChange={(e) => setFormState({ ...formState, dateTime: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEventModal(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEvent}
                  className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-slate-900">Add Seats to {seatTarget.name}</h2>
            <p className="mt-1 text-xs text-slate-500">
              Current availability: {seatTarget.seatsAvailable} seats
            </p>

            <form onSubmit={handleAddSeatsSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="seats-to-add" className="block text-sm font-semibold text-slate-700">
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
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              {error && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSeatTarget(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingSeats}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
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

