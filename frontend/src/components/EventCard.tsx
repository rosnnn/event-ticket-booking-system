import { Calendar, MapPin, Ticket, Users } from 'lucide-react';
import { EventItem } from '../types';
import { formatCurrency, formatDateTime, getCategoryBadgeClass } from '../utils/format';

interface EventCardProps {
  event: EventItem;
  onBookClick: (event: EventItem) => void;
}

export function EventCard({ event, onBookClick }: EventCardProps) {
  const isSoldOut = event.seatsAvailable <= 0;
  const hasStarted = Date.parse(event.dateTime) <= Date.now();
  const isDisabled = isSoldOut || hasStarted;

  let buttonLabel = 'Book Tickets';
  if (hasStarted) {
    buttonLabel = 'Event Started';
  } else if (isSoldOut) {
    buttonLabel = 'Sold Out';
  }

  let seatsBadgeClass = 'border-emerald-400/30 bg-emerald-500/15 text-emerald-200';
  let seatsText = `${event.seatsAvailable} seats left`;
  if (isSoldOut) {
    seatsBadgeClass = 'border-rose-400/30 bg-rose-500/15 text-rose-200';
    seatsText = 'Sold out';
  } else if (event.seatsAvailable <= 10) {
    seatsBadgeClass = 'border-amber-400/30 bg-amber-500/15 text-amber-200';
    seatsText = `Only ${event.seatsAvailable} left`;
  }

  return (
    <article className="glass-card flex flex-col justify-between p-5 hover:-translate-y-1">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${getCategoryBadgeClass(
              event.category
            )}`}
          >
            {event.category}
          </span>
          <span className="rounded-lg border border-white/10 bg-white/[0.06] px-2.5 py-0.5 font-mono text-xs font-medium text-slate-300">
            {event.eventCode}
          </span>
        </div>

        <h3 className="mt-3.5 text-lg font-bold leading-snug text-white">{event.name}</h3>

        <div className="mt-3 space-y-2 text-sm text-slate-300">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-cyan-300/75" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-violet-300/75" />
            <span>{formatDateTime(event.dateTime)}</span>
          </div>
        </div>
      </div>

      <div className="mt-5 border-t border-white/10 pt-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Price
            </span>
            <div className="text-xl font-extrabold text-white">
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
              ? 'mt-4 inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-2.5 text-sm font-semibold text-slate-400'
              : 'glass-btn-primary mt-4 w-full'
          }
        >
          <Ticket className="h-4 w-4" />
          {buttonLabel}
        </button>
      </div>
    </article>
  );
}
