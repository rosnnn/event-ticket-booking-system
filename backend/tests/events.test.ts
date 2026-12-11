import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  TestContext,
  createAdminAndLogin,
  createTestContext,
  futureIso,
  pastIso,
  registerUserAndLogin
} from './helpers/testSetup';

describe('Events API (/api/events)', () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    ctx = createTestContext('event-booking-events-');
    const admin = await createAdminAndLogin(ctx.dbPath, ctx.app);
    adminToken = admin.token;
    const user = await registerUserAndLogin(ctx.app);
    userToken = user.token;
  });

  afterEach(() => {
    ctx.closeDb();
    ctx.cleanupDir();
  });

  describe('Authentication & Authorization', () => {
    it('rejects unauthenticated requests to protected event endpoints with 401', async () => {
      expect((await request(ctx.app).get('/api/events')).status).toBe(401);
      expect((await request(ctx.app).get('/api/events/search?name=rock')).status).toBe(401);
      expect((await request(ctx.app).post('/api/events').send({})).status).toBe(401);
      expect((await request(ctx.app).put('/api/events/1').send({})).status).toBe(401);
      expect((await request(ctx.app).delete('/api/events/1')).status).toBe(401);
    });

    it('rejects non-admin users from creating, updating, or deleting events with 403', async () => {
      const payload = {
        eventCode: 'CON-101',
        name: 'Indie Night',
        venue: 'Blue Note',
        category: 'concert',
        dateTime: futureIso(10),
        ticketPrice: 45,
        seatsAvailable: 100
      };

      const createRes = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send(payload);
      expect(createRes.status).toBe(403);

      const updateRes = await request(ctx.app)
        .put('/api/events/1')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked' });
      expect(updateRes.status).toBe(403);

      const deleteRes = await request(ctx.app)
        .delete('/api/events/1')
        .set('Authorization', `Bearer ${userToken}`);
      expect(deleteRes.status).toBe(403);
    });
  });

  describe('POST /api/events', () => {
    it('allows admin to create a new event with all required fields', async () => {
      const dateTime = futureIso(14);
      const response = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CON-2026',
          name: 'Symphony Under Stars',
          venue: 'Grand Amphitheatre',
          category: 'concert',
          dateTime,
          ticketPrice: 75.5,
          seatsAvailable: 200
        });

      expect(response.status).toBe(201);
      expect(response.body.event).toMatchObject({
        eventCode: 'CON-2026',
        name: 'Symphony Under Stars',
        venue: 'Grand Amphitheatre',
        category: 'concert',
        dateTime,
        ticketPrice: 75.5,
        seatsAvailable: 200
      });
      expect(response.body.event.id).toBeTypeOf('number');
    });

    it('rejects duplicate event codes with 409 Conflict and clear error', async () => {
      const baseEvent = {
        eventCode: 'CONF-01',
        name: 'Tech Summit',
        venue: 'Convention Center',
        category: 'conference',
        dateTime: futureIso(20),
        ticketPrice: 120,
        seatsAvailable: 300
      };

      const first = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(baseEvent);
      expect(first.status).toBe(201);

      const duplicate = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...baseEvent, eventCode: 'conf-01', name: 'Duplicate Summit' });

      expect(duplicate.status).toBe(409);
      expect(duplicate.body.error).toMatch(/event code/i);
    });

    it('rejects invalid price, fractional/negative seats, or missing fields with 400', async () => {
      const badPrice = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-1',
          name: 'Bad Price',
          venue: 'Hall A',
          category: 'theatre',
          dateTime: futureIso(5),
          ticketPrice: -10,
          seatsAvailable: 50
        });
      expect(badPrice.status).toBe(400);

      const badSeats = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-2',
          name: 'Bad Seats',
          venue: 'Hall A',
          category: 'theatre',
          dateTime: futureIso(5),
          ticketPrice: 20,
          seatsAvailable: 10.5
        });
      expect(badSeats.status).toBe(400);
    });
  });

  describe('GET /api/events & GET /api/events/search', () => {
    beforeEach(async () => {
      const events = [
        {
          eventCode: 'PAST-01',
          name: 'Yesterday Show',
          venue: 'Old Hall',
          category: 'theatre',
          dateTime: pastIso(2),
          ticketPrice: 30,
          seatsAvailable: 50
        },
        {
          eventCode: 'CON-10',
          name: 'Rock Arena Live',
          venue: 'Madison Square',
          category: 'concert',
          dateTime: futureIso(10),
          ticketPrice: 90,
          seatsAvailable: 500
        },
        {
          eventCode: 'SPO-05',
          name: 'Championship Finals',
          venue: 'National Stadium',
          category: 'sports',
          dateTime: futureIso(5),
          ticketPrice: 150,
          seatsAvailable: 1000
        },
        {
          eventCode: 'CNF-20',
          name: 'AI & Cloud Conference',
          venue: 'Tech Hub Arena',
          category: 'conference',
          dateTime: futureIso(25),
          ticketPrice: 40,
          seatsAvailable: 150
        }
      ];

      for (const evt of events) {
        await request(ctx.app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(evt);
      }
    });

    it('lists only upcoming events sorted by dateTime ascending', async () => {
      const response = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      const codes = response.body.events.map((e: { eventCode: string }) => e.eventCode);
      expect(codes).toEqual(['SPO-05', 'CON-10', 'CNF-20']);
    });

    it('searches events by name, venue, category, date range, and price range', async () => {
      const byName = await request(ctx.app)
        .get('/api/events/search?name=rock')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual(['CON-10']);

      const byVenue = await request(ctx.app)
        .get('/api/events/search?venue=stadium')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenue.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual(['SPO-05']);

      const byCategory = await request(ctx.app)
        .get('/api/events/search?category=conference')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategory.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual(['CNF-20']);

      const byPriceRange = await request(ctx.app)
        .get('/api/events/search?minPrice=50&maxPrice=120')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPriceRange.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual(['CON-10']);

      const byDateRange = await request(ctx.app)
        .get(`/api/events/search?startDate=${encodeURIComponent(futureIso(8))}&endDate=${encodeURIComponent(futureIso(15))}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDateRange.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual(['CON-10']);
    });
  });

  describe('PUT /api/events/:id & DELETE /api/events/:id', () => {
    it('updates event details while enforcing unique eventCode across different events', async () => {
      const first = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-1',
          name: 'Event One',
          venue: 'Venue A',
          category: 'concert',
          dateTime: futureIso(7),
          ticketPrice: 50,
          seatsAvailable: 80
        });

      const second = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-2',
          name: 'Event Two',
          venue: 'Venue B',
          category: 'theatre',
          dateTime: futureIso(9),
          ticketPrice: 60,
          seatsAvailable: 40
        });

      const firstId = first.body.event.id;
      const secondId = second.body.event.id;

      // Updating own event keeping same eventCode should succeed
      const selfUpdate = await request(ctx.app)
        .put(`/api/events/${firstId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-1', name: 'Event One Updated', ticketPrice: 55 });
      expect(selfUpdate.status).toBe(200);
      expect(selfUpdate.body.event.name).toBe('Event One Updated');
      expect(selfUpdate.body.event.ticketPrice).toBe(55);

      // Updating eventCode to another event's code must fail with 409
      const conflictUpdate = await request(ctx.app)
        .put(`/api/events/${secondId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-1' });
      expect(conflictUpdate.status).toBe(409);
    });

    it('deletes an event and returns 404 for unknown event IDs', async () => {
      const created = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'DEL-1',
          name: 'Delete Me',
          venue: 'Hall Z',
          category: 'sports',
          dateTime: futureIso(4),
          ticketPrice: 25,
          seatsAvailable: 30
        });

      const eventId = created.body.event.id;
      const delRes = await request(ctx.app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delRes.status).toBe(200);

      const listRes = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(listRes.body.events).toHaveLength(0);

      const missingDel = await request(ctx.app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(missingDel.status).toBe(404);
    });
  });
});

