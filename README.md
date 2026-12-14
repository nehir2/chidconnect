# ChildConnect

AI-assisted child development platform – SENG 383 Software Project III, Çankaya University, Fall 2026.

Parents and specialists (teachers, psychologists, doctors, coaches) share one weekly schedule, task list and record of a child's progress. A role-based AI summary supports their decisions but never makes them.

**Current release:** [v1.0](https://github.com/nehir2/chidconnect/releases) – the final release: all eight modules M1–M8, an end-to-end test for each module and for the three critical flows, branch coverage above 60%.

## Modules

| Module | What it does | Owner | Status |
|---|---|---|---|
| M1 – Login and roles | Email and password login (bcrypt + JWT), logout, a home screen for each role | Sıla Yıldız | Done |
| M2 – Linking specialists | A parent links or unlinks a registered specialist; every request about a child checks the current link | Sıla Yıldız | Done |
| M3 – Weekly schedule | Parents and linked specialists add, edit and delete events; the child sees the week read-only | Nehir Arseven | Done |
| M4 – Tasks | Parents and specialists assign tasks; the child marks them done; the assigner sees each status | Yiğit Zümbüloğlu | Done |
| M5 – Specialist entries | A linked specialist adds, edits and lists dated observations about the child; the parent reads them; the child never sees them | Nehir Arseven | Done |
| M6 – Documents | Parents and linked specialists upload, list and download PDF or image files for the child; other file types are rejected; the child never sees them | Nehir Arseven | Done |
| M7 – Weekly statistics | Completion rate in total and per development area; parent and specialists only | Sıla Yıldız | Done |
| M8 – Role-based AI summary | Weekly summary written for the parent or the specialist by the Gemini API, built from the week's events, tasks and specialist observations, labelled AI-generated, with links to its source records; no diagnosis or treatment | Yiğit Zümbüloğlu | Done |

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19 + Vite |
| Backend | Node.js + Express 5 |
| Database | SQLite (better-sqlite3) |
| Auth | bcrypt password hashes, JWT (2 h) |
| AI | Google Gemini API (mock mode in tests and CI) |
| Tests | Jest + Supertest (API), Playwright (end-to-end) |
| CI | GitHub Actions |

## Run it locally

Requirements: **Node.js 22** (20.12 or newer also works) and npm.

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

The frontend calls the backend at `http://localhost:4000`; set `VITE_API_URL` if it runs elsewhere. Backend settings (AI provider, port, JWT secret, database path) go in `backend/.env`, which `npm start` reads automatically; `backend/.env.example` lists all of them.

### AI summary (Gemini API key)

The AI summary card (M8) needs a Google Gemini API key. Everything else works without one.

1. Create a free key at https://aistudio.google.com/apikey.
2. Paste it after `AI_API_KEY=` in `backend/.env`. If the file is missing, copy `backend/.env.example` to `backend/.env` first.
3. Restart the backend. It prints `AI mode: gemini (key set)`.

`backend/.env` is gitignored: never commit a key or paste it anywhere else. Without a key, the card shows "The AI summary is not set up on this server yet". To try the card without a key, set `AI_MODE=mock` in `backend/.env` to get a canned summary.

### Demo accounts

All accounts use the password **`Password123!`**. The data is synthetic; no real personal data is used.

| Role | Email |
|---|---|
| Parent | parent@childconnect.test |
| Child | child@childconnect.test |
| Specialist (linked to the child) | specialist@childconnect.test |
| Specialist (not linked yet) | teacher@childconnect.test |

## Tests

**Backend (Jest + Supertest)** – uses an in-memory database and the mock AI mode, so no API key is needed:

```bash
cd backend
npm test
```

`npm test` also measures code coverage of `backend/src` and prints a table; the HTML report is written to `backend/coverage/lcov-report/index.html`. **Branch coverage is 85.3%** (14.12.2026, 126 backend tests). The run fails if branch coverage drops below **60%**, the v1.0 requirement, so CI checks it on every pull request.

**End-to-end (Playwright)** – starts the seeded backend and the frontend by itself:

```bash
cd frontend
npx playwright install chromium   # first time only
npm run test:e2e
```

Playwright starts the backend with `AI_MODE=mock`. Locally it reuses a backend that is already running on port 4000, so stop your own backend first.

| File | Covers |
|---|---|
| `frontend/e2e/auth.spec.js` | M1: wrong password, home screen per role, session after reload, logout |
| `frontend/e2e/linking.spec.js` | M2: Flow 2 – link a specialist, specialist sees the child, unlink, access is gone; unregistered email |
| `frontend/e2e/weekly-schedule.spec.js` | M3: add an event, time validation, child's read-only week |
| `frontend/e2e/tasks.spec.js` | M4: Flow 1 – specialist assigns a task, child marks it done, specialist sees "done"; parent sees all tasks; child cannot assign |
| `frontend/e2e/entries.spec.js` | M5: a specialist adds an observation and can edit it, the parent reads it read-only, the child sees nothing |
| `frontend/e2e/documents.spec.js` | M6: a parent uploads a PDF and downloads it, a linked specialist sees it; another file type is rejected; the child has no documents section |
| `frontend/e2e/stats.spec.js` | M7: who sees the statistics, empty week, rate goes up when the child completes a task, refresh after assigning a task |
| `frontend/e2e/ai-summary.spec.js` | M8: "AI-generated" summary with source links for the parent and the specialist, a specialist observation of the week linked as a source, no card for the child, error message when the summary is unavailable |

GitHub Actions runs the backend tests, the frontend build and the end-to-end tests on every pull request (`.github/workflows/ci.yml`).

## Project structure

```
backend/
  src/            Express app, database, one file per module (users, links, events, tasks, stats, summary, ai)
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
- Releases are tagged on GitHub: v0.0 (walking skeleton), v0.1 (mid-term, M1–M4), v0.2 (M1–M8), v1.0 (final).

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
