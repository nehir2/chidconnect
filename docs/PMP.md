# Project Management Plan (PMP)

| Section | Content | Required by |
|---|---|---|
| PMP-1 | Project, Jira setup, team and roles | Weeks 4–5 |
| PMP-2 | Work packages (epics) and sprint plan | Week 6 |
| PMP-3 | Progress review: mid-term (v0.1) | Week 7 |
| PMP-4 | Progress review: v0.2 | Week 8 |
| PMP-5 | Progress review: final (v1.0) | Week 10 |
| PMP-6 | Retrospective | Week 11 |

---

## PMP-1. Project and Team

### Project and Jira Setup

**Project in one sentence:** ChildConnect is a web-based decision support platform where parents and specialists share one weekly schedule, task list and record of observations about a child, with a role-based AI summary that supports, but never makes, their decisions.
**Jira project key:** SCRUM
**Jira board link:** https://childconnect-team.atlassian.net/jira/software/projects/SCRUM/boards/1

### Team and Roles

| Name | Jira / GitHub username | Role |
|---|---|---|
| Sıla Yıldız | Sıla Yıldız / silay1 | Developer – M1 Login and roles, M2 Linking specialists, M7 Weekly statistics · PMP owner · CI and README |
| Nehir Arseven | Nehir Arseven / nehir2 | Developer – M3 Weekly schedule, M5 Specialist entries, M6 Documents · SRS owner · Test team contact |
| Yiğit Zümbüloğlu | Yiğit Zümbüloğlu / zumbo06 | Developer – M4 Tasks, M8 Role-based AI summary · Design document owner · Walking skeleton |

---

## PMP-2. Plan

### Work Packages (Epics)

| Epic | Owner | Number of tasks | Planned sprint(s) |
|---|---|---|---|
| M1 – Login and roles | Sıla Yıldız | 0 | Sprint 2 |
| M2 – Linking specialists | Sıla Yıldız | 0 | Sprint 2 |
| M3 – Weekly schedule | Nehir Arseven | 0 | Sprint 2 |
| M4 – Tasks | Yiğit Zümbüloğlu | 5 | Sprint 1 (walking skeleton), Sprint 2 |
| M5 – Specialist entries | Nehir Arseven | 0 | Sprint 3 |
| M6 – Documents | Nehir Arseven | 0 | Sprint 3 |
| M7 – Weekly statistics | Sıla Yıldız | 0 | Sprint 3 |
| M8 – Role-based AI summary | Yiğit Zümbüloğlu | 1 | Sprint 1 (AI module skeleton), Sprint 3 |

Number of tasks is the count in Jira on 2026-11-03. The development tasks of M1–M3 and M4 are created at the Sprint 2 planning, and those of M5–M8 at the Sprint 3 planning; this table is updated in the progress reviews (PMP-3, PMP-4). Documentation work is tracked under two additional epics, SRS and DESIGN.

### Sprint Plan

| Sprint | Weeks | Sprint goal | Ends with |
|---|---|---|---|
| Sprint 1 | Weeks 3–6 (14.10 – 08.11.2026) | Jira and repository set up; SRS and SDD first version; PMP-1 and PMP-2; walking skeleton with a first test in CI | Walking skeleton (v0.0), Week 6 |
| Sprint 2 | Weeks 7–8/9 | M1–M4: login and roles, linking specialists, weekly schedule, tasks; first end-to-end test running in CI | Release v0.1, mid-term |
| Sprint 3 | Weeks 9–10 | M5–M8: specialist entries, documents, weekly statistics, AI summary with mock mode; end-to-end tests for the 3 critical flows; SRS and SDD final | Release v0.2, Week 10 |
| Sprint 4 | Weeks 11–12 | Fixes and polishing, an end-to-end test for each of M1–M8, final report, PMP-5 and PMP-6 | Release v1.0, final |

---

## PMP-3. Progress Review: Mid-term (v0.1)

**Jira board screenshot:**
 
<img width="3024" height="1964" alt="image" src="https://github.com/user-attachments/assets/631356d8-24ea-43c1-b171-35c4ac294916" />

