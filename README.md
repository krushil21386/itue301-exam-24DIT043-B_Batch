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

