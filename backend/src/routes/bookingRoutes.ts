import { Router } from 'express';
import { BookingController } from '../controllers/BookingController';
import { authenticate } from '../middleware/authMiddleware';

export function createBookingRouter(bookingController: BookingController): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/me', bookingController.myBookings);
  router.post('/:id/cancel', bookingController.cancel);

  return router;
}

