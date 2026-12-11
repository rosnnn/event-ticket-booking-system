import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { initializeDatabase } from '../src/db/database';
import { seedDatabase } from '../src/db/seed';

describe('Database Initialization & Seeding', () => {
  it('rejects in-memory SQLite configuration', () => {
    expect(() => initializeDatabase(':memory:')).toThrow(/in-memory/i);
  });

  it('seeds admin, demo user, and sample events idempotently', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'event-booking-seed-'));
    const dbPath = path.join(tmpDir, 'seed.db');
    const db = initializeDatabase(dbPath);

    try {
      await seedDatabase(db);
      await seedDatabase(db); // second call must not duplicate rows

      const app = createApp(db);
      const adminLogin = await request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@eventbook.com', password: 'Admin@123' });

      expect(adminLogin.status).toBe(200);
      expect(adminLogin.body.user.role).toBe('admin');

      const eventsRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${adminLogin.body.token}`);
      expect(eventsRes.status).toBe(200);
      expect(eventsRes.body.events).toHaveLength(6);
    } finally {
      db.close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});

