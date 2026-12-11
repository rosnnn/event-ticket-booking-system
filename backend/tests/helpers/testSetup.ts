import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { createApp } from '../../src/app';
import { initializeDatabase } from '../../src/db/database';
import { UserRepository } from '../../src/repositories/UserRepository';
import { hashPassword } from '../../src/utils/password';

export interface TestContext {
  dbPath: string;
  app: ReturnType<typeof createApp>;
  closeDb: () => void;
  cleanupDir: () => void;
}

export function createTestContext(prefix: string): TestContext {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  const dbPath = path.join(tmpDir, 'test.db');
  const db = initializeDatabase(dbPath);
  const app = createApp(db);

  return {
    dbPath,
    app,
    closeDb: () => db.close(),
    cleanupDir: () => {
      if (fs.existsSync(tmpDir)) {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    }
  };
}

export async function createAdminAndLogin(
  dbPath: string,
  app: ReturnType<typeof createApp>,
  email = 'admin@eventbook.com',
  password = 'AdminPassword123'
): Promise<{ token: string; userId: number }> {
  const db = initializeDatabase(dbPath);
  try {
    const repo = new UserRepository(db);
    const existing = repo.findByEmail(email);
    if (!existing) {
      const passwordHash = await hashPassword(password);
      repo.create({
        name: 'Test Admin',
        email,
        passwordHash,
        role: 'admin'
      });
    }
  } finally {
    db.close();
  }

  const res = await request(app).post('/api/auth/login').send({ email, password });
  return { token: res.body.token, userId: res.body.user.id };
}

export async function registerUserAndLogin(
  app: ReturnType<typeof createApp>,
  email = 'user@eventbook.com',
  password = 'UserPassword123',
  name = 'Test User'
): Promise<{ token: string; userId: number }> {
  const res = await request(app).post('/api/auth/register').send({ name, email, password });
  return { token: res.body.token, userId: res.body.user.id };
}

export function futureIso(daysFromNow: number): string {
  const date = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
  return date.toISOString();
}

export function pastIso(daysAgo: number): string {
  const date = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
  return date.toISOString();
}

