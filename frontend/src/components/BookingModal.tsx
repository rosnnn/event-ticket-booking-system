import React, { useState } from 'react';
import { Calendar, MapPin, Minus, Plus, X } from 'lucide-react';
import { EventItem } from '../types';
import { formatCurrency, formatDateTime } from '../utils/format';
import { PassIcon } from './PassIcon';

interface BookingModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (eventId: number, tickets: number) => Promise<void>;
}

export function BookingModal({ event, onClose, onConfirm }: BookingModalProps) {
  const [ticketsInput, setTicketsInput] = useState<string>('1');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsedTickets = Number(ticketsInput);
  const validCount = Number.isInteger(parsedTickets) && parsedTickets >= 1 ? parsedTickets : 0;
  const total = Math.round(event.ticketPrice * validCount * 100) / 100;

  const handleStep = (delta: number) => {
    const base = Number.isInteger(parsedTickets) && parsedTickets >= 1 ? parsedTickets : 1;
    const next = Math.min(event.seatsAvailable, Math.max(1, base + delta));
    setTicketsInput(String(next));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (
      !Number.isInteger(parsedTickets) ||
      parsedTickets < 1 ||
      parsedTickets > event.seatsAvailable
    ) {
      setError(`Please select between 1 and ${event.seatsAvailable} tickets.`);
      return;
    }

    setSubmitting(true);
    try {
      await onConfirm(event.id, parsedTickets);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-slate-950/75 p-0 backdrop-blur-md sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="liquid-modal w-full max-w-md p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="inline-block rounded-lg border border-white/15 bg-white/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-200">
              {event.eventCode}
            </span>
            <h2 id="booking-modal-title" className="font-display mt-2 text-xl font-bold text-white">
              {event.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking modal"
            className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-2 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm text-slate-300">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-slate-400" />
            <span>{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-slate-400" />
            <span>{formatDateTime(event.dateTime)}</span>
          </div>
          <div className="flex items-center justify-between border-t border-white/10 pt-2 text-xs font-medium text-slate-400">
            <span>Unit Price: {formatCurrency(event.ticketPrice)}</span>
            <span className="text-emerald-300">{event.seatsAvailable} seats available</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div>
            <label htmlFor="ticket-count" className="block text-sm font-semibold text-slate-200">
              Number of tickets
            </label>
            <div className="mt-2 flex items-center gap-3">
              <button
                type="button"
                aria-label="Decrease tickets"
                onClick={() => handleStep(-1)}
                className="liquid-btn-ghost h-11 w-11 p-0"
              >
                <Minus className="h-4 w-4" />
              </button>
              <input
                id="ticket-count"
                type="number"
                min={1}
                max={event.seatsAvailable}
                step={1}
                value={ticketsInput}
                onChange={(e) => setTicketsInput(e.target.value)}
                className="liquid-input h-11 w-24 text-center font-mono text-base font-bold"
              />
              <button
                type="button"
                aria-label="Increase tickets"
                onClick={() => handleStep(1)}
                className="liquid-btn-ghost h-11 w-11 p-0"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-white/15 bg-white/[0.06] px-4 py-3.5">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-300">
              <PassIcon className="h-5 w-5" />
              <span>Total Amount</span>
            </div>
            <span className="font-display text-2xl font-extrabold text-white">
              {formatCurrency(total)}
            </span>
          </div>

          {error && (
            <div className="rounded-2xl border border-rose-400/30 bg-rose-500/15 px-3.5 py-2.5 text-sm text-rose-200">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button type="button" onClick={onClose} className="liquid-btn-ghost">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="liquid-btn-primary">
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
