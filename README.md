# StagePass — Event Ticket Booking System

A full-stack **Event Ticket Booking System** built with **Test-Driven Development (TDD)** following clean architecture and SOLID principles. Users can register, sign in, browse and filter upcoming events, book tickets with real-time seat tracking, and cancel upcoming bookings. Administrators can create, update, and delete events and allocate additional seats.

---

## Tech Stack

- **Backend:** Node.js (v24), TypeScript, Express, JWT (`jsonwebtoken`), `bcryptjs`, file-backed SQLite (`node:sqlite` `DatabaseSync`)
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router, Lucide Icons
- **Testing:** Vitest, Supertest, React Testing Library, `@vitest/coverage-v8`

---

## Architecture & Key Features

### Layered Backend Design (SOLID)
- **`src/db/`**: File-backed SQLite schema (`users`, `events`, `bookings` with foreign keys and `CHECK` constraints), `BEGIN IMMEDIATE` transaction wrapper (`transaction.ts`), and idempotent demo seeder (`seed.ts`). Explicitly rejects `:memory:` database paths.
- **`src/repositories/`**: `UserRepository`, `EventRepository`, and `BookingRepository` encapsulate all SQL persistence behind TypeScript interfaces.
- **`src/services/`**: `AuthService`, `EventService`, and `BookingService` enforce all business rules independently of HTTP transport.
- **`src/controllers/` & `src/routes/`**: Thin Express controllers and routers protected by `authenticate` and `requireAdmin` middleware.
- **`src/errors/` & `src/middleware/errorHandler.ts`**: Typed domain errors (`ValidationError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`) mapped to clean HTTP status codes.

### Business Rules Enforced
1. **Unique Event Code:** Case-insensitive uniqueness across events on both creation and update (`409 Conflict` on duplicate).
2. **Ticket Count Validation:** Must be a whole number `>= 1` and `<= seatsAvailable`; invalid requests are rejected (`400`) without altering seat counts.
3. **No Past Event Bookings:** Events whose `dateTime` has already passed cannot be booked.
4. **Transactional Booking Snapshot:** Each booking stores `userId`, `eventId`, `tickets`, `totalPrice` (`ticketPrice * tickets` captured at booking time), `bookedAt`, and `status` (`confirmed` | `cancelled`), decrementing `seatsAvailable` atomically.
5. **Cancellation Rules:** Only the user who created a booking may cancel it (`403` otherwise), only before the event starts, and never twice. Cancelling marks the booking `cancelled` and restores its tickets to `seatsAvailable`.

---

## API Endpoints

### Authentication
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new user account and receive a JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user credentials and receive a JWT |

### Events (Protected — Bearer JWT required)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/events` | User / Admin | List all upcoming events sorted by date/time |
| `GET` | `/api/events/search` | User / Admin | Filter by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| `POST` | `/api/events` | Admin only | Create a new event with unique `eventCode` |
| `PUT` | `/api/events/:id` | Admin only | Update event details |
| `DELETE` | `/api/events/:id` | Admin only | Delete an event |

### Bookings & Seats (Protected — Bearer JWT required)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/events/:id/book` | User / Admin | Book `{ "tickets": N }` seats for an upcoming event |
| `POST` | `/api/events/:id/add-seats` | Admin only | Add `{ "seats": N }` seats to an event |
| `GET` | `/api/bookings/me` | User / Admin | Retrieve the logged-in user's booking history |
| `POST` | `/api/bookings/:id/cancel` | Booking Owner | Cancel a confirmed booking before event start |

---

## Local Setup & Running the Application

### Prerequisites
- **Node.js** `>= 22.5` (tested on `v24.22.1` for built-in `node:sqlite`)
- **npm** `>= 10`

### 1. Backend Setup
```bash
cd backend
npm install
```

Optional environment configuration (defaults are provided in `src/config/env.ts`; see `backend/.env.example`):
```env
PORT=5000
JWT_SECRET=change-this-super-secret-jwt-key-in-production
JWT_EXPIRES_IN=7d
DB_PATH=./data/events.db
CLIENT_ORIGIN=http://localhost:5173
```

