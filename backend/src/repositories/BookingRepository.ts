import { DatabaseSync } from 'node:sqlite';
import { BookingRecord, BookingStatus } from '../models/types';

export interface CreateBookingInput {
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
}

export interface BookingWithEvent extends BookingRecord {
  event: {
    id: number;
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: string;
    ticketPrice: number;
  };
}

export interface IBookingRepository {
  create(input: CreateBookingInput): BookingRecord;
  findById(id: number): BookingRecord | null;
  findByUserWithEvents(userId: number): BookingWithEvent[];
  markCancelled(id: number): BookingRecord | null;
}

/**
 * SQLite-backed repository for ticket bookings.
 */
export class BookingRepository implements IBookingRepository {
  constructor(private readonly db: DatabaseSync) {}

  create(input: CreateBookingInput): BookingRecord {
    const result = this.db
      .prepare(
        `INSERT INTO bookings (user_id, event_id, tickets, total_price, booked_at, status)
         VALUES (?, ?, ?, ?, ?, 'confirmed')`
      )
      .run(input.userId, input.eventId, input.tickets, input.totalPrice, input.bookedAt);

    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to load newly created booking.');
    }
    return created;
  }

  findById(id: number): BookingRecord | null {
    const row = this.db
      .prepare(
        `SELECT id, user_id, event_id, tickets, total_price, booked_at, status
         FROM bookings WHERE id = ?`
      )
      .get(id);
    return row ? this.mapRow(row) : null;
  }

  findByUserWithEvents(userId: number): BookingWithEvent[] {
    const rows = this.db
      .prepare(
        `SELECT
           b.id, b.user_id, b.event_id, b.tickets, b.total_price, b.booked_at, b.status,
           e.event_code, e.name AS event_name, e.venue, e.category, e.date_time, e.ticket_price
         FROM bookings b
         INNER JOIN events e ON e.id = b.event_id
         WHERE b.user_id = ?
         ORDER BY b.booked_at DESC, b.id DESC`
      )
      .all(userId);

    return rows.map((row) => ({
      ...this.mapRow(row),
      event: {
        id: Number(row.event_id),
        eventCode: String(row.event_code),
        name: String(row.event_name),
        venue: String(row.venue),
        category: String(row.category),
        dateTime: String(row.date_time),
        ticketPrice: Number(row.ticket_price)
      }
    }));
  }

  markCancelled(id: number): BookingRecord | null {
    const result = this.db
      .prepare(
        `UPDATE bookings SET status = 'cancelled'
         WHERE id = ? AND status = 'confirmed'`
      )
      .run(id);

    if (Number(result.changes) === 0) {
      return null;
    }
    return this.findById(id);
  }

  private mapRow(row: Record<string, unknown>): BookingRecord {
    return {
      id: Number(row.id),
      userId: Number(row.user_id),
      eventId: Number(row.event_id),
      tickets: Number(row.tickets),
      totalPrice: Number(row.total_price),
      bookedAt: String(row.booked_at),
      status: row.status as BookingStatus
    };
  }
}

