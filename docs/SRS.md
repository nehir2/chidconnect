# Software Requirements Specification (SRS)

**Team name:** ChildConnect
**Version:** ☐ First version (draft) ☒ Final (Week 10)
**Last updated:** 2026-12-14

---

## 1. Introduction

**Purpose of the system:**
ChildConnect is a web-based decision support platform that brings the people involved in a child's development (parents and specialists such as teachers, psychologists, doctors, special education teachers and coaches) around one shared weekly schedule, task list and record of observations. An AI component summarizes the records of a week for each reader according to the reader's role. The AI supports decisions; it never makes them: every summary is shown as a suggestion together with the records it is based on, and a human decides.

**Users of the system:**

| User type | Description |
|---|---|
| Parent | Owns the child's data, sees all records of the child, and links or unlinks specialists. |
| Specialist | Teacher, psychologist, doctor, special education teacher or coach. Works only with the children they are linked to; an unlinked specialist can access no data about the child. |
| Child | Sees only their own tasks and schedule, and marks tasks as done. |

**Scope:** Release 1.0 covers modules M1–M8 below. Optional extensions (monthly views, recurring tasks, edit history, per-document sharing, AI task suggestions, notifications) have priority *Could* and are built only after M1–M8 pass the test team's tests. Out of scope: field-level permissions, e-mail invitations, an admin panel, mobile apps, cloud deployment, microservices and Docker.

**Constraints:**

| ID | Constraint |
|---|---|
| C-1 | The system is built with React (Vite), Node.js + Express, SQLite and JWT authentication. |
| C-2 | The AI component uses the Google Gemini API (decided 2026-12-07; default model `gemini-3.5-flash-lite`, configurable with `GEMINI_MODEL`) through a single backend module, with a mock mode for tests and CI. |
| C-3 | The application runs locally by following the README; no cloud deployment. |
| C-4 | Only synthetic data created by the seed script is used. |
| C-5 | The AI only summarizes; it never makes decisions or suggests a diagnosis or treatment. |

---

## 2. Functional Requirements

Priority: **Must** (required for v1.0) / **Should** (planned) / **Could** (if time allows).

### M1 – Login and roles

| ID | Requirement | Priority |
|---|---|---|
| FR-M1-01 | The system shall allow a registered user to log in with email and password. | Must |
| FR-M1-02 | The system shall reject a login with a wrong email or password and show an error message that does not reveal which of the two was wrong. | Must |
| FR-M1-03 | The system shall issue a signed JWT with an expiry time after a successful login; the token shall contain no password and no child records. | Must |
| FR-M1-04 | The system shall take the user's role (parent, specialist, child) from the account; the user shall not choose a role at login. | Must |
| FR-M1-05 | The system shall show each role only its own screens: the parent dashboard for parents, the linked children list for specialists, and the task screen for children. | Must |
| FR-M1-06 | The API shall return 401 for requests without a valid token and 403 for requests to an endpoint the user's role is not allowed to use. | Must |
| FR-M1-07 | The system shall allow the user to log out, removing the token from the client. | Should |

### M2 – Linking specialists

| ID | Requirement | Priority |
|---|---|---|
| FR-M2-01 | The parent shall be able to link a registered specialist to their child by entering the specialist's email and type (teacher, psychologist, doctor, special education teacher, coach). | Must |
| FR-M2-02 | The system shall show an error when the entered email does not belong to a registered specialist. | Must |
| FR-M2-03 | The parent shall be able to list the specialists linked to their child. | Must |
| FR-M2-04 | The parent shall be able to unlink a specialist after confirming the action. | Must |
| FR-M2-05 | A specialist shall see the list of children they are currently linked to. | Must |
| FR-M2-06 | For every API request about a child, the backend shall check the current specialist–child link; an unlinked specialist shall receive 403 even if their JWT has not expired. | Must |
| FR-M2-07 | The system shall prevent linking the same specialist to the same child twice. | Should |

### M3 – Weekly schedule

| ID | Requirement | Priority |
|---|---|---|
| FR-M3-01 | The parent and linked specialists shall be able to add an event for the child with a title, date, start time and end time. | Must |
| FR-M3-02 | The system shall list the child's events for a selected week (Monday–Sunday) in a weekly view. | Must |
| FR-M3-03 | The user shall be able to move to the previous and next week in the weekly view. | Must |
| FR-M3-04 | The child shall see their own events in read-only form. | Must |
| FR-M3-05 | The system shall reject an event whose end time is not after its start time. | Must |
| FR-M3-06 | The user who created an event shall be able to edit or delete it. | Should |

