# Test Team Meeting Notes – Week 6

**Project:** ChildConnect (SENG 383)
**Jira project:** SCRUM
**Team:** Sıla Yıldız, Nehir Arseven, Yiğit Zümbüloğlu
**Sprint:** Sprint 1 (Weeks 3–6, 14.10 – 08.11.2026)

---

## Week 6 (2–8 November 2026)

### Meeting

| | |
|---|---|
| **Date** | 08.11.2026 |
| **Format** | <in person or online> |
| **Team** | Sıla Yıldız, Nehir Arseven, Yiğit Zümbüloğlu |

### Agenda

1. Status of the work due on 8 November (SRS and SDD first versions, PMP-2, walking skeleton v0.0)
2. Task distribution for Week 7: M1–M4, first Playwright test in CI, PMP-3, missing SDD sections

### Work done this week

- **SDD.** The pull request with `docs/SDD.md`, the ER diagram and the seven UI wireframes (SCRUM-28) was merged on 2 November. The SRS and PMP were already in the repository since 24 October.
- **Walking skeleton (v0.0).** The first API test with the GitHub Actions CI (SCRUM-34, PR #3) and the README with the test instructions (SCRUM-35, PR #4) were merged on 3 November. Release `v0.0` was tagged on 3 November.
- **Meeting notes.** The notes of Weeks 4–5 were added to `docs/meeting-notes/week-4-5.md`.

### Decisions

- **Week 7 work distribution** (decided on 8 November):

  | Person | Work for Week 7 | Jira |
  |---|---|---|
  | Sıla | M1 – Login and roles: users table and demo users, login (bcrypt + JWT), `requireAuth` and `requireRole` middleware, login page and role-based routing, tests | SCRUM-40, 42 |
  | Sıla | M2 – Linking specialists: link, unlink and list specialists, `requireLinkedAccess` middleware, pages, tests | SCRUM-44 |
  | Nehir | M3 – Weekly schedule: add and list events, weekly view, previous and next week, read-only view for the child, tests | SCRUM-48 to 51 |
  | Nehir | First Playwright test, added to CI | SCRUM-52 |
  | Nehir | PMP-3 (mid-term progress review) | SCRUM-53 |
  | Yiğit | SDD: missing sections – architecture, M4 and M8 rows, API table, sequence diagrams | SCRUM-36 |
  | Yiğit | M4 – Tasks: assign a task, the child marks it done, the assigner's status list, the parent sees all tasks of the child, tests | SCRUM-54 to 57 |

- Every change goes into `main` through a reviewed pull request, and each commit starts with its Jira key.

### Action items

| # | Action | Owner | Jira | Due |
|---|---|---|---|---|
| 1 | M1 – Login and roles | Sıla | SCRUM-40, 42 | Week 7 |
| 2 | M2 – Linking specialists | Sıla | SCRUM-44 | Week 7 |
| 3 | M3 – Weekly schedule | Nehir | SCRUM-48 to 51 | Week 7 |
| 4 | First Playwright test in CI | Nehir | SCRUM-52 | Week 7 |
| 5 | PMP-3 | Nehir | SCRUM-53 | Week 7 |
| 6 | SDD: missing sections | Yiğit | SCRUM-36 | Week 7 |
| 7 | M4 – Tasks | Yiğit | SCRUM-54 to 57 | Week 7 |

---
