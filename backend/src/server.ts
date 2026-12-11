import { createApp } from './app';
import { env } from './config/env';
import { initializeDatabase } from './db/database';
import { seedDatabase } from './db/seed';

async function startServer(): Promise<void> {
  const db = initializeDatabase(env.dbPath);

  // Seed sample accounts and events only when starting against an empty database
  const row = db.prepare('SELECT COUNT(*) AS count FROM users').get();
  if (Number(row?.count ?? 0) === 0) {
    await seedDatabase(db);
  }

  const app = createApp(db);
  const server = app.listen(env.port, () => {
    console.log(`Event Ticket Booking API listening on http://localhost:${env.port}`);
  });

  const shutdown = (): void => {
    server.close(() => {
      db.close();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});

