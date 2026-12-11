# CampusOS Recruiter Portal 2.0 (demo)

A clickable demo of the new AIVI Campus OS recruiter (HR) portal, built from the
"CampusOS recruiter portal: competitor gap analysis and PMF roadmap" doc. It keeps
the look of the current portal (campus.aivilabs.com/campus/company) and adds the
**updated funnel**: 23 steps, 10 stages, 7 automation rules and the system bridges.

All data is made up. State lives in the browser (localStorage), so every click
sticks until you press **Reset demo data** (clock menu in the top bar, or Org settings).

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 58 tests: business logic + every page renders + every button clicks
npm run build      # static site in dist/ (relative paths, works from any folder)
node scripts-inline.mjs   # optional: one self-contained HTML file in dist-single/
```

Stack: Vite 5, React 18, TypeScript (strict), Tailwind 3, lucide-react, Vitest.

## Pages (sidebar order)

| Page | Funnel steps | What it does |
|---|---|---|
| Dashboard | all | KPIs, "Needs you" queue (only human steps), rules waiting to run, upcoming interviews, live funnel |
| Funnel map | all | Updated 23-step swimlane map, the current 18-step map (2 manual steps in red), and by-stage view |
| Plan | 1–2 | Workday requisitions → one-click role; pipeline-needed calculator; college supply forecast |
| Roles | 3 | Roles with careers page, hiring bar, employer challenge, sponsored practice track |
| College discovery | 4–6 | Eligible / Match / Ready per college (Ready ≤ Match ≤ Eligible), forecast, invite with Day-0 ask, external colleges, masked talent search |
| Drives | 6–8 | TPO accept / decline, nudges, logistics, HR↔TPO chat, withdraw |
| Workbench | 9–15 | Filters, saved views, blind mode, bulk shortlist/offer/reject, compare 2–3, board view, dossier |
| Assessments | 10–11 | Reuse AIVI benchmark, proctored test, vendor webhook (no CSV), score histogram vs cutoff |
| Interviews | 12–15 | Slots, scorecards due + reminders, async STAR video review |
| Offers | 16–18 | Rule 7 bulk offer, Slack approval, letter preview, eSign, renege risk, TPO lock, backfill waitlist |
| Pre-joining | 19–23 | Push to HRMS, pre-hire, employee ID, work email, kit, BGV, DigiLocker, learning path, Day 1 |
| Analytics | review | Season funnel, days to offer, cost per hire vs last season, college scorecards, AES calibration |
| Past batches | review | Offers by drive; CSV import of older seasons |
| Automation rules | all | 7 rules with on/off and editable thresholds, waiting actions, full log |
| Integrations | bridges | P0 / P1 / P2 bridges, assessment webhook |
| Team & access | — | Roles (Lead HR, Co-recruiter, Hiring manager, Panelist), permission matrix, SSO |
| Org settings | — | Company profile, banner, invite preview, offer defaults, DPDP privacy |

## Business logic (src/logic/engine.ts)

Stages: applied → eligible / ineligible → assessed → shortlisted → slot_booked →
interviewing → offer_ready / waitlisted → offer_sent → accepted → placed → joined
(plus rejected, declined, reneged). Actions are only offered in stage order.

- **Registrar check** (always on): CGPA, backlogs, branch and batch against the role's bar.
- **Rule 1 Auto-shortlist**: test ≥ role cutoff AND AES ≥ bar → shortlisted, PII unmasked, booking link sent.
- **Rule 2 Auto-advance**: when every assigned panelist has scored: avg ≥ 4 → Offer ready; ≥ 3.5 → waitlist; lower → not advanced.
- **Rule 3 Reminders**: panelists 24 h after the interview; students 48 h before offer expiry (WhatsApp).
- **Rule 4 Branded auto-reject**: thank-you note 72 h after a rejection.
- **Rule 5 Auto-close**: role closes when accepted offers reach headcount.
- **Rule 6 Backfill**: decline, expiry, renege or Day-1 no-show → best waitlisted student for that role becomes Offer ready.
- **Rule 7 Bulk offer**: CTC scales inside the band by panel average (4.0 → min, 5.0 → max), one Slack approval sends all.
- **Privacy**: CGPA, phone and email masked until shortlist; optional blind mode hides names.
- **Renege risk**: other offers on the TPO board: 2+ High, 1 Medium.
- **HRMS bridge**: push → pre-hire (2 h) → employee ID, work email, kit, BGV started (24 h) → BGV clear, DigiLocker (72 h) → Day 1.
- **Demo clock**: top bar clock moves time +1 h / +1 day / +3 days so reminders, expiries and the HRMS bridge play out.

Demo actions that would be done by someone else (student eSign, TPO lock, hiring
manager's Slack approval, vendor webhook) are labelled "Demo" or "Simulate".
