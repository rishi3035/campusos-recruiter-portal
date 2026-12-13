# CampusOS Recruiter Portal 3.0: Feature Requirement Document

Owner: Rishikesh Raj (COO, AIVI Intelligence) · Prepared 13 Dec 2026 · Status: navigation approved 13 Dec 2026 (portal tree); design in progress

## 1. Why 3.0

HR people are not technical. If the first screen looks complex, they leave. 3.0 has one goal: a Lead HR who has never seen Campus OS can log in, click around with nobody explaining, and hire from a campus.

What this document compares:

- **v1 (staging):** the portal your team built, at staging.aivicampus.com/campus/company. I walked every section on 13 Dec, read only.
- **2.0 demo:** the 17-page demo on GitHub Pages.
- **PMF document** and the **market** (Superset, Unstop, HirePro, Mercer Mettl, Handshake).

How to read the tags:

- **OLD**: already in v1, kept as is.
- **IMPROVED**: in v1 or 2.0, reworked to be simpler or wired properly.
- **NEW**: not in v1. Added in 3.0.

### Success measures (targets, to be checked in a usability test with 5 HRs)

| Measure | v1 today (my count of clicks) | 3.0 target |
|---|---|---|
| First role posted, from login | 1 modal, 9 fields, no guidance | under 3 minutes, 3 short steps |
| From "drive is live" to "shortlist sent" | open drive shell, filter, 1 action per student | 1 click for the whole batch |
| Know what to do next | nowhere on screen | always the first card on Home |
| Pages in the menu | 7 plus a separate workbench shell | same 7 sidebar items plus AIVI Talent Pool, one shell (panelists see only My interviews) |
| Words an HR must learn | AES, TPO lock, magic link, PII, webhook, HMAC | none needed; each has a plain label and a "?" |

## 2. Who uses it

| Person | What they do | Sees |
|---|---|---|
| Lead HR | Posts roles, invites colleges, approves offers | Everything |
| Co-recruiter | Screens and moves candidates | Everything except Settings and offer approval |
| Interview panelist | Gives interview feedback for the students given to them | Only "My interviews" |
| College placement officer (TPO) | Accepts the drive, locks the placement | Their own portal, not this one |
| Student | Applies, books a slot, e-signs the offer | Their own portal, not this one |

## 3. What I found in v1 (staging)

### 3.1 v1 features (all tagged OLD)

1. Dashboard with 4 numbers, live drives table, quick actions and shortcuts.
2. Campus Drives & Approvals: drive cards with stage counts and filter tabs (All, Live, Pending, Direct link, Declined), batch filter.
3. Candidate workbench per drive (separate screen): filters (skill, branch, AES, 0 backlogs, sort), CSV and resume ZIP export, actions menu (shortlist, slot, scorecard, offer, CV, offer PDF, reject), dossier drawer with AES and STAR voice summary, pagination.
4. Past Batches & Hires: offers, placed, pending, average and highest package, offer PDFs.
5. Roles & College Discovery: role list, Post New Role form, partner college readiness directory, external college outreach.
6. ATS & Webhooks: assessment partner (HackerRank, Mettl, CodeSignal, SHL, custom), paste scores to auto-shortlist, outbound webhook to Workday, Darwinbox, Keka, Greenhouse, inbound score webhook, export center.
7. Users & Password: add team user, change password.
8. Organization Profile: company details, logo, banner presets, live student-view preview.
9. Merge college magic link, DPDP badge, search box.

### 3.2 Bugs and gaps in v1 (fix list for your team)

Severity: **High** = wrong data or a privacy risk; **Medium** = confusing; **Low** = polish.

