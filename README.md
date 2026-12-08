# MediSlot — Clinic Appointment Booking System

Full-stack MERN application (`backend/` + `frontend/`) for **MediSlot**, a multi-speciality clinic appointment booking and visit management platform.

## Project Structure

- `backend/` — Express.js + Mongoose + JWT + `bcryptjs` + `node-cache` + custom `EventEmitter`
- `frontend/` — React + Vite + React Router + Axios (`VITE_API_URL`)

## Setup & Running Locally

### 1. Backend
```bash
cd backend
npm install
npm run seed   # Seeds demo users, 4 doctors, and 2 appointments
npm start      # Runs on http://localhost:5000
```

Demo accounts (password: `password123`):
- **Patient:** `patient@medislot.com`
- **Doctor:** `doctor@medislot.com`
- **Admin:** `admin@medislot.com`

### 2. Frontend
```bash
cd frontend
npm install
npm run dev    # Uses VITE_API_URL from frontend/.env
```

---

## Task 2: Lazy Loading & Measured Performance Evidence

`DoctorPanel` is loaded via `React.lazy(() => import('./pages/DoctorPanel'))` wrapped in `<Suspense fallback={...}>` with fallback `"Loading doctor tools…"`.

### (a) Bundle Size Comparison (`npm run build`)

| Build Configuration | Main JS Bundle | Main Bundle Size | Lazy `DoctorPanel` Chunk |
| --- | --- | --- | --- |
| Before lazy loading (static import) | `dist/assets/index-4xo2ig-z.js` | `336.07 kB` (gzip: `107.89 kB`) | None (bundled into main) |
| After lazy loading (`React.lazy` + `Suspense`) | `dist/assets/index-BN633Y4W.js` | `334.66 kB` (gzip: `108.16 kB`) | `dist/assets/DoctorPanel-C58lQpn-.js` (`3.36 kB`, gzip: `1.06 kB`) |

### (b) Build Output Evidence
Run `cd frontend && npm run build` to observe `dist/assets/DoctorPanel-*.js` emitted as a separate chunk.

### (c) Network Tab (Slow 3G) Evidence
1. Start backend (`cd backend && npm start`) and frontend (`cd frontend && npm run dev`).
2. Open Chrome DevTools → **Network** tab → set throttling to **Slow 3G** and filter by **JS**.
3. Log in as `doctor@medislot.com` and navigate to `/doctor` — `DoctorPanel.jsx` / `DoctorPanel-*.js` is fetched only when `/doctor` is opened.

---

## Task 3: Express REST API & Richardson Maturity Model

This API reaches **Richardson Maturity Model Level 2 (Resources + HTTP Verbs + Status Codes)**.
It exposes resource-oriented URIs (`/api/v1/doctors`, `/api/v1/appointments`), uses semantic HTTP methods (`GET`, `POST`, `PATCH`) with appropriate status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), and does not embed HATEOAS hypermedia links (Level 3).

---

## Task 5: Caching, Event-Driven Processing & Scaling Analysis

### (b) `GET /api/v1/doctors` Cache Response-Time Evidence (`node-cache`, 60s TTL)

| Trial | `X-Cache: MISS` (MongoDB) | `X-Cache: HIT` (`node-cache`) |
| --- | --- | --- |
| 1 | `70.76 ms` | `1.82 ms` |
| 2 | `5.29 ms` | `1.51 ms` |
| 3 | `5.93 ms` | `2.58 ms` |
| **Average** | **`27.33 ms`** | **`1.97 ms`** |

In-memory `node-cache` hits average `1.97 ms` compared to `27.33 ms` on MongoDB misses (~13.9x faster), because cached responses skip database network I/O and query execution entirely.

### (c) Non-Blocking EventEmitter Console Log Evidence

```text
[REMINDER] start [2026-12-08T09:45:23.675Z] Appt MS1796723123616626 | Dr. Kavita Joshi | 2026-12-25 11:30
[POST] [/api/v1/appointments] [201] [82.04 ms]
[REMINDER] done  [2026-12-08T09:45:25.683Z] SMS sent for Appt MS1796723123616626
```

`POST /api/v1/appointments` responds `201` in `82.04 ms` before `[REMINDER] done` completes 2 seconds later.

### (d) Multi-Instance Scaling Analysis (3 Backend Instances Behind a Load Balancer)

With 3 instances behind a load balancer, in-process `node-cache` causes stale reads across instances when one instance invalidates its local cache, so it should be replaced with a shared external cache like **Redis**. Similarly, an in-process `EventEmitter` cannot share events across instances and loses pending reminders on restart, so it should be replaced with a durable message queue/broker such as **BullMQ (Redis)** or **RabbitMQ**. For concurrent bookings of the same slot on different instances, the `findOne` clash check has a TOCTOU race condition and must be backed by MongoDB's **compound unique index** (`{ doctorId: 1, date: 1, timeSlot: 1 }`, mapping error `11000` to `409`) or an atomic transaction. Externalizing cache and background jobs keeps every API instance **stateless**, allowing the load balancer to route any request to any instance safely.


