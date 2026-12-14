# Software Design Document (SDD)

**Team name:** ChildConnect  
**Version:** ☐ First version (Week 6) ☒ Final (Week 10)  
**Last updated:** 2026-12-14

---

## 1. Architecture Overview

ChildConnect is a single-page React (Vite) client that talks to a Node.js/Express REST API over JSON. The API is the only component that touches the SQLite database and the AI provider, so every access rule (JWT role check, parent/specialist/child link check) is enforced once, in the backend, instead of being duplicated in the UI. Authentication is stateless: the backend signs a JWT (2-hour expiry) at login and every later request carries it in the `Authorization` header, which lets the `requireAuth`, `requireRole` and `requireLinkedAccess` middleware reject a request before it reaches its route handler (NFR-04). Uploaded documents (M6) are kept as files in `backend/uploads/` (gitignored) under random names; the database stores only their metadata, and a file leaves the server only through the download endpoint after the same access check.

Every AI call goes through one backend module, `backend/src/ai.js`, so the rest of the app does not depend on the provider. The provider is the **Google Gemini API** (C-2, decided 2026-12-07): the module calls its REST `generateContent` endpoint with the key from the `AI_API_KEY` environment variable, which is read from the gitignored `backend/.env` file and never reaches the frontend or Git (FR-M8-08). With `AI_MODE=mock` the module returns a canned summary instead. The Jest suite, the Playwright run and CI always use this mode, so they need no key (FR-M8-06).

```mermaid
flowchart LR
    User["User (browser)"] --> Frontend["Frontend (React + Vite)"]
    Frontend -->|"JSON over HTTP + JWT"| Backend["Backend / REST API (Node.js + Express)"]
    Backend --> DB[("SQLite (better-sqlite3)")]
    Backend --> Files[("Uploaded files (backend/uploads/)")]
    Backend --> AI["AI module (backend/src/ai.js)"]
    AI -->|"AI_MODE=gemini + AI_API_KEY"| Gemini["Google Gemini API"]
    AI -.->|"AI_MODE=mock (tests, CI)"| Mock["Canned summary"]
```

### Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 19 + Vite |
| Backend | Node.js 22 + Express 5; JWT (`jsonwebtoken`) and `bcryptjs` for authentication |
| Database | SQLite through `better-sqlite3` |
| AI | Google Gemini API (REST `generateContent`, default model `gemini-3.5-flash-lite`, configurable with `GEMINI_MODEL`); mock mode for tests and CI |
| Testing | Jest + Supertest (backend unit and API tests, in-memory database; the run fails below 60% branch coverage), Playwright (end-to-end, against the seeded backend) |
| CI | GitHub Actions on every pull request: backend tests with the coverage gate, frontend build, Playwright end-to-end tests, all with `AI_MODE=mock` |

---

## 2. Module Design

All eight modules are implemented as described here. Every route except login goes through `requireAuth`; `requireRole` shuts out the roles a route is not meant for, and every `/children/:id/...` route adds `requireLinkedAccess` for the link check. The child's home screen (`ChildHome`) shows only the weekly schedule and the child's own tasks.

