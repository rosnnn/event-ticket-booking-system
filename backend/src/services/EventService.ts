import { ConflictError, NotFoundError, ValidationError } from '../errors/AppError';
import { EventRecord } from '../models/types';
import {
  CreateEventInput,
  IEventRepository,
  SearchEventsFilter,
  UpdateEventInput
} from '../repositories/EventRepository';

export interface SearchQueryInput {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string | number;
  maxPrice?: string | number;
  includePast?: boolean;
}

/**
 * Business logic for creating, searching, updating, and deleting events.
 */
export class EventService {
  constructor(private readonly eventRepository: IEventRepository) {}

  createEvent(raw: Record<string, unknown>): EventRecord {
    const input = this.validateCreateInput(raw);
    const existing = this.eventRepository.findByEventCode(input.eventCode);
    if (existing) {
      throw new ConflictError(`An event with event code "${input.eventCode}" already exists.`);
    }
    return this.eventRepository.create(input);
  }

  listUpcomingEvents(includePast = false): EventRecord[] {
    return this.eventRepository.findUpcoming(new Date().toISOString(), includePast);
  }

  searchEvents(query: SearchQueryInput): EventRecord[] {
    const filter: SearchEventsFilter = {
      nowIso: new Date().toISOString(),
      includePast: query.includePast
    };

    if (query.name?.trim()) {
      filter.name = query.name.trim();
    }
    if (query.venue?.trim()) {
      filter.venue = query.venue.trim();
    }
    if (query.category?.trim()) {
      filter.category = query.category.trim();
    }
    if (query.startDate?.trim()) {
      filter.startDate = this.normalizeBoundaryDate(query.startDate.trim(), 'start');
    }
    if (query.endDate?.trim()) {
      filter.endDate = this.normalizeBoundaryDate(query.endDate.trim(), 'end');
    }
    if (query.minPrice !== undefined && query.minPrice !== '') {
      const min = Number(query.minPrice);
      if (Number.isNaN(min) || min < 0) {
        throw new ValidationError('minPrice must be a non-negative number.');
      }
      filter.minPrice = min;
    }
    if (query.maxPrice !== undefined && query.maxPrice !== '') {
      const max = Number(query.maxPrice);
      if (Number.isNaN(max) || max < 0) {
        throw new ValidationError('maxPrice must be a non-negative number.');
      }
      filter.maxPrice = max;
    }

    return this.eventRepository.search(filter);
  }

  updateEvent(id: number, raw: Record<string, unknown>): EventRecord {
    const existing = this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Event with id ${id} was not found.`);
    }

    const updates = this.validateUpdateInput(raw);
    if (updates.eventCode) {
      const conflict = this.eventRepository.findByEventCode(updates.eventCode);
      if (conflict && conflict.id !== id) {
        throw new ConflictError(`An event with event code "${updates.eventCode}" already exists.`);
      }
    }

    const updated = this.eventRepository.update(id, updates);
    if (!updated) {
      throw new NotFoundError(`Event with id ${id} was not found.`);
    }
    return updated;
  }

  deleteEvent(id: number): void {
    const deleted = this.eventRepository.delete(id);
    if (!deleted) {
      throw new NotFoundError(`Event with id ${id} was not found.`);
    }
  }

  private validateCreateInput(raw: Record<string, unknown>): CreateEventInput {
    const eventCode = this.requireNonEmptyString(raw.eventCode, 'eventCode').toUpperCase();
    const name = this.requireNonEmptyString(raw.name, 'name');
    const venue = this.requireNonEmptyString(raw.venue, 'venue');
    const category = this.requireNonEmptyString(raw.category, 'category').toLowerCase();
    const dateTime = this.parseIsoDateTime(raw.dateTime, 'dateTime');
    const ticketPrice = this.parseNonNegativeNumber(raw.ticketPrice, 'ticketPrice');
    const seatsAvailable = this.parseNonNegativeInteger(raw.seatsAvailable, 'seatsAvailable');

    return {
      eventCode,
      name,
      venue,
      category,
      dateTime,
      ticketPrice,
      seatsAvailable
    };
  }

  private validateUpdateInput(raw: Record<string, unknown>): UpdateEventInput {
    const updates: UpdateEventInput = {};

    if (raw.eventCode !== undefined) {
      updates.eventCode = this.requireNonEmptyString(raw.eventCode, 'eventCode').toUpperCase();
    }
    if (raw.name !== undefined) {
      updates.name = this.requireNonEmptyString(raw.name, 'name');
    }
    if (raw.venue !== undefined) {
      updates.venue = this.requireNonEmptyString(raw.venue, 'venue');
    }
    if (raw.category !== undefined) {
      updates.category = this.requireNonEmptyString(raw.category, 'category').toLowerCase();
    }
    if (raw.dateTime !== undefined) {
      updates.dateTime = this.parseIsoDateTime(raw.dateTime, 'dateTime');
    }
    if (raw.ticketPrice !== undefined) {
      updates.ticketPrice = this.parseNonNegativeNumber(raw.ticketPrice, 'ticketPrice');
    }
    if (raw.seatsAvailable !== undefined) {
      updates.seatsAvailable = this.parseNonNegativeInteger(raw.seatsAvailable, 'seatsAvailable');
    }

    if (Object.keys(updates).length === 0) {
      throw new ValidationError('At least one valid field must be provided for update.');
    }
    return updates;
  }

  private requireNonEmptyString(value: unknown, field: string): string {
    if (typeof value !== 'string' || !value.trim()) {
      throw new ValidationError(`${field} is required and must be a non-empty string.`);
    }
    return value.trim();
  }

  private parseIsoDateTime(value: unknown, field: string): string {
    if (typeof value !== 'string' || !value.trim()) {
      throw new ValidationError(`${field} must be a valid ISO date-time string.`);
    }
    const timestamp = Date.parse(value);
    if (Number.isNaN(timestamp)) {
      throw new ValidationError(`${field} must be a valid date-time.`);
    }
    return new Date(timestamp).toISOString();
  }

  private parseNonNegativeNumber(value: unknown, field: string): number {
    if (typeof value !== 'number' || Number.isNaN(value) || value < 0) {
      throw new ValidationError(`${field} must be a non-negative number.`);
    }
    return value;
  }

  private parseNonNegativeInteger(value: unknown, field: string): number {
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
      throw new ValidationError(`${field} must be a non-negative whole number.`);
    }
    return value;
  }

  private normalizeBoundaryDate(value: string, boundary: 'start' | 'end'): string {
    // Support YYYY-MM-DD date picker inputs cleanly as start/end of UTC day
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return boundary === 'start' ? `${value}T00:00:00.000Z` : `${value}T23:59:59.999Z`;
    }
    return this.parseIsoDateTime(value, boundary === 'start' ? 'startDate' : 'endDate');
  }
}
