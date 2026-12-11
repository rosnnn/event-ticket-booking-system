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

  let seatsBadgeClass = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  let seatsText = `${event.seatsAvailable} seats left`;
  if (isSoldOut) {
    seatsBadgeClass = 'bg-rose-50 text-rose-700 border-rose-200';
    seatsText = 'Sold out';
  } else if (event.seatsAvailable <= 10) {
    seatsBadgeClass = 'bg-amber-50 text-amber-700 border-amber-200';
    seatsText = `Only ${event.seatsAvailable} left`;
  }

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${getCategoryBadgeClass(
              event.category
            )}`}
          >
            {event.category}
          </span>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-600">
            {event.eventCode}
          </span>
        </div>

        <h3 className="mt-3 text-lg font-bold leading-snug text-slate-900">{event.name}</h3>

        <div className="mt-3 space-y-2 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
            <span>{formatDateTime(event.dateTime)}</span>
          </div>
        </div>
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Price
            </span>
            <div className="text-xl font-extrabold text-slate-900">
              {formatCurrency(event.ticketPrice)}
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${seatsBadgeClass}`}
          >
            <Users className="h-3.5 w-3.5" />
            {seatsText}
          </span>
        </div>

        <button
          type="button"
          disabled={isDisabled}
          onClick={() => onBookClick(event)}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none"
        >
          <Ticket className="h-4 w-4" />
          {buttonLabel}
        </button>
      </div>
    </article>
  );
}

