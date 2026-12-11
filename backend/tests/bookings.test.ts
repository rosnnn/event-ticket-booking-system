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

describe('Bookings & Seat Management API', () => {
  let ctx: TestContext;
  let adminToken: string;
  let aliceToken: string;
  let bobToken: string;

  beforeEach(async () => {
    ctx = createTestContext('event-booking-bookings-');
    const admin = await createAdminAndLogin(ctx.dbPath, ctx.app);
    adminToken = admin.token;
    const alice = await registerUserAndLogin(ctx.app, 'alice@example.com', 'Password123', 'Alice');
    aliceToken = alice.token;
    const bob = await registerUserAndLogin(ctx.app, 'bob@example.com', 'Password123', 'Bob');
    bobToken = bob.token;
  });

  afterEach(() => {
    ctx.closeDb();
    ctx.cleanupDir();
  });

  async function createSampleEvent(overrides: Record<string, unknown> = {}) {
    const res = await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'BOOK-101',
        name: 'Jazz Evening',
        venue: 'City Hall',
        category: 'concert',
        dateTime: futureIso(10),
        ticketPrice: 49.99,
        seatsAvailable: 10,
        ...overrides
      });
    return res.body.event;
  }

  describe('POST /api/events/:id/book', () => {
    it('books tickets, calculates totalPrice at booking time, and decrements seatsAvailable', async () => {
      const event = await createSampleEvent({ ticketPrice: 49.99, seatsAvailable: 10 });

      const bookRes = await request(ctx.app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 3 });

      expect(bookRes.status).toBe(201);
      expect(bookRes.body.booking).toMatchObject({
        eventId: event.id,
        tickets: 3,
        totalPrice: 149.97,
        status: 'confirmed'
      });
      expect(bookRes.body.booking.bookedAt).toEqual(expect.any(String));

      // Verify seatsAvailable decreased from 10 to 7
      const eventsRes = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(eventsRes.body.events[0].seatsAvailable).toBe(7);

      // Even if admin later changes ticketPrice, existing booking keeps booking-time totalPrice
      await request(ctx.app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 99 });

      const myBookings = await request(ctx.app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(myBookings.body.bookings[0].totalPrice).toBe(149.97);
    });

    it('rejects invalid ticket counts (0, negative, decimal, > available) without altering seats', async () => {
      const event = await createSampleEvent({ seatsAvailable: 5 });

      for (const badPayload of [{ tickets: 0 }, { tickets: -2 }, { tickets: 1.5 }, { tickets: '2' }, {}]) {
        const res = await request(ctx.app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${aliceToken}`)
          .send(badPayload);
        expect(res.status).toBe(400);
      }

      const overCapacity = await request(ctx.app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 6 });
      expect(overCapacity.status).toBe(400);
      expect(overCapacity.body.error).toMatch(/seats/i);

      const eventsRes = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(eventsRes.body.events[0].seatsAvailable).toBe(5);
    });

    it('rejects booking an event whose date and time have already passed', async () => {
      const pastEvent = await createSampleEvent({
        eventCode: 'PAST-99',
        dateTime: pastIso(1),
        seatsAvailable: 20
      });

      const res = await request(ctx.app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/past|started/i);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows admin to add seats and rejects non-admin or invalid seat counts', async () => {
      const event = await createSampleEvent({ seatsAvailable: 10 });

      const forbidden = await request(ctx.app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ seats: 50 });
      expect(forbidden.status).toBe(403);

      const badSeats = await request(ctx.app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 });
      expect(badSeats.status).toBe(400);

      const added = await request(ctx.app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });
      expect(added.status).toBe(200);
      expect(added.body.event.seatsAvailable).toBe(60);
    });
  });

  describe('GET /api/bookings/me & POST /api/bookings/:id/cancel', () => {
    it('returns only the logged-in user bookings with event details', async () => {
      const event = await createSampleEvent({ seatsAvailable: 20, ticketPrice: 25 });

      await request(ctx.app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      await request(ctx.app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${bobToken}`)
        .send({ tickets: 4 });

      const aliceBookings = await request(ctx.app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(aliceBookings.status).toBe(200);
      expect(aliceBookings.body.bookings).toHaveLength(1);
      expect(aliceBookings.body.bookings[0]).toMatchObject({
        tickets: 2,
        totalPrice: 50,
        status: 'confirmed',
        event: {
          eventCode: 'BOOK-101',
          name: 'Jazz Evening',
          venue: 'City Hall'
        }
      });
    });

    it('cancels a booking, restores seats, prevents double-cancellation, and blocks other users', async () => {
      const event = await createSampleEvent({ seatsAvailable: 10 });

      const bookRes = await request(ctx.app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.booking.id;

      // Another user cannot cancel Alice's booking
      const bobCancel = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${bobToken}`);
      expect(bobCancel.status).toBe(403);

      // Alice cancels her booking
      const aliceCancel = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(aliceCancel.status).toBe(200);
      expect(aliceCancel.body.booking.status).toBe('cancelled');

      // Seats restored back to 10
      const eventsRes = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(eventsRes.body.events[0].seatsAvailable).toBe(10);

      // Cannot cancel twice
      const secondCancel = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(secondCancel.status).toBe(400);
      expect(secondCancel.body.error).toMatch(/already cancelled/i);
    });

    it('prevents cancelling a booking once the event has already started', async () => {
      // Create an event starting very soon (in 250ms), book immediately, then wait for start time to pass
      const soonDate = new Date(Date.now() + 250).toISOString();
      const event = await createSampleEvent({
        eventCode: 'SOON-1',
        dateTime: soonDate,
        seatsAvailable: 10
      });

      const bookRes = await request(ctx.app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });
      expect(bookRes.status).toBe(201);

      await new Promise((resolve) => setTimeout(resolve, 350));

      const lateCancel = await request(ctx.app)
        .post(`/api/bookings/${bookRes.body.booking.id}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(lateCancel.status).toBe(400);
      expect(lateCancel.body.error).toMatch(/started|past/i);
    });
  });
});

