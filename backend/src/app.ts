import cors from 'cors';
import express, { Express } from 'express';
import { DatabaseSync } from 'node:sqlite';
import { env } from './config/env';
import { AuthController } from './controllers/AuthController';
import { errorHandler } from './middleware/errorHandler';
import { UserRepository } from './repositories/UserRepository';
import { createAuthRouter } from './routes/authRoutes';
import { AuthService } from './services/AuthService';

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
  const authService = new AuthService(userRepository);
  const authController = new AuthController(authService);

  app.use('/api/auth', createAuthRouter(authController));

  app.use(errorHandler);
  return app;
}