| Module | Status | Main components | Implements requirements |
|---|---|---|---|
| M1 | Implemented | **Frontend:** `LoginPage` (email and password, error message), `App` (keeps the JWT in `localStorage`, restores the session with `GET /auth/me`, logout), `RoleHome` (picks the home screen by role: `ParentHome`, `SpecialistHome` or `ChildHome`). **Backend:** `authRouter` (`POST /auth/login`, `GET /auth/me`), `auth.js` (`signToken` signs a JWT with a 2-hour expiry; `requireAuth` answers 401 for a missing, invalid or expired token and reads the role from the database, not from the client; `requireRole(...roles)` answers 403 for any other role), `users.js` (bcrypt password hashing). **Data:** `users` table. | FR-M1-01 … FR-M1-07 |
| M2 | Implemented | **Frontend:** `LinkedSpecialists` (parent: list of linked specialists, link form with email and specialist type, unlink with a confirm step, error for an unregistered email), `useMyChildren` hook and the "My children" list on `SpecialistHome`. **Backend:** `linksRouter` (`GET /specialist-types`, `GET /me/children`, `GET /children/:id`, `GET`/`POST /children/:id/specialists`, `DELETE /children/:id/specialists/:specialistId`; only the child's parent manages links), `links.js` (checks that the email belongs to a registered specialist, prevents duplicate links, and exports the `requireLinkedAccess` middleware shared by M2–M8: it reads the link from the database on every request, so an unlinked specialist gets 403 even with a valid JWT, and it sets `req.child`). **Data:** `specialist_links` table. | FR-M2-01 … FR-M2-07 |
| M3 | Implemented | **Frontend:** `WeeklySchedule` (Monday–Sunday grid, previous/next week, delete button on the user's own events, read-only for the child), `EventForm` (title, date, start and end time). **Backend:** `eventsRouter` (`GET /children/:id/events?week=`, `POST /children/:id/events`, `PUT /events/:id`, `DELETE /events/:id`; writes are for the parent and linked specialists only), `events.js` (`weekRange` turns any date into its Monday–Sunday week; validation of the date, `HH:MM` times and end after start; only the creator can edit or delete an event). **Data:** `events` table. | FR-M3-01 … FR-M3-06 |
| M4 | Implemented | **Frontend:** `AssignTaskForm` (title, description, development area from the fixed list, due date; parent and linked specialists), `TaskList` (one child's tasks; the child gets a "Mark done" button), `AssignedTasks` (the assigner's status list across all children). **Backend:** `tasksRouter` (`GET /children/:id/tasks`, `POST /children/:id/tasks` for the parent and linked specialists, `PATCH /tasks/:id/status` for the child only, `GET /me/assigned-tasks`), `tasks.js` (rejects a task without a title, valid area or due date; only the task's own child can mark it done, which also sets `done_at`). **Data:** `tasks` table. | FR-M4-01 … FR-M4-07 |
| M5 | Implemented | **Frontend:** `EntryForm` (date and observation text; specialist only), `EntryList` (the child's observations in date order with author and date, an "edited" mark on changed entries, and an Edit button only on the specialist's own entries), shown in `ChildEntries`: read-only on `ParentHome`, add and edit on `SpecialistHome`, never on `ChildHome`. **Backend:** `entriesRouter` (`GET /children/:id/entries` for the parent and linked specialists, `POST /children/:id/entries` for a linked specialist, `PUT /entries/:id` for the author; the child gets 403 from `requireRole`), `entries.js` (validation: a valid date and a non-empty text of at most 2000 characters; only the author can edit, and only while still linked to the child, otherwise 403; every edit sets `edited_at`, which is what the "edited" mark shows). **Data:** `specialist_entries` table. | FR-M5-01 … FR-M5-05 |
| M6 | Implemented | **Frontend:** `DocumentUpload` (file picker limited to PDF, JPEG and PNG; the browser checks the type and the 10 MB limit first for a quick message), `DocumentList` (newest first, with name, type, uploader and upload date; "Download" fetches the file with the JWT and saves it under its own name), shown in `ChildDocuments` on `ParentHome` and `SpecialistHome`, never on `ChildHome`. **Backend:** `documentsRouter` (`POST /children/:id/documents`, `GET /children/:id/documents`, `GET /documents/:id/download`, all for the parent and linked specialists; the upload body is the file itself with its name in the `X-File-Name` header, read with `express.raw` and a 10 MB limit only after the login and link checks, so no upload package is needed; for the download, `:id` is the document, so the link to its child is checked in `documents.js`), `documents.js` (the type is detected from the file's first bytes, not from its name or `Content-Type`: other types get 415 and files above 10 MB get 413; the file is saved in `backend/uploads/` under a random UUID name; the shown name is cleaned of folders and control characters; `stored_name` is never sent to the client; the download is sent with `X-Content-Type-Options: nosniff`). **Data:** `documents` table; the files themselves are on disk. | FR-M6-01 … FR-M6-05 |
| M7 | Implemented | **Frontend:** `WeeklyStatsCard` (week picker, total completion rate, rate per development area, "No tasks this week"), on `ParentHome` and `SpecialistHome`, never on `ChildHome`. **Backend:** `statsRouter` (`GET /children/:id/stats?week=` behind `requireAuth`, `requireRole('parent', 'specialist')` and `requireLinkedAccess`), `stats.js` (`computeWeeklyStats`, a pure function: tasks done ÷ tasks due in the week, in total and per area; unit tested). **Data:** reads the `tasks` table; no new table. | FR-M7-01 … FR-M7-05 |
| M8 | Implemented | **Frontend:** `AiSummaryCard` on `ParentHome` and `SpecialistHome` (week picker; a "Get AI summary" button, so a summary is generated only on request; the "AI-generated" badge; a note that it is a suggestion, not a diagnosis or treatment advice; the list of source records, each linking to its task in `TaskList`, event in `WeeklySchedule` or observation in `EntryList` through `#task-<id>`, `#event-<id>` or `#entry-<id>`; an error message when the summary is unavailable, while the rest of the page keeps working). **Backend:** `aiRouter` (`GET /children/:id/ai-summary?week=` behind `requireAuth`, `requireRole('parent', 'specialist')` and `requireLinkedAccess`), `summary.js` (`weekRecords`: the week's events, the tasks due in the week and the specialist observations dated in the week, of that child only, so the AI gets only records the requester may see; an observation is sent in full with its author, and its source link shows the first 60 characters), `ai.js`, the single AI module (`generateWeeklySummary`, `buildPrompt`): a separate system prompt for the parent and for the specialist, the same safety instruction in both (use only the given records, do not diagnose, decide or suggest treatment, write a suggestion, cite record ids), mock mode, the Gemini call with the key in the `x-goog-api-key` header and a 15-second timeout, 503 when no key is set, 502 when the provider fails, and an empty week answered without any model call. **Data:** no table: summaries are generated on request and not stored; the response carries `label`, `text` and `sources`. | FR-M8-01 … FR-M8-08 |

---

## 3. Data Model

There is no separate child table: a child is a `users` row with role `child` whose `parent_id` points to the parent's row, so the same row is used for the child's login. A specialist can read or write data about a child only while a `specialist_links` row exists (unique per child and specialist); deleting that row on "unlink" is what makes every later request fail (FR-M2-05). Dates are stored as `YYYY-MM-DD` text and times as `HH:MM`; timestamps are filled by SQLite (`datetime('now')`). A document row holds only the metadata; the file is on disk under `stored_name`. AI summaries are not stored.

```mermaid
erDiagram
    USERS ||--o{ USERS : "is parent of (parent_id)"
    USERS ||--o{ SPECIALIST_LINKS : "child has"
    USERS ||--o{ SPECIALIST_LINKS : "specialist is linked by"
    USERS ||--o{ EVENTS : "child has"
    USERS ||--o{ EVENTS : creates
    USERS ||--o{ TASKS : "child receives"
    USERS ||--o{ TASKS : assigns
    USERS ||--o{ SPECIALIST_ENTRIES : "child is observed in"
    USERS ||--o{ SPECIALIST_ENTRIES : writes
    USERS ||--o{ DOCUMENTS : "child has"
    USERS ||--o{ DOCUMENTS : uploads

    USERS {
        int id PK
        string name
        string email UK
        string password_hash
        string role "parent, specialist or child"
        int parent_id FK "set for a child: the parent's id"
    }
    SPECIALIST_LINKS {
        int id PK
        int child_id FK
        int specialist_id FK
        string specialist_type "teacher, psychologist, doctor, special education teacher or coach"
        datetime created_at
    }
    EVENTS {
        int id PK
        int child_id FK
        int created_by FK
        string title
        date event_date
        string start_time "HH:MM"
        string end_time "HH:MM"
    }
    TASKS {
        int id PK
        int child_id FK
        int assigned_by FK
        string title
        string description
        string development_area "Language, Motor, Social, Cognitive or Self-care"
        date due_date
        string status "pending or done"
        datetime done_at
    }
    SPECIALIST_ENTRIES {
        int id PK
        int child_id FK
        int created_by FK "the author"
        date entry_date
        string content "at most 2000 characters"
        datetime created_at
        datetime edited_at "set on every edit: the edited mark"
    }
    DOCUMENTS {
        int id PK
        int child_id FK
        int uploaded_by FK
        string name "shown name, cleaned"
        string file_type "pdf, jpeg or png"
        string stored_name "random name in backend/uploads/, never sent to the client"
        datetime uploaded_at
    }
```

---

## 4. API / Interfaces

| Method | Endpoint | Description | Who can call it | Module |
|---|---|---|---|---|
| POST | `/api/auth/login` | Log in with email and password; returns a JWT and the user | Anyone | M1 |
| GET | `/api/auth/me` | The logged-in user, from the token | Any logged-in user | M1 |
| GET | `/api/specialist-types` | The fixed list of specialist types | Any logged-in user | M2 |
| GET | `/api/me/children` | Parent: own children. Specialist: linked children | Parent, specialist | M2 |
| GET | `/api/children/:id` | Basic child info | Parent, linked specialist, the child | M2 |
| GET | `/api/children/:id/specialists` | List the specialists linked to the child | Parent | M2 |
| POST | `/api/children/:id/specialists` | Link a registered specialist to the child | Parent | M2 |
| DELETE | `/api/children/:id/specialists/:specialistId` | Unlink a specialist | Parent | M2 |
| GET | `/api/children/:id/events?week=` | The child's events for the Monday–Sunday week of the given date | Parent, linked specialist, the child | M3 |
| POST | `/api/children/:id/events` | Add an event | Parent, linked specialist | M3 |
| PUT | `/api/events/:id` | Edit an event | The event's creator | M3 |
| DELETE | `/api/events/:id` | Delete an event | The event's creator | M3 |
| GET | `/api/children/:id/tasks` | All of the child's tasks | Parent, linked specialist, the child | M4 |
| POST | `/api/children/:id/tasks` | Assign a task to the child | Parent, linked specialist | M4 |
| PATCH | `/api/tasks/:id/status` | Mark a task done | The task's own child | M4 |
| GET | `/api/me/assigned-tasks` | The tasks the logged-in user assigned, with status | Parent, specialist | M4 |
| GET | `/api/children/:id/entries` | The child's observations in date order, with author name and `edited_at` | Parent, linked specialist | M5 |
| POST | `/api/children/:id/entries` | Add an observation: `{ entry_date, content }` | Linked specialist | M5 |
| PUT | `/api/entries/:id` | Edit an observation: `{ entry_date, content }`; sets `edited_at` | The entry's author, while still linked | M5 |
| POST | `/api/children/:id/documents` | Upload one document: the body is the file, `X-File-Name` its name; PDF, JPEG or PNG up to 10 MB (415 for another type, 413 when too large) | Parent, linked specialist | M6 |
| GET | `/api/children/:id/documents` | The child's documents, newest first: name, type, uploader, upload date | Parent, linked specialist | M6 |
| GET | `/api/documents/:id/download` | The file itself, after checking the link to the document's child | Parent, linked specialist | M6 |
| GET | `/api/children/:id/stats?week=` | Task completion rate for the week, total and per development area | Parent, linked specialist | M7 |
| GET | `/api/children/:id/ai-summary?week=` | AI summary of the week for the caller's role: `{ week, label: "AI-generated", text, sources }`; 503 when no provider is configured, 502 when the provider fails | Parent, linked specialist | M8 |

All endpoints except `/api/auth/login` require `Authorization: Bearer <token>` and answer 401 without a valid one (FR-M1-06). Every `/children/:id/...` endpoint also goes through `requireLinkedAccess` (FR-M2-06): 404 for an unknown child, 403 for a user who is not the child, the child's parent or a linked specialist. Errors are returned as `{ "error": "<message>" }`; `?week=` accepts any date of the wanted week, and an invalid date gets 400.

---

## 5. Critical Flows

### Flow 1: Specialist assigns a task, child completes it

FR-M4-01, FR-M4-05, FR-M4-06, FR-M2-06 · end-to-end test: `frontend/e2e/tasks.spec.js`

```mermaid
sequenceDiagram
    actor S as Specialist
    actor C as Child
    participant FE as Frontend
    participant API as Backend API
    participant DB as SQLite

    S->>FE: Fill the task form (title, area, due date)
    FE->>API: POST /api/children/:id/tasks (JWT)
    API->>API: requireAuth, requireRole(parent, specialist), requireLinkedAccess
    API->>DB: INSERT INTO tasks (assigned_by = specialist, status = pending)
    DB-->>API: task row
    API-->>FE: 201 Created
    FE-->>S: Task appears in the child's task list as "pending"

    C->>FE: Open "My tasks"
    FE->>API: GET /api/children/:id/tasks (JWT)
    API->>DB: SELECT tasks WHERE child_id
    DB-->>API: tasks (status pending)
    API-->>FE: task list
    FE-->>C: Shows the task with a "Mark done" button

    C->>FE: Click "Mark done"
    FE->>API: PATCH /api/tasks/:id/status (JWT)
    API->>API: requireAuth, requireRole(child), task belongs to this child
    API->>DB: UPDATE tasks SET status = 'done', done_at = now
    DB-->>API: ok
    API-->>FE: 200 OK

    S->>FE: Open "Tasks I've assigned"
    FE->>API: GET /api/me/assigned-tasks (JWT)
    API->>DB: SELECT tasks WHERE assigned_by = specialist
    DB-->>API: tasks, including the completed one
    API-->>FE: task list
    FE-->>S: Sees the task with status "done"
```

### Flow 2: Parent unlinks a specialist

FR-M2-04, FR-M2-05, FR-M2-06 · end-to-end test: `frontend/e2e/linking.spec.js`

```mermaid
sequenceDiagram
    actor P as Parent
    actor S as Specialist
    participant FE as Frontend
    participant API as Backend API
    participant DB as SQLite

    P->>FE: Click "Unlink", then confirm
    FE->>API: DELETE /api/children/:id/specialists/:specialistId (JWT)
    API->>API: requireAuth, requireRole(parent), requireLinkedAccess
    API->>DB: DELETE FROM specialist_links WHERE child_id, specialist_id
    DB-->>API: row removed
    API-->>FE: 204 No Content
    FE-->>P: Specialist removed from the list

    S->>FE: Open "My children" (still holds the old, unexpired JWT)
    FE->>API: GET /api/me/children (JWT)
    API->>DB: SELECT children JOIN specialist_links WHERE specialist_id
    DB-->>API: no row for this child
    API-->>FE: list without the child
    FE-->>S: Child no longer listed

    S->>FE: Try to open the child directly
    FE->>API: GET /api/children/:id (JWT, still unexpired)
    API->>API: requireLinkedAccess re-reads specialist_links
    API-->>FE: 403 Forbidden
    FE-->>S: Access denied
```

### Flow 3: Parent gets the weekly AI summary

FR-M8-01 … FR-M8-07 · tests: `backend/tests/ai-summary.test.js`, `backend/tests/ai.test.js`, `frontend/e2e/ai-summary.spec.js`

```mermaid
sequenceDiagram
    actor P as Parent
    participant FE as Frontend (AiSummaryCard)
    participant API as Backend API (aiRouter)
    participant DB as SQLite
    participant AI as AI module (ai.js)
    participant G as Gemini API

    P->>FE: Pick a week, click "Get AI summary"
    FE->>API: GET /api/children/:id/ai-summary?week= (JWT)
    API->>API: requireAuth, requireRole(parent, specialist), requireLinkedAccess
    API->>DB: SELECT events, tasks and specialist entries of this child in the week (summary.js)
    DB-->>API: only records the parent is allowed to see
    API->>AI: generateWeeklySummary(role = parent, records)
    AI->>AI: buildPrompt: parent prompt + safety rules, records with their ids
    alt AI_MODE = mock (tests and CI)
        AI-->>API: canned summary text
    else AI_MODE = gemini
        AI->>G: POST models/gemini-3.5-flash-lite:generateContent (key in x-goog-api-key header)
        G-->>AI: summary text
        AI-->>API: summary text
    end
    API-->>FE: 200 { week, label: "AI-generated", text, sources }
    FE-->>P: "AI-generated" summary, suggestion note and links to its source records

    alt no AI_API_KEY configured
        API-->>FE: 503 { error }
        FE-->>P: Error message, the rest of the page keeps working
    else Gemini fails or times out (15 s)
        G--xAI: error
        API-->>FE: 502 { error }
        FE-->>P: Error message, the rest of the page keeps working
    end
```

Nothing is written to the database in this flow: a summary is generated on request and is not stored.

---

## 6. User Interface

| Screen | Image | Module |
|---|---|---|
| Login | `docs/img/ui-login.png` | M1 |
| Parent – weekly dashboard | `docs/img/ui-parent-dashboard.png` | M3, M4, M5, M7, M8 |
| Parent – linked specialists | `docs/img/ui-parent-specialists.png` | M2 |
| Parent – documents | `docs/img/ui-parent-documents.png` | M6 |
| Child – my tasks | `docs/img/ui-child-tasks.png` | M3, M4 |
| Specialist – child profile and new entry | `docs/img/ui-specialist-profile.png` | M5, M6, M8 |
| Specialist – assigning and tracking tasks | `docs/img/ui-specialist-tasks.png` | M4 |

---

## 7. Change Log

| Date | Change | By |
|---|---|---|
| 2026-11-01 | First version: SDD file opened, ER diagram, UI screen list, M3/M5/M6 module rows | Nehir |
| 2026-11-03 | M1/M2/M7 module rows | Sıla |
| 2026-11-10 | Architecture overview (Section 1); M4 and M8 module rows (Section 2); full API table for M1–M8 (Section 4); sequence diagrams for the 3 critical flows (Section 5) | Yiğit |
| 2026-11-10 | M4 implemented end to end (backend, frontend, tests) matching the Section 2 design. M8: `aiService` (`backend/src/ai.js`) implemented with its mock mode, per-role prompts and the safety instruction, matching the Section 2 row; the AI provider (Gemini API vs GitHub Models) is still undecided, so `aiRouter` and the real provider call are not built yet | Yiğit |
| 2026-12-07 | Final version (Week 10). AI provider decided: Google Gemini API (C-2); architecture text, diagram and technology stack updated. Module rows rewritten to match the code for M1–M4, M7 and M8, with a status column; M5 and M6 marked as planned. ER diagram matches the actual schema: no separate child table (a child is a `users` row with `parent_id`), `development_area` and `pending`/`done` on tasks, `created_at` on links, `entries`/`documents` planned, and no stored AI summary. API table: who can call each endpoint, and the M8 endpoint is `GET /children/:id/ai-summary` (was `POST`). Flow 3 updated to the real GET flow with the mock/Gemini branches and the 503/502 errors; test files listed for each flow | Yiğit |
| 2026-12-11 | Final version brought up to date after M5 and M6 were merged (SCRUM-63 … SCRUM-68): all eight modules are now marked as implemented. M5 and M6 module rows describe the code: the `specialist_entries` table with `edited_at` for the "edited" mark, and document uploads as a raw request body with `X-File-Name`, type detection from the file's bytes, 415/413 answers and files in `backend/uploads/` (no multer). ER diagram uses `specialist_entries` and `documents` as built. API table: M5 and M6 rows with request bodies and who can call them. The architecture diagram shows the upload folder, and the testing row shows the 60% branch coverage gate. The M8 row states that the summary still uses events and tasks only | Yiğit |
| 2026-12-14 | M8 now also summarises the specialist observations (M5) of the selected week: `summary.js` reads `specialist_entries`, and each observation is a source record linked to its place in `EntryList` (`#entry-<id>`). M8 row and Flow 3 updated; the "events and tasks only" note is removed | Yiğit |
