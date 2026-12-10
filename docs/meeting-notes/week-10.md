# Test Team Meeting Notes – Week 10

**Project:** ChildConnect (SENG 383)
**Jira project:** SCRUM
**Team:** Sıla Yıldız, Nehir Arseven, Yiğit Zümbüloğlu
**Sprint:** end of Sprint 2; Sprint 3 starts on 7 December (07.12 – 13.12.2026)

---

## Week 10 (30 November – 6 December 2026)

### Meeting

| | |
|---|---|
| **Date** | 06.12.2026 |
| **Format** | <in person or online> |
| **Team** | Sıla Yıldız, Nehir Arseven, Yiğit Zümbüloğlu |

### Agenda

1. Status after the mid-term evaluation: what is done (M1–M4, M7, v0.1) and what is missing (M5, M6, M8)
2. Plan for the last weeks: the final evaluation is in Week 12, so the development work has to be finished in the coming week
3. Task distribution with dates for Sprint 3

### Work done this week

- Sıla merged the end-to-end tests for M1, M2 and M7 and updated the README on 6 December (SCRUM-59, SCRUM-60, PRs #12 and #13).
- The remaining work is M5, M6 and M8, the end-to-end tests for the 3 critical flows, the PMP-3 pull request (#11) with a conflict, the final SRS and SDD, and the meeting notes from Week 6 on.

### Decisions

- The development work is finished in Sprint 3 (7–13 December). Release v0.2 is planned for 13 December and v1.0 for the final week.
- **M5 comes first**, because the M8 summary uses the specialist entries.
- **Work distribution** (decided on 6 December):

  | Person | Work | Due |
  |---|---|---|
  | Sıla | Jira: close Sprint 1 and Sprint 2, open Sprint 3 | start of Sprint 3 |
  | Sıla | End-to-end tests for M1, M2 and M7, including Flow 2 (linking and unlinking a specialist) | 10 Dec |
  | Sıla | README update | before v0.2 |
  | Sıla | Release v0.2 | 13 Dec |
  | Sıla | PMP-4 | Sprint 3 |
  | Sıla | Final week: release v1.0, PMP-5, PMP-6 (retrospective), merge the final report | final week |
  | Nehir | Fix the conflict in the PMP-3 pull request (#11) and merge it | first |
  | Nehir | M5 – Specialist entries (backend, screen, tests) | 9 Dec |
  | Nehir | M6 – Documents (upload, list, download, tests) | 12 Dec |
  | Nehir | SRS final | 13 Dec |
  | Nehir | End-to-end tests for M5 and M6 | with M5 and M6 |
  | Nehir | Missing meeting notes from Week 6 on | 13 Dec |
  | Yiğit | Choose the AI provider (Gemini or GitHub Models); the CI keeps the mock mode | start of Sprint 3 |
  | Yiğit | M8 – Summary API and screen, with the "AI-generated" label and links to the sources | 12 Dec |
  | Yiğit | SDD final: architecture and API table updated with the endpoints of M5–M8 | 13 Dec |
  | Yiğit | End-to-end tests for M4 and M8, including Flow 1 (assigning and completing a task) | Sprint 3 |

- Everyone: each change goes in through a pull request, and the commit message starts with `SCRUM-xx`.
- Final week: the final report is written, everyone presents their own modules, and the demo is rehearsed before the final evaluation.

### Action items

| # | Action | Owner | Jira | Due |
|---|---|---|---|---|
| 1 | Resolve the conflict in PR #11 and merge PMP-3 | Nehir | SCRUM-53 | 2026-12-09 |
| 2 | M5 – Specialist entries (API, page, tests) | Nehir | SCRUM-63 to 65 | 2026-12-09 |
| 3 | M6 – Documents (API, page, tests) | Nehir | SCRUM-66 to 68 | 2026-12-12 |
| 4 | SRS final | Nehir | SCRUM-69 | 2026-12-13 |
| 5 | Meeting notes from Week 6 on | Nehir | SCRUM-70 | 2026-12-13 |
| 6 | End-to-end tests for M1, M2, M7 (Flow 2) | Sıla | SCRUM-59 | 2026-12-10 |
| 7 | Release v0.2 | Sıla | | 2026-12-13 |
| 8 | M8 – Summary API and screen | Yiğit | SCRUM-71 to 73 | 2026-12-12 |
| 9 | SDD final | Yiğit | SCRUM-75 | 2026-12-13 |
| 10 | End-to-end tests for M4 and M8 (Flow 1) | Yiğit | SCRUM-74 | Sprint 3 |

---