### M4 – Tasks

| ID | Requirement | Priority |
|---|---|---|
| FR-M4-01 | The parent and linked specialists shall be able to assign a task to the child with a title, description, development area and due date. | Must |
| FR-M4-02 | The system shall reject a task without a title, development area or due date. | Must |
| FR-M4-03 | The development area shall be chosen from a fixed list (Language, Motor, Social, Cognitive, Self-care). | Must |
| FR-M4-04 | The child shall see only their own tasks. | Must |
| FR-M4-05 | The child shall be able to mark a task as done. | Must |
| FR-M4-06 | The assigner shall see the tasks they assigned, with the status of each task (pending / done). | Must |
| FR-M4-07 | The parent shall see all tasks of their child, regardless of who assigned them. | Must |

### M5 – Specialist entries

| ID | Requirement | Priority |
|---|---|---|
| FR-M5-01 | A linked specialist shall be able to add a dated observation about the child. | Must |
| FR-M5-02 | The author shall be able to edit their own entry; an edited entry shall be shown with an "edited" mark. | Must |
| FR-M5-03 | A specialist shall not be able to edit entries written by another user. | Must |
| FR-M5-04 | The parent and linked specialists shall see the child's entries in date order. | Must |
| FR-M5-05 | The child shall not be able to see entries; the API shall return 403 to a child requesting them. | Must |

### M6 – Documents

| ID | Requirement | Priority |
|---|---|---|
| FR-M6-01 | The parent and linked specialists shall be able to upload a PDF or image file (JPG, PNG) for the child. | Must |
| FR-M6-02 | The system shall reject other file types and files larger than 10 MB. | Must |
| FR-M6-03 | The system shall list the child's documents with name, type, uploader and upload date. | Must |
| FR-M6-04 | Users linked to the child shall be able to download a document under its own name. | Must |
| FR-M6-05 | The child shall not see documents; the API shall return 403 to a child requesting them. | Must |

### M7 – Weekly statistics

| ID | Requirement | Priority |
|---|---|---|
| FR-M7-01 | The system shall compute the task completion rate for a selected week as the number of completed tasks divided by the number of tasks due in that week. | Must |
| FR-M7-02 | The system shall show the completion rate in total and separately for each development area. | Must |
| FR-M7-03 | When the selected week has no tasks, the system shall show "No tasks this week" instead of a rate. | Must |
| FR-M7-04 | The statistics shall be calculated by application code, not by the AI component. | Must |
| FR-M7-05 | The parent and linked specialists shall see the statistics; the child shall not. | Should |

### M8 – Role-based AI summary

| ID | Requirement | Priority |
|---|---|---|
| FR-M8-01 | The parent and linked specialists shall be able to request a summary of the selected week's records. | Must |
| FR-M8-02 | The system shall use a separate prompt for the parent and for the specialist. | Must |
| FR-M8-03 | The backend shall send the AI service only the records the requesting user is allowed to see. | Must |
| FR-M8-04 | The summary shall be labelled "AI-generated" and shall show links to the source records it is based on. | Must |
| FR-M8-05 | The prompt shall instruct the AI not to make decisions, diagnose or suggest treatment; the summary shall be presented as a suggestion only. | Must |
| FR-M8-06 | All AI calls shall go through a single backend module that has a mock mode used in tests and CI. | Must |
| FR-M8-07 | If the AI service fails, the system shall show an error message and the rest of the application shall keep working. | Must |
| FR-M8-08 | The AI provider's API key shall be stored only in the backend's environment variables and never in the frontend or in Git. | Must |

---

## 3. Non-Functional Requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-01 | Performance | Main pages load in under 2 seconds on a local machine with the seed data. |
| NFR-02 | Performance | With the real AI provider, a weekly summary is returned within 5 seconds; in mock mode immediately. |
| NFR-03 | Security | Passwords are stored hashed with bcrypt and are never returned by the API. |
| NFR-04 | Security | Role and specialist–child link checks are enforced in the backend on every API endpoint, not only by hiding elements in the UI. |
| NFR-05 | Privacy | Only synthetic data created by the seed script is used; no real personal data at any stage. |

---

## 4. Critical Flows and Acceptance Criteria