| # | Where | What I saw | Severity |
|---|---|---|---|
| 1 | Workbench, live QA E2E SDE-1 drive | Role needs AES 70, both students have AES 58, one placed and one offered. The hiring bar is not enforced. | High |
| 2 | Workbench | Note says CGPA and phone stay hidden until shortlist, but they show for every student, and on a closed drive the shortlisted student's contact was hidden. Masking is inconsistent with the DPDP badge. | High |
| 3 | Past Batches | Offer PDF links are signed links valid about a year. Anyone with the link can open the letter. | High |
| 4 | Staging data | Holds what look like real personal emails and phone numbers. | High |
| 5 | Past Batches | The same student holds offers on two drives. There is no one-student-one-offer guard. | High |
| 6 | Workbench | One offer is ₹12 LPA on a 5 to 8 LPA role. No check against the band. | Medium |
| 7 | Post New Role | Package is free text next to a separate number, which produced a role showing "26". | Medium |
| 8 | Workbench | Min CGPA shows "-6.5+", max backlogs "-2". | Medium |
| 9 | Workbench header | Shows a different company name from the workspace. | Medium |
| 10 | Closed drive | Says read-only, but the scorecard still opens. | Medium |
| 11 | Scorecard | Prefilled 4/4/4 and "Hire" (bias). Panelist is free text, not the signed-in person. | Medium |
| 12 | Past Batches | "Offers across 4 colleges" with only 1 college. Pending offers counted as hires. Package shows the band, not the offer. | Medium |
| 13 | Dashboard | "7 drives" header with 5 rows; "Approved drives 5" subtitle says 2 awaiting approval; Batch 2025 drives shown as live; "1 offers". | Low |
| 14 | Drives | Same college twice with different capital letters. Stage counts are "where they are now", so "1 applied, 0 offered, 1 placed" reads wrong. | Medium |
| 15 | Drives | "…" button opens the workbench, not a menu. Bell icon goes to Drives, it is not a notification inbox. | Low |
| 16 | Roles | No edit, close or archive. Batch 2025 roles that have drives are missing. Discovery is tied to whichever role is "selected", which is not obvious. | Medium |
| 17 | Workbench actions | Most actions are greyed out with no reason given. | Medium |
| 18 | Everywhere | No "what to do next". Two different shells (company and recruiter link). | Medium |

### 3.3 What v1 does better than the 2.0 demo

- It is real: logins, Firebase data, real exports, a real webhook with a 200 ping.
- 7 pages instead of 17.
- Organization Profile with a live student preview is clear and worth keeping.
- Paste-scores-and-shortlist is the right idea for HRs who use any test.

### 3.4 What the 2.0 demo had that v1 does not

Requisition-to-role, rules engine (auto-shortlist, auto-advance, reminders, auto-reject, auto-close, backfill), slot booking, panel scorecards with an average, bulk offers with approval, e-sign and TPO lock states, renege risk and waitlist backfill, HRMS handover to Day 1, analytics, quality of hire. 2.0's problem was the opposite: too many pages and demo buttons in the way.

## 4. What the market does (read 13 Dec 2026)

- **Superset:** outreach to many campuses, campus ATS, drive scheduling, offer management, a drive-day control room, virtual pre-placement talks. Users praise its "simple dashboard" and seeing status in one click.
- **Unstop:** assessments before shortlist, an AI screening agent that ranks candidates.
- **HirePro:** digital registration, invitations, admit cards, automatic eligibility, proctoring.
- **Mercer Mettl, HackerEarth:** proctored tests and coding rounds.
- **Handshake (US):** AI-drafted outreach, bulk actions across schools, team permissions, free tier.

What this means for us. The others give a toolbox. Our edge from the PMF document is verified student data (registrar CGPA, AES score) plus a portal that tells a non-technical HR exactly what to do next. 3.0 leans into that edge.

## 5. 3.0 feature list

### 5.1 Navigation: your staging sidebar, improved (IMPROVED)

Approved 13 Dec 2026: 3.0 keeps the staging portal's own left sidebar and improves each screen. The full screen-by-screen tree, with every click, where it goes and the source of each idea, is in `CampusOS_3.0_Portal_Tree.pdf`.

| # | Menu (sidebar) | What it holds | Tag |
|---|---|---|---|
| Top bar | On every screen | **Hiring for: &lt;job&gt; ▾** job picker, search, bell inbox, help, undo | Job picker NEW (LinkedIn Recruiter projects) |
| 1 | Dashboard Overview | Next-step card, setup checklist, tiles, hiring progress bar, waiting on you, live drives, quick actions | OLD, with NEW cards |
| 2 | Campus Drives & Approvals | College list with match counts for the picked job → college page with eligible students ranked best first, bulk bar, actions menu, dossier, interviews view | IMPROVED |
| 3 | AIVI Talent Pool | Best matches for the picked job across every AIVI partner college; invite colleges, save shortlists | NEW (LinkedIn / Superset / Naukri Campus) |
| 4 | Past Batches & Hires | Offers in progress with e-sign, offer form, past batches | IMPROVED (HirePro) |
| 5 | Roles & College Discovery | Post a role in 3 steps, requisitions, partner readiness, outreach | OLD, reworked |
| 6 | ATS & Webhooks | Test partner, score import, HR system sync, exports, automatic rules | OLD, rules NEW |
| 7 | Users & Password | Team and panelists, who sees what, notifications, password | OLD, with NEW parts |
| 8 | Organization Profile | Company details, brand assets, brand page, invite preview | OLD, brand page NEW |
| 9 | My interviews | Panelist-only: upcoming, scorecard, past | NEW (HirePro) |

