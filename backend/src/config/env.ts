import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config();

export const env = {
  port: Number(process.env.PORT) || 5000,
  jwtSecret: process.env.JWT_SECRET || 'dev-event-ticket-booking-secret-key',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  dbPath: process.env.DB_PATH || path.resolve(process.cwd(), 'data', 'events.db'),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173'
};