| Epic | Planned for this point | Status (Done / In progress / Not started) |
|---|---|---|
| M1 – Login and roles | Done (Sprint 2) | Done: users, login API and auth middleware (SCRUM-40), login page and role routing (SCRUM-42) |
| M2 – Linking specialists | Done (Sprint 2) | Done: linking, unlinking, listing and the linked-access check (SCRUM-44) |
| M3 – Weekly schedule | Done (Sprint 2) | Done: events table and API (SCRUM-48), weekly view with previous and next week (SCRUM-49), child read-only view (SCRUM-50), tests (SCRUM-51) |
| M4 – Tasks | Done (Sprint 2) | Done: assigning a task, child marks it done, assigner's and parent's task lists, with tests (SCRUM-54 to SCRUM-57) |
| M5 – Specialist entries | Sprint 3 | Not started |
| M6 – Documents | Sprint 3 | Not started |
| M7 – Weekly statistics | Sprint 3 | Done: weekly completion rate in total and per development area (PR #9, epic SCRUM-17), pulled forward from Sprint 3 |
| M8 – Role-based AI summary | AI module skeleton (Sprint 1), rest in Sprint 3 | In progress: AI module with mock mode, per-role prompts and tests (SCRUM-38); the summary endpoint and the real provider call are not built yet |
| SRS and DESIGN (documents) | First versions (Sprint 1) | Done: first versions of the SRS and the SDD; both are updated as modules are built |
| First end-to-end test in CI | Sprint 2 | Done: Playwright tests for the weekly schedule run in GitHub Actions (SCRUM-52) |
 
**Changes to the plan (if any):**

- M3 and the first Playwright test were planned for Week 7 and were completed on 22 November, at the end of Week 8.
- M7 (weekly statistics) was pulled forward from Sprint 3 and is already done.
- The AI provider (Gemini API or GitHub Models) is not chosen yet. The decision is made at the Sprint 3 planning; until then the AI module runs in mock mode.
- Release v0.1 was tagged on 22 November, before the M3 weekly schedule page and the first end-to-end test were merged. Both are included in the next release.

---

## PMP-4. Progress Review: v0.2

**Status date:** 07.12.2026 – start of Sprint 3. Release v0.2 is planned for 13.12.2026.

**Jira board screenshot:**

![Jira board – Sprint 3, 07.12.2026](img/jira-sprint-3.png)

| Epic | Planned for this point | Status (Done / In progress / Not started) |
|---|---|---|
| M1 – Login and roles | Done in v0.1; end-to-end test | Done: 5 tasks (SCRUM-39 to SCRUM-43); end-to-end tests for login, role routing and logout (SCRUM-59) |
| M2 – Linking specialists | Done in v0.1; end-to-end test for Flow 2 | Done: 4 tasks (SCRUM-44 to SCRUM-47); end-to-end test for Flow 2 – parent unlinks a specialist (SCRUM-59) |
| M3 – Weekly schedule | Done in v0.1 | Done: 4 tasks (SCRUM-48 to SCRUM-51); weekly schedule page and end-to-end tests (SCRUM-52) |
| M4 – Tasks | Done in v0.1; end-to-end test for Flow 1 | Done: 9 tasks (SCRUM-31 to SCRUM-35, SCRUM-54 to SCRUM-57). End-to-end test for Flow 1 planned in Sprint 3 (SCRUM-74) |
| M5 – Specialist entries | Sprint 3 | Not started: API, page, tests (SCRUM-63 to SCRUM-65) |
| M6 – Documents | Sprint 3 | Not started: API, page, tests (SCRUM-66 to SCRUM-68) |
| M7 – Weekly statistics | Sprint 3 | Done ahead of plan (PR #9); end-to-end tests (SCRUM-59) |
| M8 – Role-based AI summary | Sprint 3 | In progress: AI module with mock mode (SCRUM-38). Provider choice, summary API, summary screen and tests, including Flow 3, planned (SCRUM-71 to SCRUM-74) |
| SRS and DESIGN (documents) | Final versions (Week 10) | In progress: first versions done; final versions planned in Sprint 3 (SCRUM-69, SCRUM-75) |
| End-to-end tests for the 3 critical flows | Week 10 | In progress: Flow 2 done (SCRUM-59); Flow 1 and Flow 3 planned (SCRUM-74) |

**Changes to the plan (if any):**

- The course schedule was updated: the final evaluation is on 21.12.2026, and PMP-4, PMP-5 and PMP-6 are due in weeks 8, 10 and 11.
- Sprint 2 ran until 23.11.2026. Between the mid-term evaluation and 06.12.2026 no development work was done, so the Week 10 deliverables (v0.2, final SRS and SDD) moved into Sprint 3.
- Sprint 1 and Sprint 2 were closed on 06.12.2026. Sprint 3 runs from 07.12 to 13.12.2026; its goal is to catch up with weeks 10–11: Release v0.2 (M1–M8), end-to-end tests for the critical flows, final SRS and SDD, PMP-4 to PMP-6. Sprint 4 (14.12 – 20.12.2026) ends with Release v1.0.
- The tasks of M5, M6 and M8 were created at the Sprint 3 planning, together with tasks for the final documents, the releases and PMP-4 to PMP-6.
- M5 is scheduled first in Sprint 3 because the M8 summary uses the specialist entries.

---

## PMP-5. Progress Review: Final (v1.0)

**Status date:** 11.12.2026 – end of Sprint 3. All eight modules are implemented and Release v0.2 is published; Release v1.0 is planned for 17.12.2026.

**Jira board screenshot:**

![Jira timeline – epics and sprints, 11.12.2026](img/jira-final.png)

| Epic | Planned for this point | Status (Done / In progress / Not started) |
|---|---|---|
| M1 – Login and roles | Done, with an end-to-end test | Done: login, role routing, logout; end-to-end tests in `auth.spec.js` |
| M2 – Linking specialists | Done, with an end-to-end test | Done: link, unlink, linked-access check; end-to-end test for Flow 2 in `linking.spec.js` |
| M3 – Weekly schedule | Done, with an end-to-end test | Done: events API and weekly page; end-to-end tests in `weekly-schedule.spec.js` |
| M4 – Tasks | Done, with an end-to-end test | Done: assign, complete, status lists; end-to-end test for Flow 1 in `tasks.spec.js` |
| M5 – Specialist entries | Done, with an end-to-end test | Done in Sprint 3 (SCRUM-63 to SCRUM-65): entries API and page; end-to-end test in `entries.spec.js` |
| M6 – Documents | Done, with an end-to-end test | Done in Sprint 3 (SCRUM-66 to SCRUM-68): upload, list, download; end-to-end tests in `documents.spec.js` |
| M7 – Weekly statistics | Done, with an end-to-end test | Done: weekly rate in total and per area, refresh after a new task; end-to-end tests in `stats.spec.js` |
| M8 – Role-based AI summary | Done, with an end-to-end test (Flow 3) | Done in Sprint 3 (SCRUM-71 to SCRUM-74): Gemini summary for parent and specialist, AI label, source links; end-to-end test for Flow 3 in `ai-summary.spec.js`. In progress in Sprint 4: adding specialist entries (M5) to the summary |
| SRS and DESIGN (documents) | Final versions | Done: SRS final with traceability (SCRUM-69), SDD final (SCRUM-75) |
| Releases | v0.0, v0.1, v0.2, v1.0 | v0.0 (03.11.2026), v0.1 (22.11.2026) and v0.2 (11.12.2026) done; v1.0 planned 17.12.2026 |

**Quality at this point:** 122 backend tests (Jest + Supertest) with 85.0% branch coverage (the CI gate is 60%), and Playwright end-to-end tests for every module M1–M8 and for the three critical flows. All three CI checks pass on main.

**Changes to the plan (if any):**

- Sprint 3 met its goal and closed early, on 11.12.2026: 19 of its 20 tasks are done, and this review moved to Sprint 4.
- Sprint 4 (12.12 – 20.12.2026) covers the specialist entries in the AI summary, Release v1.0, the demo video, the final report, the final presentation and the final peer review. The final evaluation is on 21.12.2026 in the lab.

---

## PMP-6. Retrospective

- What worked well in using Jira:
  - One epic per module with a named owner made it clear who was responsible for what, and the board showed at a glance which modules were done.
  - Starting every commit and pull request title with the Jira key (SCRUM-xx) linked the code to the tasks, so progress could be checked in both tools.
  - Pull requests with CI (backend tests, frontend build and, later, end-to-end tests) caught problems before they reached main.
  - Building shared pieces first – the auth middleware and the linked-access check from M1 and M2 – let M3, M4 and M7 reuse them instead of writing their own access rules.
- What we would do differently:
  - Keep the Jira board up to date continuously: statuses were sometimes updated days after the work, and Sprint 1 and Sprint 2 were closed late, on 06.12.2026.
  - Work at a steady weekly pace. There was a two-week gap after the mid-term evaluation, which pushed the Week 10 deliverables into Week 11.
  - Never push directly to main. One direct upload overwrote the weekly statistics screen, and the fix needed an extra pull request.
  - Wait for all CI checks to pass before merging a pull request.
  - Create the tasks of every module at the sprint planning; M7 was built without its own Jira tasks.
  - Choose external services, such as the AI provider, early instead of postponing the decision.