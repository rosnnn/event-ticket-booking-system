import { NextFunction, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { BookingService } from '../services/BookingService';
import { parsePositiveId } from '../utils/validation';

/**
 * HTTP controller for booking and seat allocation endpoints.
 */
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const userId = this.requireUserId(req);
      const eventId = parsePositiveId(req.params.id, 'event');
      const booking = this.bookingService.bookTickets(userId, eventId, req.body?.tickets);
      res.status(201).json({ booking });
    } catch (error) {
      next(error);
    }
  };

  addSeats = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const eventId = parsePositiveId(req.params.id, 'event');
      const event = this.bookingService.addSeats(eventId, req.body?.seats);
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  };

  myBookings = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const userId = this.requireUserId(req);
      const bookings = this.bookingService.getUserBookings(userId);
      res.status(200).json({ bookings });
    } catch (error) {
      next(error);
    }
  };

  cancel = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const userId = this.requireUserId(req);
      const bookingId = parsePositiveId(req.params.id, 'booking');
      const booking = this.bookingService.cancelBooking(bookingId, userId);
      res.status(200).json({ booking });
    } catch (error) {
      next(error);
    }
  };

  private requireUserId(req: AuthenticatedRequest): number {
    if (!req.user) {
      throw new UnauthorizedError();
    }
    return req.user.userId;
  }
}

