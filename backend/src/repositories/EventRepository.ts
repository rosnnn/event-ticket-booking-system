import { DatabaseSync } from 'node:sqlite';
import { EventRecord } from '../models/types';

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface UpdateEventInput {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: string;
  ticketPrice?: number;
  seatsAvailable?: number;
}

export interface SearchEventsFilter {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
  nowIso: string;
  includePast?: boolean;
}

export interface IEventRepository {
  create(input: CreateEventInput): EventRecord;
  findById(id: number): EventRecord | null;
  findByEventCode(eventCode: string): EventRecord | null;
  findUpcoming(nowIso: string, includePast?: boolean): EventRecord[];
  search(filter: SearchEventsFilter): EventRecord[];
  update(id: number, input: UpdateEventInput): EventRecord | null;
  delete(id: number): boolean;
  adjustSeats(id: number, delta: number): EventRecord | null;
}

/**
 * SQLite-backed repository for event persistence and querying.
 */
export class EventRepository implements IEventRepository {
  constructor(private readonly db: DatabaseSync) {}

  create(input: CreateEventInput): EventRecord {
    const now = new Date().toISOString();
    const result = this.db
      .prepare(
        `INSERT INTO events (
          event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        input.eventCode,
        input.name,
        input.venue,
        input.category,
        input.dateTime,
        input.ticketPrice,
        input.seatsAvailable,
        now,
        now
      );

    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to load newly created event.');
    }
    return created;
  }

  findById(id: number): EventRecord | null {
    const row = this.db
      .prepare(
        `SELECT id, event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
         FROM events WHERE id = ?`
      )
      .get(id);
    return row ? this.mapRow(row) : null;
  }

  findByEventCode(eventCode: string): EventRecord | null {
    const row = this.db
      .prepare(
        `SELECT id, event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
         FROM events WHERE UPPER(event_code) = UPPER(?)`
      )
      .get(eventCode);
    return row ? this.mapRow(row) : null;
  }

  findUpcoming(nowIso: string, includePast = false): EventRecord[] {
    const query = includePast
      ? `SELECT id, event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
         FROM events ORDER BY date_time ASC`
      : `SELECT id, event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
         FROM events WHERE date_time > ? ORDER BY date_time ASC`;

    const rows = includePast
      ? this.db.prepare(query).all()
      : this.db.prepare(query).all(nowIso);

    return rows.map((row) => this.mapRow(row));
  }

  search(filter: SearchEventsFilter): EventRecord[] {
    const clauses: string[] = [];
    const params: unknown[] = [];

    if (!filter.includePast) {
      clauses.push('date_time > ?');
      params.push(filter.nowIso);
    }

    if (filter.name) {
      clauses.push('LOWER(name) LIKE ?');
      params.push(`%${filter.name.toLowerCase()}%`);
    }

    if (filter.venue) {
      clauses.push('LOWER(venue) LIKE ?');
      params.push(`%${filter.venue.toLowerCase()}%`);
    }

    if (filter.category) {
      clauses.push('LOWER(category) = ?');
      params.push(filter.category.toLowerCase());
    }

    if (filter.startDate) {
      clauses.push('date_time >= ?');
      params.push(filter.startDate);
    }

    if (filter.endDate) {
      clauses.push('date_time <= ?');
      params.push(filter.endDate);
    }

    if (filter.minPrice !== undefined) {
      clauses.push('ticket_price >= ?');
      params.push(filter.minPrice);
    }

    if (filter.maxPrice !== undefined) {
      clauses.push('ticket_price <= ?');
      params.push(filter.maxPrice);
    }

    const whereClause = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const sql = `
      SELECT id, event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
      FROM events
      ${whereClause}
      ORDER BY date_time ASC
    `;

    const rows = this.db.prepare(sql).all(...params);
    return rows.map((row) => this.mapRow(row));
  }

  update(id: number, input: UpdateEventInput): EventRecord | null {
    const existing = this.findById(id);
    if (!existing) {
      return null;
    }

    const updatedAt = new Date().toISOString();
    this.db
      .prepare(
        `UPDATE events
         SET event_code = ?, name = ?, venue = ?, category = ?, date_time = ?,
             ticket_price = ?, seats_available = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        input.eventCode ?? existing.eventCode,
        input.name ?? existing.name,
        input.venue ?? existing.venue,
        input.category ?? existing.category,
        input.dateTime ?? existing.dateTime,
        input.ticketPrice ?? existing.ticketPrice,
        input.seatsAvailable ?? existing.seatsAvailable,
        updatedAt,
        id
      );

    return this.findById(id);
  }

  delete(id: number): boolean {
    const result = this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
    return Number(result.changes) > 0;
  }

  adjustSeats(id: number, delta: number): EventRecord | null {
    const updatedAt = new Date().toISOString();
    const result = this.db
      .prepare(
        `UPDATE events
         SET seats_available = seats_available + ?, updated_at = ?
         WHERE id = ? AND seats_available + ? >= 0`
      )
      .run(delta, updatedAt, id, delta);

    if (Number(result.changes) === 0) {
      return null;
    }
    return this.findById(id);
  }

  private mapRow(row: Record<string, unknown>): EventRecord {
    return {
      id: Number(row.id),
      eventCode: String(row.event_code),
      name: String(row.name),
      venue: String(row.venue),
      category: String(row.category),
      dateTime: String(row.date_time),
      ticketPrice: Number(row.ticket_price),
      seatsAvailable: Number(row.seats_available),
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at)
    };
  }
}