The earlier 5-tab idea (Home, Roles & colleges, Candidates, Offers & joining, Settings) is dropped.

### 5.2 Feature table

| Area | Feature | Tag | Why |
|---|---|---|---|
| All | **Job picker** in the top bar: pick one open job; colleges, students, counts and ranking follow it | NEW (LinkedIn Recruiter projects) | HR has few open jobs; every screen should answer "who fits this job" |
| Campus Drives | College list shows, for the picked job: eligible students, best matches, applied, shortlisted, interview, offered | IMPROVED (Superset) | Pick colleges by fit, not by name |
| Campus Drives | College page lists only students who meet the job's bar, best match first, with a one-line reason; switch off to see everyone | NEW (LinkedIn Hiring Assistant) | HR sees the best candidates first without filtering by hand |
| AIVI Talent Pool | One ranked list of best matches for the job across every AIVI partner college; invite colleges or save a shortlist | NEW (LinkedIn / Superset / Naukri Campus) | Reach good students at colleges HR has not invited yet |
| Home | "Your next step" card, always one clear task with one button | NEW | Answers "what do I do now" |
| Home | Setup checklist (profile, team, first role, first invite) with ticks | NEW | First-time HR finishes setup alone |
| Home | "Waiting on you" list (offers to approve, feedback missing, colleges not replied) | NEW | One place for every pending task |
| Home | Hiring progress bar: invited, applied, shortlisted, interviewed, offered, joined | IMPROVED | Counts people who reached a stage, not where they sit now (fixes bug 14) |
| Home | Plain numbers: open roles, live colleges, students in process, offers out | OLD, reworded | |
| All | First-visit tour, 4 short steps, can skip, can replay from "?" | NEW | No one needs to explain the product |
| All | "?" next to any term (AES, placement officer, offer lock) with a one-line meaning | NEW | Removes jargon |
| All | Bell opens a real inbox, every event appears there | IMPROVED | Fixes bug 15 |
| All | Undo for 10 seconds after any move | NEW | Lets HR click without fear |
| All | Every greyed button says why ("Book an interview first") | NEW | Fixes bug 17 |
| Roles | Post a role in 3 steps: role and package, who can apply, which colleges | IMPROVED | Package range is two numbers with a check (fixes bug 7) |
| Roles | Matching colleges listed with "students who meet your bar" | OLD | |
| Roles | Invite all matching colleges in one click | NEW | |
| Roles | Edit, pause, close a role; closed roles move to history | NEW | Fixes bug 16 |
| Roles | College reply status in plain words: Waiting, Accepted, Said no | IMPROVED | |
| Roles | Remind the college with one click; message the college | OLD (2.0) | |
| Roles | Merge a direct link from a college | OLD | Moved under "Add a college" |
| Roles | Colleges de-duplicated by name | NEW | Fixes bug 14 |
| Candidates | One list for all drives, filter by role, college, stage | IMPROVED | No second shell (fixes bug 18) |
| Candidates | One "next action" button per student that changes with the stage | NEW | Shortlist, Book interview, Give feedback, Send offer |
| Candidates | Hiring bar enforced: students below it are marked "Below your bar" and can't be offered | NEW | Fixes bug 1 |
| Candidates | Name, phone, email hidden until shortlist, everywhere, with the reason shown | IMPROVED | Fixes bug 2 |
| Candidates | Bulk: select many, then Shortlist, Reject or Send offers | IMPROVED | |
| Candidates | Auto-shortlist at your test cutoff (on by default, can turn off) | OLD (2.0), wired | |
| Candidates | Paste test scores to import | OLD | |
| Candidates | Student profile drawer: verified marks, AES, test, interview feedback, history | OLD | |
| Interviews | Book slots; student picks a slot | OLD (2.0) | |
| Interviews | Feedback form starts empty, panelist is the signed-in person | IMPROVED | Fixes bug 11 |
| Interviews | Reminder to panelists who haven't given feedback | OLD (2.0), wired | |
| Offers | Offer must sit inside the role's package band | NEW | Fixes bug 6 |
| Offers | One student, one accepted offer per season | NEW | Fixes bug 5 |
| Offers | Approve and send many offers at once | OLD (2.0) | |
| Offers | Status in words: Sent, Signed, College confirmed, Joined | IMPROVED | |
| Offers | Waitlist moves up automatically when someone backs out | OLD (2.0), wired | |
| Offers | Hand over to the HR system and track Day 1 | OLD (2.0) | |
| Offers | Offer letter opens through the portal, not a long-lived link | NEW | Fixes bug 3 (backend change) |
| Settings | Team: invite co-recruiter or panelist, choose what they can do | IMPROVED | Permissions actually apply |
| Settings | Tests and HR system connections, in plain words | OLD, reworded | |
| Settings | Automatic rules with on/off switches and plain explanations | OLD (2.0), simplified | |
| Settings | Company profile with live student preview | OLD | |
| Settings | Demo tools (pretend to be the college or student) hidden here | IMPROVED | Keeps them off the main screens |

