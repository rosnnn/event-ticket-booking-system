import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { initializeDatabase } from '../src/db/database';

describe('Auth API (POST /api/auth/register, POST /api/auth/login)', () => {
  let dbPath: string;
  let closeDb: () => void;
  let app: ReturnType<typeof createApp>;

  beforeAll(() => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'event-booking-auth-'));
    dbPath = path.join(tmpDir, 'test-auth.db');
  });

  beforeEach(() => {
    if (closeDb) {
      closeDb();
    }
    if (fs.existsSync(dbPath)) {
      fs.rmSync(dbPath, { force: true });
    }
    const db = initializeDatabase(dbPath);
    closeDb = () => db.close();
    app = createApp(db);
  });

  afterAll(() => {
    if (closeDb) {
      closeDb();
    }
    const dir = path.dirname(dbPath);
    if (fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user and returns a JWT token without password hash', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Alice Johnson',
          email: 'Alice@Example.com',
          password: 'Password123'
        });

      expect(response.status).toBe(201);
      expect(response.body.token).toEqual(expect.any(String));
      expect(response.body.user).toMatchObject({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'user'
      });
      expect(response.body.user.id).toBeDefined();
      expect(response.body.user.passwordHash).toBeUndefined();
      expect(response.body.user.password).toBeUndefined();
    });

    it('prevents privilege escalation when role is supplied in registration payload', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Sneaky User',
          email: 'sneaky@example.com',
          password: 'Password123',
          role: 'admin'
        });

      expect(response.status).toBe(201);
      expect(response.body.user.role).toBe('user');
    });

    it('rejects duplicate email registration with 409 Conflict', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Alice',
          email: 'alice@example.com',
          password: 'Password123'
        });

      const duplicate = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Alice Two',
          email: 'ALICE@example.com',
          password: 'Password456'
        });

      expect(duplicate.status).toBe(409);
      expect(duplicate.body.error).toMatch(/already/i);
    });

    it('rejects invalid email, missing name, or short password with 400', async () => {
      const badEmail = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Bob', email: 'not-an-email', password: 'Password123' });
      expect(badEmail.status).toBe(400);

      const shortPass = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Bob', email: 'bob@example.com', password: '123' });
      expect(shortPass.status).toBe(400);

      const missingName = await request(app)
        .post('/api/auth/register')
        .send({ name: '   ', email: 'bob@example.com', password: 'Password123' });
      expect(missingName.status).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in a registered user and persists credentials in the SQLite file', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Charlie',
          email: 'charlie@example.com',
          password: 'Password123'
        });

      // Re-open the SQLite file to verify disk persistence (not in-memory)
      closeDb();
      const reopenedDb = initializeDatabase(dbPath);
      closeDb = () => reopenedDb.close();
      const freshApp = createApp(reopenedDb);

      const loginResponse = await request(freshApp)
        .post('/api/auth/login')
        .send({
          email: 'CHARLIE@example.com',
          password: 'Password123'
        });

      expect(loginResponse.status).toBe(200);
      expect(loginResponse.body.token).toEqual(expect.any(String));
      expect(loginResponse.body.user).toMatchObject({
        name: 'Charlie',
        email: 'charlie@example.com',
        role: 'user'
      });
    });

    it('rejects invalid credentials with 401 Unauthorized', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Charlie',
          email: 'charlie@example.com',
          password: 'Password123'
        });

      const wrongPass = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'charlie@example.com',
          password: 'WrongPassword'
        });
      expect(wrongPass.status).toBe(401);

      const unknownUser = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nobody@example.com',
          password: 'Password123'
        });
      expect(unknownUser.status).toBe(401);
    });

    it('rejects missing email or password with 400 Bad Request', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: 'charlie@example.com' });

      expect(response.status).toBe(400);
    });
  });
});

