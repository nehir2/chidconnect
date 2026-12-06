# ChildConnect

AI-assisted child development platform – SENG 383 Software Project III, Çankaya University, Fall 2026.

Parents and specialists (teachers, psychologists, doctors, coaches) share one weekly schedule, task list and record of a child's progress. A role-based AI summary supports their decisions but never makes them.

**Current release:** [v0.1](https://github.com/nehir2/chidconnect/releases) – accounts and roles, specialist linking, weekly schedule, tasks and weekly statistics.

## Modules

| Module | What it does | Owner | Status |
|---|---|---|---|
| M1 – Login and roles | Email and password login (bcrypt + JWT), logout, a home screen for each role | Sıla Yıldız | Done |
| M2 – Linking specialists | A parent links or unlinks a registered specialist; every request about a child checks the current link | Sıla Yıldız | Done |
| M3 – Weekly schedule | Parents and linked specialists add, edit and delete events; the child sees the week read-only | Nehir Arseven | Done |
| M4 – Tasks | Parents and specialists assign tasks; the child marks them done; the assigner sees each status | Yiğit Zümbüloğlu | Done |
| M5 – Specialist entries | Specialists record observations about the child | Nehir Arseven | In progress |
| M6 – Documents | Reports and forms uploaded to the child's profile | Nehir Arseven | In progress |
| M7 – Weekly statistics | Completion rate in total and per development area; parent and specialists only | Sıla Yıldız | Done |
| M8 – Role-based AI summary | Weekly summary for each role, labelled as AI-generated, no diagnosis | Yiğit Zümbüloğlu | In progress (mock module done) |

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19 + Vite |
| Backend | Node.js + Express 5 |
| Database | SQLite (better-sqlite3) |
| Auth | bcrypt password hashes, JWT (2 h) |
| Tests | Jest + Supertest (API), Playwright (end-to-end) |
| CI | GitHub Actions |

## Run it locally

Requirements: **Node.js 22** (20 also works) and npm.

Open two terminals in the project folder.

**Terminal 1 – backend**

```bash
cd backend
npm install
npm run seed     # (re)creates the database with synthetic demo data
npm start        # API on http://localhost:4000
```

**Terminal 2 – frontend**

```bash
cd frontend
npm install
npm run dev      # app on http://localhost:5173
```

Open http://localhost:5173 and sign in with one of the demo accounts. To start again from the demo data, stop the backend (Ctrl+C) and run `npm run seed` and `npm start` again.

The frontend calls the backend at `http://localhost:4000`; set `VITE_API_URL` if it runs elsewhere. Backend settings (database path, JWT secret, AI mode) are listed in `backend/.env.example`.

### Demo accounts

All accounts use the password **`Password123!`**. The data is synthetic; no real personal data is used.

| Role | Email |
|---|---|
| Parent | parent@childconnect.test |
| Child | child@childconnect.test |
| Specialist (linked to the child) | specialist@childconnect.test |
| Specialist (not linked yet) | teacher@childconnect.test |

## Tests

**Backend (Jest + Supertest)** – uses an in-memory database:

```bash
cd backend
npm test
```

**End-to-end (Playwright)** – starts the seeded backend and the frontend by itself:

```bash
cd frontend
npx playwright install chromium   # first time only
npm run test:e2e
```

| File | Covers |
|---|---|
| `frontend/e2e/auth.spec.js` | M1: wrong password, home screen per role, session after reload, logout |
| `frontend/e2e/linking.spec.js` | M2: Flow 2 – link a specialist, specialist sees the child, unlink, access is gone; unregistered email |
| `frontend/e2e/weekly-schedule.spec.js` | M3: add an event, time validation, child's read-only week |
| `frontend/e2e/stats.spec.js` | M7: who sees the statistics, empty week, rate goes up when the child completes a task |

GitHub Actions runs the backend tests, the frontend build and the end-to-end tests on every pull request (`.github/workflows/ci.yml`).

## Project structure

```
backend/
  src/            Express app, database, one file per module (users, links, events, tasks, stats, ai)
  src/routes/     API routes
  tests/          Jest + Supertest tests
frontend/
  src/pages/      React screens and components
  e2e/            Playwright end-to-end tests
docs/             SRS, SDD, PMP, meeting notes and UI mock-ups
```

## Way of working

- Jira (Scrum, one epic per module) for planning; each change is a pull request that is reviewed before merging.
- Commit and pull request titles start with the Jira key, e.g. `SCRUM-44 Add specialist linking`.
- Releases are tagged on GitHub: v0.0 (walking skeleton), v0.1 (mid-term).

## Documents

- [Software Requirements Specification](docs/SRS.md)
- [Software Design Document](docs/SDD.md)
- [Project Management Plan](docs/PMP.md)
- [Meeting notes](docs/meeting-notes/)

## Team

| Name | GitHub |
|---|---|
| Sıla Yıldız | silay1 |
| Nehir Arseven | nehir2 |
| Yiğit Zümbüloğlu | zumbo06 |