## 6. User funnel story

Meet Priya, Lead HR at a 400-person IT services company. She has never used Campus OS.

1. **Login.** Home shows "Welcome, Priya" and a short tour. She skips it. The first card says **"Post your first role"** with one button.
2. **Post a role (3 steps).** "Software Engineer, 6 to 8 LPA, 4 hires." Next: "Who can apply?" with defaults already filled (CGPA 7+, no backlogs, CSE/IT/ECE, Batch 2027). Next: a list of colleges, each showing "212 students meet your bar". She clicks **Invite all 3**. Done.
3. **Waiting for colleges.** Home's next-step card now says "3 colleges are deciding". Bell rings when the first accepts. If one is quiet for 48 hours, the card offers **Remind college**.
4. **Students apply.** The portal checks each student against her bar using registrar data. Students below the bar go to "Below your bar" automatically and never reach her list.
5. **Test scores arrive** from HackerRank, or she pastes them. Everyone at or above the cutoff is shortlisted automatically, and each gets a link to book an interview. Home says "18 shortlisted, 11 booked".
6. **Interviews.** Panelists see only "My interviews" and fill feedback. When all feedback is in and the average is 4 or more, the student moves to **Ready for offer**. Missing feedback after 24 hours sends a reminder.
7. **Offers.** Home: "5 students are ready for an offer". She opens the list, checks, clicks **Send 4 offers**. Each offer must be inside 6 to 8 LPA.
8. **Signing.** Students e-sign. The college confirms the placement. If someone backs out, the top waitlisted student moves up and Priya is told.
9. **Joining.** She clicks **Send to HR system** once. Employee ID comes back, and on Day 1 the student shows as Joined. The role closes itself when 4 people have accepted.

## 7. User stories

| # | As a… | I want to… | So that… | Done when |
|---|---|---|---|---|
| US1 | first-time HR | see one next step on Home | I know what to do without help | Home always shows exactly one primary card |
| US2 | HR | post a role in 3 short steps with sensible defaults | I finish in under 3 minutes | role appears in Roles with status "Not shared yet" |
| US3 | HR | see how many students at each college meet my bar | I invite the right colleges | each college row shows a count |
| US4 | HR | invite all matching colleges in one click | I save time | each college shows "Waiting" |
| US5 | HR | be told when a college accepts or says no | I don't keep checking | bell item plus Home card |
| US6 | HR | have students below my bar filtered out automatically | I only see real options | they show under "Below your bar" with the reason |
| US7 | HR | see test scores and auto-shortlist at my cutoff | I don't shortlist one by one | shortlisted count updates, booking link sent |
| US8 | HR | press one button per student that does the right next thing | I don't need to learn stages | button label changes with stage |
| US9 | panelist | see only my interviews and give feedback in under a minute | I'm not lost in HR screens | feedback saved under my name |
| US10 | HR | approve and send many offers at once, inside the package band | offers go out the same day | out-of-band offers are blocked with a message |
| US11 | HR | know when a student signs, backs out or is confirmed by the college | I can act fast | status changes, waitlist moves up |
| US12 | HR | hand hires to our HR system in one click | IT, laptop and email are ready on Day 1 | employee ID shows on the student |
| US13 | HR | undo a wrong click | I'm not afraid to try | Undo bar for 10 seconds |
| US14 | HR | understand any term by tapping "?" | I don't need training | every jargon term has a tooltip |
| US15 | Lead HR | add teammates with limited rights | panelists can't send offers | buttons a person can't use are hidden or explain why |
| US16 | HR | pick one of my open jobs at the top of every screen | everything I see is about that job | colleges, students and counts change with the picker |
| US17 | HR | click a college and see only its students who fit my job, best first, with a reason | I shortlist in minutes | list sorted by match, below-bar students hidden unless I switch them on |
| US18 | HR | see the best matches for my job across all AIVI partner colleges | I find talent beyond colleges I invited | Talent Pool lists matches with college names; contact stays hidden |
| US19 | HR | invite the colleges behind those matches in one click | the drive starts without emails back and forth | the college shows "Waiting for TPO" in Campus Drives |