| Flow | Related requirements | Acceptance criteria |
|---|---|---|
| Flow 1: Specialist assigns a task, child completes it | FR-M4-01, FR-M4-05, FR-M4-06, FR-M2-06 | **Given** a specialist linked to a child is logged in, **When** the specialist assigns the task "Read for 20 minutes" and the child logs in and marks it as done, **Then** the specialist sees the task with status "done". |
| Flow 2: Parent unlinks a specialist | FR-M2-04, FR-M2-05, FR-M2-06 | **Given** a specialist linked to a child is logged in, **When** the parent unlinks the specialist, **Then** the child no longer appears in the specialist's list and the specialist's next request about the child returns 403. |
| Flow 3: Parent gets the weekly AI summary | FR-M8-01, FR-M8-03, FR-M8-04, FR-M8-06 | **Given** a week with records (events, tasks and specialist observations) and the AI module in mock mode, **When** the parent requests the weekly summary, **Then** a summary labelled "AI-generated" is shown with links to its source records. |

---

## 5. Use Case Diagram

```mermaid
flowchart LR
  Parent([Parent])
  Specialist([Specialist])
  Child([Child])

  subgraph ChildConnect
    login("Log in and log out - M1")
    link("Link and unlink specialists - M2")
    schedule("Add and view the weekly schedule - M3")
    assign("Assign tasks - M4")
    done("View tasks and mark them done - M4")
    entries("Write and read observations - M5")
    docs("Upload and download documents - M6")
    stats("View weekly statistics - M7")
    ai("Request the AI summary - M8")
  end

  Parent --- login & link & schedule & assign & entries & docs & stats & ai
  Specialist --- login & schedule & assign & entries & docs & stats & ai
  Child --- login & schedule & done
```

---

## 6. Traceability

Each requirement is traced to the code that implements it and to the tests that verify it. Backend tests are in `backend/tests/` (Jest + Supertest), end-to-end tests in `frontend/e2e/` (Playwright). Every endpoint below is behind `requireAuth`; the role and specialist–child link checks are `requireRole` and `requireLinkedAccess` in `backend/src/auth.js` and `backend/src/links.js`.

