import { Clock, MapPin, Users } from 'lucide-react';
import { EventItem } from '../types';
import { formatCurrency, formatDateParts, getCategoryTheme } from '../utils/format';
import { PassIcon } from './PassIcon';

interface EventCardProps {
  event: EventItem;
  onBookClick: (event: EventItem) => void;
}

export function EventCard({ event, onBookClick }: EventCardProps) {
  const isSoldOut = event.seatsAvailable <= 0;
  const hasStarted = Date.parse(event.dateTime) <= Date.now();
  const isDisabled = isSoldOut || hasStarted;

  const theme = getCategoryTheme(event.category);
  const { month, day, time } = formatDateParts(event.dateTime);

  let buttonLabel = 'Book Tickets';
  if (hasStarted) {
    buttonLabel = 'Event Started';
  } else if (isSoldOut) {
    buttonLabel = 'Sold Out';
  }

  let seatsBadgeClass = 'border-emerald-300/25 bg-emerald-500/15 text-emerald-200';
  let seatsText = `${event.seatsAvailable} seats left`;
  if (isSoldOut) {
    seatsBadgeClass = 'border-rose-300/25 bg-rose-500/15 text-rose-200';
    seatsText = 'Sold out';
  } else if (event.seatsAvailable <= 10) {
    seatsBadgeClass = 'border-amber-300/30 bg-amber-500/20 text-amber-200';
    seatsText = `Only ${event.seatsAvailable} left`;
  }

  return (
    <article className="ticket-glass flex flex-col justify-between">
      {/* Category Artwork Header */}
      <div className={`relative h-28 bg-gradient-to-br ${theme.artwork} p-4`}>
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.7) 1px, transparent 1px)',
            backgroundSize: '14px 14px'
          }}
        />
        <div className="relative flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize backdrop-blur-md ${theme.badge}`}
            >
              {event.category}
            </span>
            <span className="rounded-lg border border-white/15 bg-slate-950/40 px-2 py-0.5 font-mono text-[11px] text-slate-200 backdrop-blur-md">
              {event.eventCode}
            </span>
          </div>

          {/* Calendar Date Stamp */}
          <div className="flex flex-col items-center rounded-2xl border border-white/25 bg-slate-950/55 px-3 py-1.5 text-center backdrop-blur-xl">
            <span className="text-[10px] font-bold tracking-widest text-slate-300">{month}</span>
            <span className="font-display text-lg font-extrabold leading-none text-white">
              {day}
            </span>
          </div>
        </div>
      </div>

      {/* Main Ticket Body & Stub */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <h3 className="font-display text-lg font-bold leading-snug text-white">{event.name}</h3>
          <div className="mt-3 space-y-1.5 text-sm text-slate-300">
            <div className="flex min-w-0 items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
              <span className="min-w-0 truncate">{event.venue}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0 text-slate-400" />
              <span>{time}</span>
            </div>
          </div>
        </div>

        <div>
          <div className="ticket-seam" />

          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                Per Ticket
              </span>
              <div className="font-display text-2xl font-extrabold text-white">
                {formatCurrency(event.ticketPrice)}
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${seatsBadgeClass}`}
            >
              <Users className="h-3.5 w-3.5" />
              {seatsText}
            </span>
          </div>

          <button
            type="button"
            disabled={isDisabled}
            onClick={() => onBookClick(event)}
            className={
              isDisabled
                ? 'mt-4 inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-slate-400'
                : 'liquid-btn-primary mt-4 w-full'
            }
          >
            <PassIcon className="h-5 w-5" />
            {buttonLabel}
          </button>
        </div>
      </div>
    </article>
  );
}