## 8. Click map: every click, what it triggers, what updates

The complete click-by-click tree is in `CampusOS_3.0_Portal_Tree.pdf` (and `CampusOS_3.0_Improved_Portal_Map.md` for AI agents). The table below keeps the core actions.

Every action goes through one path: **action → check (rules and guards) → change data → log → notify → screens refresh**.

| Click | Screen | Checks | What changes | Who is told |
|---|---|---|---|---|
| Home: next-step button | Opens the right screen | none | nothing | |
| Post role → Publish | Roles | title set, min ≤ max package, at least one branch | new role "Not shared yet" | activity log |
| Invite colleges | Roles | role open, college not already invited | drive per college, status Waiting | college (email), log |
| Remind college | Roles | waiting more than 24 h | nudge count +1 | college |
| (College accepts, from their portal) | Roles, Home | | drive Live, students can apply | bell: "College accepted" |
| (Student applies) | Candidates | bar check against registrar data | Eligible, or Below your bar with reason | log |
| Import scores / test webhook | Candidates | score 0 to 100, student in drive | test score saved; auto-shortlist rule runs | bell, student gets booking link |
| Shortlist (manual or bulk) | Candidates | student eligible and meets bar | Shortlisted; contact details unlock | student |
| Book interview | Candidates | slot free, in the future | Interview booked | student, panelists |
| Give feedback | My interviews | signed-in panelist is on the panel; scores 1 to 5 | feedback saved; when all are in, auto-advance rule runs | HR if ready for offer |
| Send offers (bulk) | Offers | Lead HR only; amount inside band; student has no other accepted offer | Offer sent with expiry date | student, log |
| (Student e-signs) | Offers | before expiry | Signed | bell |
| (College confirms) | Offers | signed | Placed | bell; auto-close rule checks headcount |
| Student backs out | Offers | | Backed out; top waitlisted moves up | bell |
| Send to HR system | Offers | placed | Handover started; ID comes back later | log |
| Confirm Day 1 | Offers | handover done | Joined | log |
| Reject | Candidates | not already placed | Not moving forward; polite note sent after 24 h | student (after delay) |
| Undo | any | within 10 s | previous state restored | log |

### Stage words (what HR sees → internal stage)

Applied → applied · Below your bar → ineligible · Eligible, waiting for test → eligible · Test done → assessed · Shortlisted → shortlisted · Interview booked → slot_booked · Interviewed → interviewing · Ready for offer → offer_ready · On waitlist → waitlisted · Offer sent → offer_sent · Signed → accepted · College confirmed → placed · Joined → joined · Not moving forward → rejected · Declined → declined · Backed out → reneged.

## 9. Automatic rules (Settings, each with on/off)

| Rule | Plain words | Default |
|---|---|---|
| Bar check | Students below your bar are set aside with the reason | Always on |
| Auto-shortlist | Test score at or above your cutoff and AES at or above the minimum → shortlisted | On |
| Ready for offer | All panel feedback in and average 4+ → Ready for offer; 3 to 4 → waitlist | On |
| Reminders | Panelist feedback missing after 24 h; offer expiring in 48 h | On |
| Polite no | Rejected students get a branded note after 24 h | On |
| Auto-close | Role closes when accepted offers reach headcount | On |
| Backfill | When someone backs out, the top waitlisted student moves up | On |

In 3.0 these run after every action, not only when the clock moves.

## 10. Making HR faster (efficiency)

| Task | Before (v1) | 3.0 |
|---|---|---|
| Find what needs me | Check 4 pages | Home "Waiting on you" |
| Shortlist 40 students | 40 action menus | Automatic at cutoff, or select all and 1 click |
| Chase panel feedback | Manual | Automatic reminder |
| Send 10 offers | 10 forms | 1 approval |
| Replace someone who backed out | Manual search | Automatic from waitlist |
| Learn the product | Someone explains | Tour, "?" and next-step card |

## 11. Out of scope for this build

- Real logins, database and emails. 3.0 here is a clickable demo in the browser (same as 2.0) to agree the experience. Your team carries the agreed screens into the v1 codebase.
- Student and college portals (they are shown through the hidden demo tools).
- Payments and pricing.

## 12. Open items

- The requirements file you mentioned did not arrive. Your last message also stopped at "And". I'll fold both in when they come.
- Bugs 1 to 5 in section 3.2 need fixes in the v1 backend, not only the screens.