| Requirement | Implemented in | Verified by |
|---|---|---|
| FR-M1-01 | `routes/auth.js` (`POST /api/auth/login`), `LoginPage.jsx` | `auth.test.js`, `auth.spec.js` |
| FR-M1-02 | `routes/auth.js` | `auth.test.js` (same error for wrong password and unknown email), `auth.spec.js` |
| FR-M1-03 | `auth.js` (token signing) | `auth.test.js` (token holds role and expiry, no password) |
| FR-M1-04 | `routes/auth.js`, `users.js` | `auth.test.js`, `auth.spec.js` |
| FR-M1-05 | `RoleHome.jsx`, `App.jsx` | `auth.spec.js` (each role lands on its own home screen) |
| FR-M1-06 | `auth.js` (`requireAuth`, `requireRole`) | `auth.test.js` (401 and 403) |
| FR-M1-07 | `App.jsx` (log out) | `auth.spec.js` (logout ends the session) |
| FR-M2-01 | `routes/links.js`, `links.js`, `LinkedSpecialists.jsx` | `links.test.js`, `linking.spec.js` |
| FR-M2-02 | `routes/links.js` | `links.test.js` (unknown specialist email returns 404), `linking.spec.js` |
| FR-M2-03 | `routes/links.js`, `LinkedSpecialists.jsx` | `links.test.js`, `linking.spec.js` |
| FR-M2-04 | `routes/links.js` | `links.test.js` (Flow 2), `linking.spec.js` (Flow 2) |
| FR-M2-05 | `routes/links.js` (`GET /api/me/children`), `RoleHome.jsx` | `links.test.js`, `linking.spec.js` |
| FR-M2-06 | `links.js` (`requireLinkedAccess`) | `links.test.js` (Flow 2), 403 tests in every module's test file |
| FR-M2-07 | `links.js`, `routes/links.js` | `links.test.js` (same specialist cannot be linked twice) |
| FR-M3-01 | `routes/events.js`, `events.js`, `EventForm.jsx` | `events.test.js`, `weekly-schedule.spec.js` |
| FR-M3-02 | `events.js` (`weekRange`), `WeeklySchedule.jsx` | `events.test.js`, `weekly-schedule.spec.js` |
| FR-M3-03 | `WeeklySchedule.jsx` | `events.test.js` (previous and next week), `weekly-schedule.spec.js` |
| FR-M3-04 | `routes/events.js`, `WeeklySchedule.jsx` | `events.test.js` (child is read-only), `weekly-schedule.spec.js` |
| FR-M3-05 | `events.js` | `events.test.js` (end time not after start returns 400), `weekly-schedule.spec.js` |
| FR-M3-06 | `routes/events.js` (`PUT`, `DELETE /api/events/:id`) | `events.test.js` (editing and deleting an event) |
| FR-M4-01 | `routes/tasks.js`, `tasks.js`, `AssignTaskForm.jsx` | `tasks.test.js`, `tasks.spec.js` (Flow 1) |
| FR-M4-02 | `tasks.js` | `tasks.test.js` (missing fields return 400), `tasks.spec.js` |
| FR-M4-03 | `tasks.js` | `tasks.test.js` (unknown development area returns 400) |
| FR-M4-04 | `routes/tasks.js`, `TaskList.jsx` | `tasks.test.js`, `tasks.spec.js` |
| FR-M4-05 | `routes/tasks.js`, `TaskList.jsx` | `tasks.test.js`, `tasks.spec.js` (Flow 1) |
| FR-M4-06 | `routes/tasks.js` (`GET /api/me/assigned-tasks`), `AssignedTasks.jsx` | `tasks.test.js`, `tasks.spec.js` (Flow 1) |
| FR-M4-07 | `routes/tasks.js`, `TaskList.jsx` | `tasks.test.js`, `tasks.spec.js` |
| FR-M5-01 | `routes/entries.js`, `entries.js`, `EntryForm.jsx` | `entries.test.js`, `entries.spec.js` |
| FR-M5-02 | `routes/entries.js` (`PUT /api/entries/:id`), `EntryList.jsx` | `entries.test.js`, `entries.spec.js` |
| FR-M5-03 | `entries.js` (author check) | `entries.test.js` |
| FR-M5-04 | `routes/entries.js`, `EntryList.jsx` | `entries.test.js`, `entries.spec.js` |
| FR-M5-05 | `routes/entries.js` (`requireRole`) | `entries.test.js`, `entries.spec.js` |
| FR-M6-01 | `routes/documents.js`, `documents.js`, `DocumentUpload.jsx` | `documents.test.js`, `documents.spec.js` |
| FR-M6-02 | `documents.js` (file type from the first bytes, 10 MB limit) | `documents.test.js`, `documents.spec.js` |
| FR-M6-03 | `routes/documents.js`, `DocumentList.jsx` | `documents.test.js`, `documents.spec.js` |
| FR-M6-04 | `routes/documents.js` (`GET /api/documents/:id/download`), `DocumentList.jsx` | `documents.test.js`, `documents.spec.js` |
| FR-M6-05 | `routes/documents.js` (`requireRole`) | `documents.test.js`, `documents.spec.js` |
| FR-M7-01 | `stats.js` (`computeWeeklyStats`) | `stats.test.js`, `stats.spec.js` |
| FR-M7-02 | `stats.js`, `WeeklyStatsCard.jsx` | `stats.test.js`, `stats.spec.js` |
| FR-M7-03 | `stats.js`, `WeeklyStatsCard.jsx` | `stats.test.js`, `stats.spec.js` ("No tasks this week") |
| FR-M7-04 | `stats.js` (plain code, no AI call) | `stats.test.js` |
| FR-M7-05 | `routes/stats.js`, `WeeklyStatsCard.jsx` | `stats.test.js`, `stats.spec.js` |
| FR-M8-01 | `routes/ai.js` (`GET /api/children/:id/ai-summary`), `AiSummaryCard.jsx` | `ai-summary.test.js`, `ai-summary.spec.js` |
| FR-M8-02 | `ai.js` (`buildPrompt`) | `ai.test.js`, `ai-summary.test.js` |
| FR-M8-03 | `summary.js`, `routes/ai.js` | `ai-summary.test.js` (only this child's events, tasks and observations of the week reach the model; 403 for others) |
| FR-M8-04 | `ai.js`, `AiSummaryCard.jsx` | `ai.test.js`, `ai-summary.spec.js` |
| FR-M8-05 | `ai.js` (prompt rules) | `ai.test.js`, `ai-summary.spec.js` |
| FR-M8-06 | `ai.js` (mock mode, `AI_MODE`) | `ai.test.js`; the test setup and CI use mock mode |
| FR-M8-07 | `ai.js`, `routes/ai.js` | `ai-summary.test.js` (503 and 502), `ai-summary.spec.js` |
| FR-M8-08 | `ai.js` (key from `AI_API_KEY`, gitignored `backend/.env`) | `ai.test.js` (key sent in a header, 503 without a key) |
| NFR-01, NFR-02 | — | Not measured by an automated test |
| NFR-03 | `users.js` (bcrypt hash), `routes/auth.js` | `auth.test.js` |
| NFR-04 | `requireRole` and `requireLinkedAccess` on every route | 403 tests in every module's test file |
| NFR-05 | `seed.js` | Code review: the seed script is the only data source |

## 7. Change Log

| Date | Change | By |
|---|---|---|
| 2026-10-24 | First version (draft): introduction, scope, NFRs, critical flows | Nehir Arseven |
| 2026-10-24 | Converted to course template; tech stack aligned with assignment (SQLite, Gemini/GitHub Models); testable requirements for M1–M8 added | Sıla Yıldız |
| 2026-11-01 | Walking skeleton (v0.0) implemented: React (Vite) frontend, Express backend, SQLite database and seed script, `GET /api/tasks`; page lists the seeded task end-to-end. FR-M4-xx reviewed against this slice and confirmed testable with priorities; FR-M4-04/06/07 (read-only listing) are the only M4 requirements this slice touches — create/assign, validation, status updates and role-based access (FR-M4-01/02/03/05) are not yet built. FR-M8-xx left as-is for the M8 sprint. | Yiğit Zümbüloğlu |
| 2026-11-10 | M4 fully implemented (assign, child marks done, assigner's status list, parent sees all tasks) with tests, satisfying FR-M4-01 … FR-M4-07. M8: single backend AI module (`backend/src/ai.js`) added with a mock mode used by tests and CI (FR-M8-06), per-role prompts (FR-M8-02), the "AI-generated" label with source-record links (FR-M8-04) and the no-diagnosis/no-treatment instruction (FR-M8-05); the real provider call (C-2: Gemini API vs GitHub Models) is not chosen yet and is stubbed to fail gracefully (FR-M8-07) until it is. The `/api/children/:id/ai-summary` endpoint itself (FR-M8-01) is deferred until M3/M5 exist to supply real records. | Yiğit Zümbüloğlu |
| 2026-12-07 | C-2 decided: the AI provider is the Google Gemini API (free tier through Google AI Studio, plain REST call, no extra SDK); the key is read from `AI_API_KEY` in the gitignored `backend/.env` (FR-M8-08), and tests and CI keep `AI_MODE=mock` (FR-M8-06). `GET /api/children/:id/ai-summary` added (FR-M8-01): it summarises the selected week's events (M3) and tasks (M4) for the parent or a linked specialist only (FR-M8-03), and returns 503 without a configured provider or 502 when the provider fails, while the rest of the API keeps working (FR-M8-07). M5 specialist entries do not exist yet; they join the summary when M5 adds them. Summary card added to the parent and specialist screens; Flow 1 and Flow 3 now have Playwright end-to-end tests. FR-M4-xx and FR-M8-xx re-checked: each is testable and has a priority. | Yiğit Zümbüloğlu |
| 2026-12-09 | M5 fully implemented: `specialist_entries` table; `GET` and `POST /api/children/:id/entries` and `PUT /api/entries/:id`, all behind login, a specialist must be linked to the child and only the author can edit (FR-M5-01 … FR-M5-04); the child gets 403 (FR-M5-05). Entries section added to the parent (read-only) and specialist (add and edit) screens, with 16 Jest + Supertest tests and one Playwright end-to-end test. FR-M5-xx re-checked: each is testable and has a priority. | Nehir Arseven |
| 2026-12-11 | SRS marked Final. M6 implemented: `documents` table and `GET` and `POST /api/children/:id/documents`, `GET /api/documents/:id/download`, all behind login and the specialist–child link check (FR-M6-01 … FR-M6-05); files are read from the request body, their type is decided from the file's first bytes and files above 10 MB are refused with 413. Documents section added to the parent and specialist screens, with 19 Jest + Supertest tests and 3 Playwright end-to-end tests. FR-M6-04 reworded from "view and download" to "download" to match the screen, which offers a download button only. Use case diagram (section 5) and traceability section (section 6) added; the change log became section 7. M1–M8 are all implemented; every requirement is traced to its code and tests. | Nehir Arseven |
| 2026-12-14 | FR-M8-01 and FR-M8-03 completed for M5: the AI summary now also uses the specialist observations dated in the selected week (`summary.js`), each shown as a source record that links to the observation (FR-M8-04). Flow 3 and the FR-M8-03 trace row updated; Jest tests check that only this child's records of that week reach the model. | Yiğit Zümbüloğlu |