Start the backend API server (automatically initializes `data/events.db` and seeds sample accounts & events when starting on an empty database):
```bash
npm run dev
```
Or build and run the compiled production server:
```bash
npm run build
npm start
```

You can also run the idempotent seeder manually anytime:
```bash
npm run seed
```

### 2. Frontend Setup
In a second terminal:
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api/*` requests directly to `http://localhost:5000`.

### Seeded Demo Accounts
For convenience during evaluation, the Login page provides one-click **Demo User** and **Demo Admin** autofill buttons:
- **Admin Account:** `admin@eventbook.com` / `Admin@123`
- **Standard User Account:** `user@eventbook.com` / `User@123`

---

## Running Tests & Reports

### Backend Tests & Coverage
```bash
cd backend
npm test
npm run test:coverage
```

### Frontend Tests & Build
```bash
cd frontend
npm test
npm run build
```

See the full test execution summary and coverage breakdown in [docs/test-report.md](docs/test-report.md).

---

## Application UI & Screenshots

### Login & Digital Pass Preview
![StagePass Login Page](docs/screenshots/Login.png)

### Upcoming Events Dashboard & Discovery
![Upcoming Events Dashboard](docs/screenshots/Home.png)

### Ticket-Stub Cards & Sold-Out States
![Ticket Stub Cards and Sold-Out State](docs/screenshots/Home-1.png)

### My Passes (Bookings & Cancellation)
![My Bookings Page](docs/screenshots/Bookings.png)

### Key Screens Implemented
- **Login & Registration (`/login`, `/register`)**: Split showcase with a live glass ticket preview, inline error feedback, and one-click demo credentials.
- **Upcoming Events Dashboard (`/`)**: Live box-office counters, one-click category pills, spotlight search (`name`, `venue`), collapsible date/price filters, ticket-stub event cards, and an interactive Booking Modal with live total calculation. Events that are sold out or already started automatically disable the booking button.
- **My Bookings (`/bookings`)**: Horizontal digital pass cards showing booking-time total price, event details, status badges, and a **Cancel Booking** button shown exclusively for confirmed upcoming bookings.
- **Admin Console (`/admin`)**: Role-gated management console with KPI summary strip for creating events, editing event details, adding seats (`+ Add Seats`), and deleting events.

---

## My AI Usage

### AI Tools Used
- **Antigravity (Gemini):** Used as an interactive pair-programming and TDD assistant throughout the project lifecycle.

### How I Used AI
1. **Architecture & TDD Planning:** Collaborated to structure the backend into clean SOLID layers (`repositories`, `services`, `controllers`, `middleware`, `errors`) and map every business rule into explicit Red-Green-Refactor test cases before writing production code.
2. **Test-First Implementation:** Generated initial Supertest integration test suites (`auth.test.ts`, `events.test.ts`, `bookings.test.ts`) and React Testing Library component specs (`EventsPage.test.tsx`, `MyBookingsPage.test.tsx`, `AdminPage.test.tsx`, `AuthPages.test.tsx`), running each suite in the **RED** state prior to implementing the corresponding production code (**GREEN**) and extracting shared utilities (**REFACTOR**).
3. **Debugging & Edge-Case Resolution:**
   - Resolved Vitest's module resolution for Node 24's built-in `node:sqlite` module via `createRequire(__filename)` in `backend/src/db/database.ts`.
   - Caught and fixed a controlled numeric input bug in `BookingModal.tsx` discovered by React Testing Library (`user.clear()` + `user.type('3')` previously snapped back to `1` and produced `13`), switching to string-backed input state validated on submission.
4. **Frontend UI & Documentation:** Built the responsive Tailwind CSS interface and generated the test report and setup documentation.

### Reflection on AI Impact
Using AI in a strict Red-Green-Refactor loop significantly accelerated boilerplate creation (Express wiring, repository mapping, Tailwind layouts) while keeping correctness anchored in executable tests. Rather than accepting generated code blindly, running tests immediately caught subtle issues—such as Vite's `node:sqlite` resolution, strict `tsc` type checks, and numeric input UX bugs—allowing fast iteration with high confidence and 90.9% backend statement coverage.

### AI Prompt History
The full, unedited session transcript is stored in the [`prompts/`](prompts/) directory at the root of this repository.

