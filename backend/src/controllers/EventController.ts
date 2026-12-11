import { NextFunction, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { EventService } from '../services/EventService';
import { parsePositiveId } from '../utils/validation';

/**
 * HTTP controller for event endpoints.
 */
export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const event = this.eventService.createEvent(req.body ?? {});
      res.status(201).json({ event });
    } catch (error) {
      next(error);
    }
  };

  list = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const includePast = req.query.includePast === 'true' && req.user?.role === 'admin';
      const events = this.eventService.listUpcomingEvents(includePast);
      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  };

  search = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const includePast = req.query.includePast === 'true' && req.user?.role === 'admin';
      const events = this.eventService.searchEvents({
        name: typeof req.query.name === 'string' ? req.query.name : undefined,
        venue: typeof req.query.venue === 'string' ? req.query.venue : undefined,
        category: typeof req.query.category === 'string' ? req.query.category : undefined,
        startDate: typeof req.query.startDate === 'string' ? req.query.startDate : undefined,
        endDate: typeof req.query.endDate === 'string' ? req.query.endDate : undefined,
        minPrice: typeof req.query.minPrice === 'string' ? req.query.minPrice : undefined,
        maxPrice: typeof req.query.maxPrice === 'string' ? req.query.maxPrice : undefined,
        includePast
      });
      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  };

  update = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const id = parsePositiveId(req.params.id, 'event');
      const event = this.eventService.updateEvent(id, req.body ?? {});
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  };

  remove = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const id = parsePositiveId(req.params.id, 'event');
      this.eventService.deleteEvent(id);
      res.status(200).json({ message: 'Event deleted successfully.' });
    } catch (error) {
      next(error);
    }
  };
}
