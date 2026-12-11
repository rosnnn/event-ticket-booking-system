import { DatabaseSync } from 'node:sqlite';
import { runInTransaction } from '../db/transaction';
import { ForbiddenError, NotFoundError, ValidationError } from '../errors/AppError';
import { BookingRecord, EventRecord } from '../models/types';
import { BookingWithEvent, IBookingRepository } from '../repositories/BookingRepository';
import { IEventRepository } from '../repositories/EventRepository';
import { parseWholeNumber } from '../utils/validation';

/**
 * Business logic for booking tickets, adding event seats, and cancelling bookings.
 */
export class BookingService {
  constructor(
    private readonly db: DatabaseSync,
    private readonly eventRepository: IEventRepository,
    private readonly bookingRepository: IBookingRepository
  ) {}

  bookTickets(userId: number, eventId: number, rawTickets: unknown): BookingRecord {
    const tickets = parseWholeNumber(rawTickets, 'tickets', 1);

    return runInTransaction(this.db, () => {
      const event = this.eventRepository.findById(eventId);
      if (!event) {
        throw new NotFoundError(`Event with id ${eventId} was not found.`);
      }

      if (Date.parse(event.dateTime) <= Date.now()) {
        throw new ValidationError('Cannot book tickets for an event that has already started or passed.');
      }

      const updatedEvent = this.eventRepository.adjustSeats(eventId, -tickets);
      if (!updatedEvent) {
        throw new ValidationError(
          `Not enough seats available. Requested ${tickets}, available ${event.seatsAvailable}.`
        );
      }

      const totalPrice = Math.round(event.ticketPrice * tickets * 100) / 100;
      return this.bookingRepository.create({
        userId,
        eventId,
        tickets,
        totalPrice,
        bookedAt: new Date().toISOString()
      });
    });
  }

  addSeats(eventId: number, rawSeats: unknown): EventRecord {
    const seats = parseWholeNumber(rawSeats, 'seats', 1);

    const existing = this.eventRepository.findById(eventId);
    if (!existing) {
      throw new NotFoundError(`Event with id ${eventId} was not found.`);
    }

    const updated = this.eventRepository.adjustSeats(eventId, seats);
    if (!updated) {
      throw new NotFoundError(`Event with id ${eventId} was not found.`);
    }
    return updated;
  }

  getUserBookings(userId: number): BookingWithEvent[] {
    return this.bookingRepository.findByUserWithEvents(userId);
  }

  cancelBooking(bookingId: number, userId: number): BookingRecord {
    return runInTransaction(this.db, () => {
      const booking = this.bookingRepository.findById(bookingId);
      if (!booking) {
        throw new NotFoundError(`Booking with id ${bookingId} was not found.`);
      }

      if (booking.userId !== userId) {
        throw new ForbiddenError('Only the user who made this booking can cancel it.');
      }

      if (booking.status === 'cancelled') {
        throw new ValidationError('Booking is already cancelled.');
      }

      const event = this.eventRepository.findById(booking.eventId);
      if (!event) {
        throw new NotFoundError(`Associated event with id ${booking.eventId} was not found.`);
      }

      if (Date.parse(event.dateTime) <= Date.now()) {
        throw new ValidationError('Cannot cancel a booking after the event has already started.');
      }

      const cancelled = this.bookingRepository.markCancelled(bookingId);
      if (!cancelled) {
        throw new ValidationError('Booking is already cancelled.');
      }

      this.eventRepository.adjustSeats(booking.eventId, booking.tickets);
      return cancelled;
    });
  }
}
