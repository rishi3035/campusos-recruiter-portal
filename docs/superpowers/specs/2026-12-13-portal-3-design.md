# CampusOS Recruiter Portal 3.0: clickable design (approved 13 Dec 2026)

## Intent
Non-technical HR logs in and hires from a campus with nobody explaining. 3.0 keeps the staging portal's own left sidebar and improves each screen, as laid out in `CampusOS_3.0_Portal_Tree.pdf` (source of truth for screens, clicks and destinations). The heart of it: HR picks one open job; colleges, students, counts and ranking follow that job.

## Goals
- All 9 sidebar menus plus the top bar from the tree, clickable, with sample data.
- Main path works end to end: pick job → Campus Drives college list (match counts) → college page (eligible students ranked, reason per student) → bulk shortlist → test / interview booking → panelist scorecard → offer with e-sign → hired.
- AIVI Talent Pool: best matches for the picked job across partner colleges; invite colleges; save shortlist.
- 7 automatic rules run from the same action path (check → change → log → notify → rules → refresh).
- Panelist role sees only My interviews.
- Every button does something visible; a test clicks every button.

## Non-goals
- Real backend, auth, Firebase, payments, e-sign provider. Everything is local sample data (localStorage).
- Student and TPO portals (only simulated where the flow needs their reply).

## Anti-goals
- No real or staging student names, emails or phone numbers.
- Nothing pushed to GitHub or published without Rishikesh's yes.
- No jargon without a plain label and "?".

## Constraints
- Existing stack: Vite, React 18, TypeScript, Tailwind, lucide-react, Vitest (repo `campusos-recruiter-portal`, 2.0 demo).
- Reuse the 2.0 data engine (`src/logic`) where it fits; restructure pages to the 9 menus.
- Contact details hidden until shortlist (DPDP).

## Approaches (chosen: 1)
1. **Clickable in code on the 2.0 codebase** (chosen by Rishikesh): becomes the real front end; reuses engine and seed; visual changes cost more than in a picture.
2. Figma screens first, then code: easier to comment on looks; second rebuild step; no live filtering.
3. Picture mockups of 5 screens: fastest; thrown away.

## Decided
- Navigation = tree's 9 menus (Dashboard Overview, Campus Drives & Approvals, AIVI Talent Pool, Past Batches & Hires, Roles & College Discovery, ATS & Webhooks, Users & Password, Organization Profile, My interviews) plus top bar.
- Look: staging layout (left sidebar, white cards), cleaner, one primary button per screen; NEW/CHANGED features as in the tree.
- Work on local branch `claude/portal-3-design`; screenshots shared for review.

## Left to the builder (Claude's calls)
- Match score formula (bar checks + AES + test + skills), shown as 0–100 with a one-line reason.
- Sample data size: ~8 colleges (5 partner), ~3 open jobs, ~240 students, all made up.
- Hash routing as in 2.0.
