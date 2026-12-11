import cors from 'cors';
import express, { Express } from 'express';
import { DatabaseSync } from 'node:sqlite';
import { env } from './config/env';
import { AuthController } from './controllers/AuthController';
import { EventController } from './controllers/EventController';
import { errorHandler } from './middleware/errorHandler';
import { EventRepository } from './repositories/EventRepository';
import { UserRepository } from './repositories/UserRepository';
import { createAuthRouter } from './routes/authRoutes';
import { createEventRouter } from './routes/eventRoutes';
import { AuthService } from './services/AuthService';
import { EventService } from './services/EventService';

/**
 * Builds and configures the Express application with injected SQLite database.
 */
export function createApp(db: DatabaseSync): Express {
  const app = express();

  app.use(cors({ origin: env.clientOrigin }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  const userRepository = new UserRepository(db);
  const eventRepository = new EventRepository(db);

  const authService = new AuthService(userRepository);
  const eventService = new EventService(eventRepository);

  const authController = new AuthController(authService);
  const eventController = new EventController(eventService);

  app.use('/api/auth', createAuthRouter(authController));
  app.use('/api/events', createEventRouter(eventController));

  app.use(errorHandler);
  return app;
}
