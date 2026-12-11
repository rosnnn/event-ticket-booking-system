# Test & Coverage Report

**Project:** StagePass — Event Ticket Booking System  
**Date:** 2026-12-11  
**Test Runner:** Vitest v2.1.9 (Backend & Frontend) + Supertest + React Testing Library

---

## Summary

| Suite | Test Files | Tests Passed | Status |
| --- | --- | --- | --- |
| Backend API & Persistence (`backend/`) | 4 | 25 / 25 | Passed |
| Frontend React Components (`frontend/`) | 4 | 6 / 6 | Passed |
| **Total** | **8** | **31 / 31** | **All Passed** |

Both TypeScript builds (`backend`: `tsc`, `frontend`: `tsc -b && vite build`) also succeeded with zero errors.

---

## Backend Test Suite (`npm run test:coverage`)

All backend tests run against real, file-backed SQLite databases (`node:sqlite` `DatabaseSync`) created in isolated temporary directories per test suite (no in-memory databases).

### Test Files

1. `tests/database.test.ts` (**2 tests passed**)
   - Rejects `:memory:` SQLite configuration to enforce disk-backed persistence.
   - Verifies idempotent seeding of Admin user, Demo user, and 6 sample upcoming events.
2. `tests/auth.test.ts` (**7 tests passed**)
   - `POST /api/auth/register`: JWT issuance, email normalization, password hash omission, privilege escalation prevention (`role` forced to `'user'`), duplicate email `409 Conflict`, input validation `400`.
   - `POST /api/auth/login`: File-backed SQLite persistence across DB re-open, invalid credentials `401`, missing fields `400`.
3. `tests/events.test.ts` (**9 tests passed**)
   - JWT authentication guard (`401`) and Admin-only role guard (`403`) on `POST`, `PUT`, `DELETE`.
   - `POST /api/events`: creation with all required fields, unique `eventCode` enforcement (`409`), price/seat/field validation (`400`).
   - `GET /api/events` & `GET /api/events/search`: upcoming-only chronological listing, filtering by `name`, `venue`, `category`, date range, and price range.
   - `PUT /api/events/:id` & `DELETE /api/events/:id`: partial updates, self-code preservation vs cross-event `eventCode` conflict (`409`), deletion and `404` handling.
4. `tests/bookings.test.ts` (**7 tests passed**)
   - `POST /api/events/:id/book`: atomic seat decrement, booking-time `totalPrice` snapshot (`ticketPrice * tickets`), invalid/over-capacity ticket count rejection (`400`) without modifying seats, past-event booking rejection (`400`).
   - `POST /api/events/:id/add-seats`: admin-only seat addition and validation.
   - `GET /api/bookings/me` & `POST /api/bookings/:id/cancel`: user-scoped booking history with event details, seat restoration on cancellation, owner-only authorization (`403`), double-cancellation prevention (`400`), and post-start cancellation guard (`400`).

### Backend Code Coverage (`v8`)

| File / Module | % Stmts | % Branch | % Funcs | % Lines |
| --- | --- | --- | --- | --- |
| **All files** | **90.90%** | **78.76%** | **100.00%** | **90.90%** |
| `src/app.ts` | 95.65% | 100.00% | 100.00% | 95.65% |
| `src/config/env.ts` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/controllers/*` | 93.54% | 80.76% | 100.00% | 93.54% |
| `src/db/*` | 90.07% | 84.61% | 100.00% | 90.07% |
| `src/errors/AppError.ts` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/middleware/*` | 75.00% | 64.28% | 100.00% | 75.00% |
| `src/repositories/*` | 95.16% | 76.47% | 100.00% | 95.16% |
| `src/routes/*` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/services/*` | 88.92% | 79.78% | 100.00% | 88.92% |
| `src/utils/*` | 80.95% | 68.18% | 100.00% | 80.95% |

---

## Frontend Test Suite (`npm test`)

1. `src/tests/AuthPages.test.tsx` (**2 tests passed**)
   - Login form submission with credentials.
   - Registration form submission with name, email, and password.
2. `src/tests/EventsPage.test.tsx` (**2 tests passed**)
   - Upcoming events rendering and disabling the booking button when sold out (`seatsAvailable === 0`) or already started.
   - Booking modal ticket quantity selection, live total calculation (`$150.00`), and booking submission.
3. `src/tests/MyBookingsPage.test.tsx` (**1 test passed**)
   - Displays "Cancel Booking" only on confirmed upcoming bookings (hiding it for cancelled or past events) and invokes cancellation.
4. `src/tests/AdminPage.test.tsx` (**1 test passed**)
   - Renders event inventory and Add Seats modal submission for admin users.

