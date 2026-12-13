# CampusOS Recruiter Portal 3.0: your portal, improved screen by screen

Draft for approval, 13 Dec 2026. Nothing is built yet. Same content as CampusOS_3.0_Menu_Map.pdf.

Base = the staging portal. Left menu: Dashboard Overview; Campus hiring: Campus Drives & Approvals, AIVI Talent Pool (new), Past Batches & Hires, Roles & College Discovery; Integrations: ATS & Webhooks; Workspace: Users & Password, Organization Profile. Panelists see only My interviews. A job picker in the top bar filters every screen to one open job.

Where ideas come from: LinkedIn: job picker, AI best-match with reasons, talent search, saved shortlists, brand page  ·  Superset: college network, TPO approvals, matches per college, bulk actions, progress bar  ·  Unstop: tests, student preview, ask students to apply  ·  HirePro (read “Hire Me” as HirePro): interviews, panel scorecards, offers, e-sign  ·  Handshake: students book their own slot  ·  Naukri Campus: employer branding, reach across colleges  ·  Common practice: next-step card, checklist, undo, help

How to read: each line is `click → where it goes [what the system does] {tag}`. Tags: none = on staging today, kept. {CHANGED} = on staging today, works better. {NEW · Source} = added in 3.0, Source = where the idea comes from. Numbers (2.7) are stable IDs for each screen.

Main drill-down: Pick your job (e.g. SDE-1) at the top → Campus Drives & Approvals: list of colleges with matches for that job → click a college → its eligible students for that job, best match first → eye icon → Dossier: scorecard → Extend offer → Past Batches & Hires › Offers in progress → Joined.   Or: AIVI Talent Pool → best matches for the job across every partner college.

Every button runs the same path: check the rules → change the data → write the log → tell the people involved → automatic rules run → every screen refreshes. If a check fails, nothing changes and HR sees one plain sentence why.

## 0. Top bar and sign in

_On every screen_

### 0.1 Sign in

On screen: Email and password. Company logo.

- **Sign in** → Dashboard Overview (first visit: 4-tip tour) [checks email and password; wrong → one plain line]
- **Forgot password** → Reset page [reset link goes to the email]

### 0.2 First-visit tour {NEW · Common practice}

On screen: 4 tips: Dashboard, Campus Drives, Roles, Past Batches.

- **Next / Skip / Done** → Dashboard Overview [tour marked as seen; replay any time from ?] {NEW · Common practice}

### 0.3 Top bar

On screen: Job picker, search ⌘K, DPDP badge, bell, settings icon. Same on every screen.

- **Hiring for: <job> ▾ (job picker)** → Stays here, every screen re-filters [pick one of your open jobs (e.g. SDE-1); colleges, students, counts and ranking all follow that job; “All jobs” shows everything] {NEW · LinkedIn Recruiter projects}
- **Search ⌘K** → Search pop-up [type a student, drive or role; click a result → opens it]
- **Bell** → Inbox panel slides in [every event in plain words (TPO approved, student signed…); red count clears when read] {CHANGED}
- **Click an inbox item** → The screen it is about [opens that drive, student or offer] {NEW · Common practice}
- **Settings icon** → Organization Profile [same as the sidebar item]
- **? Help** → Help menu [replay tour · what does this word mean · contact support] {NEW · Common practice}
- **Undo (10 s after any change)** → Stays here [reverses the last change; log keeps a record] {NEW · Common practice}
- **Grey (blocked) button** → Stays here [tells why it is blocked, e.g. “Book an interview first”] {CHANGED}

### 0.4 User card (bottom of sidebar)

On screen: Name and role (Lead HR, Co-recruiter, Panelist).

- **Sign Out** → Sign in [session ends]

## 1. Dashboard Overview

_Overview · what to do next_

### 1.1 Your next step card {NEW · Common practice}

On screen: One big card, one button. Text changes with what is pending.

- **Post your first role** → Post New Role, step 1 [starts the 3-step role form] {NEW · Common practice}
- **Invite colleges for <role>** → Roles & College Discovery › Readiness directory [opens matching colleges with ticks ready] {NEW · Common practice}
- **Review N students ready for offer** → Past Batches & Hires › Offers in progress [opens the list with those students] {NEW · Common practice}
- **Send N hires to HR system** → Past Batches & Hires › Offers in progress (TPO confirmed) [opens the hand-over list] {NEW · Common practice}

### 1.2 Setup checklist {NEW · Common practice}

On screen: 4 ticks. Hides itself at 4 of 4.

- **1. Company brand page** → Organization Profile [tick appears on save] {NEW · Common practice}
- **2. Add your team** → Users & Password [tick on first invite] {NEW · Common practice}
- **3. Post your first role** → Post New Role, step 1 [tick when a role is published] {NEW · Common practice}
- **4. Invite colleges** → Roles & College Discovery › Readiness directory [tick when the first college is invited] {NEW · Common practice}

### 1.3 Header buttons

On screen: Page title, Verified Partner badge.

- **Sync** → Stays here [pulls fresh numbers from colleges and the test partner]
- **Post New Role** → Post New Role, step 1 [opens the role form]

### 1.4 4 number tiles

On screen: Published Job Roles · Approved Campus Drives · Total Applicant Pipeline · Offers & Hired.

- **Published Job Roles** → Roles & College Discovery [list of roles] {CHANGED}
- **Approved Campus Drives** → Campus Drives & Approvals (tab: Live) [only opens a filtered list] {CHANGED}
- **Total Applicant Pipeline** → Campus Drives › College page (all drives, all stages) [everyone not yet joined or rejected] {CHANGED}
- **Offers & Hired** → Past Batches & Hires › Offers in progress [offers out, signed, placed] {CHANGED}

### 1.5 Hiring progress bar {NEW · Superset}

On screen: Invited → Applied → Shortlisted → Interviewed → Offered → Joined, with counts.

- **Click any stage** → Campus Drives › College page (filtered to that stage) [only opens a filtered list] {NEW · Superset}
- **Role picker above the bar** → Stays here [bar shows one role or all roles] {NEW · Superset}

### 1.6 Waiting on you {NEW · Common practice}

On screen: Every pending task in one list, oldest first.

- **Approve N offers** → Past Batches & Hires › Offers in progress [opens with those students ticked] {NEW · Common practice}
- **N interview scorecards missing** → Campus Drives › College page › Interviews (feedback missing) [Remind panel button is there] {NEW · HirePro}
- **TPO quiet for 48 h** → Campus Drives & Approvals (tab: Waiting for TPO) [Remind TPO button is there] {NEW · Superset}
- **Offer expires in 48 h** → Past Batches & Hires › Offers in progress (Sent) [Remind student or extend expiry] {NEW · HirePro}

### 1.7 Live campus drives table

On screen: College & role · TPO status · action. Up to 5 rows.

- **Open workbench** → Campus Drives › College page for that drive [student list of that drive]
- **View drive (pending TPO)** → Campus Drives › Drive details [shows what the TPO still has to do]
- **View all drives** → Campus Drives & Approvals [full list]

### 1.8 Previous batches card

On screen: Last closed drive and hires count.

- **Export hired roster CSV** → File downloads [CSV of hires of that drive]

### 1.9 Quick actions

On screen: 4 shortcuts.

- **Merge college magic link** → Pop-up: paste TPO link [drive added under Direct TPO Links]
- **Invite external college** → Roles & College Discovery › External outreach [add college form opens]
- **Configure ATS webhook** → ATS & Webhooks › Outbound sync
- **Add team user** → Users & Password › Add Team User pop-up

### 1.10 Workspace shortcuts

On screen: 4 tiles.

- **Candidate screening** → Campus Drives › College page
- **Assessment partner** → ATS & Webhooks › Assessment partner
- **Team & panelists** → Users & Password
- **Organization branding** → Organization Profile

### 1.11 Recent activity {NEW · Common practice}

On screen: Last 10 events in plain words.

- **Click an event** → That record [opens the student, drive or offer] {NEW · Common practice}
- **See all** → Inbox panel (bell) [full history] {NEW · Common practice}

## 2. Campus Drives & Approvals

_Campus hiring · colleges and their students_

### 2.1 Header buttons

On screen: Badge shows number of drives.

- **Merge College Magic Link** → Pop-up: paste TPO link [link checked; drive joins the list]
- **Post New Role** → Post New Role, step 1

### 2.2 Filter tabs

On screen: All · Live · Waiting for TPO · Direct TPO links · Declined. Batch picker.

- **Click a tab** → Stays here [college list filtered]
- **Batch picker (All / 2026 / 2025)** → Stays here [college list filtered by batch]

### 2.3 College list (for the picked job)

On screen: College name, city, TPO status, and for your job: eligible students · best matches (80+) · Applied · Shortlisted · Interview · Offered · Joined.

- **Click a college card** → Campus Drives › College page (eligible students for your job) [opens that college's students, already filtered and ranked for the job in the picker] {CHANGED}
- **Sort colleges: Most matches** → Stays here [colleges with the most students fitting your job come first] {NEW · Superset}
- **Open Drive (…)** → Campus Drives › Drive details [dates, bar, TPO status]
- **Click a count (e.g. Shortlisted 4)** → Campus Drives › College page (filtered to that stage) {NEW · Superset}
- **Remind TPO (waiting card)** → Stays here [polite reminder to the TPO; auto after 48 h] {NEW · Superset}

### 2.4 College page: job match switch {NEW · LinkedIn Hiring Assistant}

On screen: Top of the student list: “Showing students who fit SDE-1 (CGPA 7+, 0 backlogs, CSE/IT, AES 70+). 42 of 119.”

- **Match my job: ON (default)** → Stays here [only students who meet the job's bar; best match first, with a one-line reason (“Strong Java, AES 84”)] {NEW · LinkedIn Hiring Assistant}
- **Match my job: OFF** → Stays here [everyone in this drive; below-bar students greyed with the reason] {NEW · LinkedIn Hiring Assistant}
- **Change job in the picker** → Stays here [same college, list re-ranks for the new job] {NEW · LinkedIn Recruiter projects}
- **See matches from other AIVI colleges** → AIVI Talent Pool (same job) {NEW · Superset / Naukri Campus}

### 2.5 College page: header and stage tiles

On screen: College, batch, drive status, bar (Min CGPA, Max backlogs, Verified only). Tiles: All · Applied · Shortlisted · Interviewing · Offered · Placed · Rejected.

- **Corporate Dashboard (back)** → Dashboard Overview
- **Click a stage tile** → Stays here [table shows only that stage]

### 2.6 College page: filters and export

On screen: Search name or roll no, skill, branch, AES score, 0 backlogs only, sort.

- **Any filter** → Stays here [table narrows; count updates]
- **Sort: Best match** → Stays here [AI ranks students against the role; reason shown per student] {NEW · LinkedIn Hiring Assistant}
- **Export CSV / Resumes ZIP** → File downloads [only students HR may see in full]
- **Save this filter** → Stays here [filter kept for next time] {NEW · Common practice}

### 2.7 College page: student table

On screen: Name, roll no, branch, CGPA (verified), AES, contact, stage. Contact stays hidden until Shortlisted (DPDP).

- **Tick students** → Bulk bar appears at the bottom [shows: Shortlist N · Reject N · Book interviews · Send test] {NEW · Superset}
- **Bulk: Shortlist N** → Stays here [bar checked for each; below-bar students skipped with reason; contact unlocks] {NEW · Superset}
- **Bulk: Send test** → Pop-up: pick test [test link to each student; score comes back by itself] {NEW · Unstop}
- **Bulk: Book interviews** → Pop-up: pick panel and slots [students pick a slot themselves] {NEW · Handshake / HirePro}
- **Eye icon** → Campus Drives › Dossier drawer
- **Actions ▾** → Actions menu [next items]

### 2.8 Row Actions menu

On screen: Only the next sensible step is active; grey ones say why.

- **Shortlist candidate** → Stays here [only if student meets the bar; contact unlocks; stage Shortlisted] {CHANGED}
- **Schedule interview slot** → Pop-up: panel + slots [student picks a slot; calendar invites go out] {CHANGED}
- **Panelist scorecard** → Campus Drives › Dossier drawer (scorecard)
- **Extend offer** → Past Batches & Hires › Offer form [only after interview; package must sit inside the role band] {CHANGED}
- **View verified CV** → PDF opens
- **View offer letter PDF** → PDF opens [only after an offer exists]
- **Reject candidate** → Pop-up: reason [stage Not moving forward; polite note to student after 24 h] {CHANGED}

### 2.9 Dossier drawer (one student)

On screen: AES, speaking pace, clarity, 10-second STAR voice summary, scorecard, verified resume.

- **Next step button (top)** → Depends on stage [e.g. Shortlist / Book interview / Extend offer] {NEW · Common practice}
- **Timeline** → Stays here [everything that happened to this student, with dates] {NEW · HirePro}
- **Schedule** → Pop-up: panel + slots [same as row action]
- **Scorecard: 3 scores, verdict, notes** → Stays here [panelist name filled from sign-in] {CHANGED}
- **Save Panel Evaluation** → Stays here [saved; when all panel feedback is in → Ready for offer / waitlist / Not moving forward] {CHANGED}
- **Verified PDF resume** → PDF opens
- **Close (X)** → Campus Drives › College page

### 2.10 College page: Interviews view {NEW · HirePro}

On screen: Toggle above the table: Students | Interviews. Booked slots, panel, feedback status.

- **Join call** → Meeting link opens [Google Meet, Teams or Zoom] {NEW · HirePro}
- **Remind panel** → Stays here [reminder to panelists with missing scorecards] {NEW · HirePro}
- **Reschedule** → Pop-up: slots [student and panel told] {NEW · Handshake}

### 2.11 Drive details

On screen: Role, package, bar (CGPA, backlogs, AES), dates, TPO status, timeline.

- **Edit dates** → Pop-up [TPO and students told of the change] {NEW · HirePro}
- **Pause drive / Close drive** → Pop-up: Are you sure? [students stop applying; TPO told] {NEW · Common practice}
- **Back** → Campus Drives & Approvals

## 3. AIVI Talent Pool (new menu)

_Campus hiring · every AIVI partner college at once_

### 3.1 Search all partner colleges for your job {NEW · LinkedIn / Superset / Naukri Campus}

On screen: Job picker on top. One ranked list of verified students from every AIVI partner college who fit the job. Contact hidden (DPDP).

- **Pick a job** → Stays here [list fills with best matches across all colleges, best first, reason per student] {NEW · LinkedIn Recruiter search}
- **Filters: college, city, branch, CGPA, AES, skills, batch** → Stays here [list narrows; count updates] {NEW · LinkedIn Recruiter search}
- **Group by college** → Stays here [shows how many matches each college has] {NEW · Superset}
- **Click a student** → Campus Drives › Dossier drawer (read only until invited) [verified marks, AES, voice summary; no contact] {NEW · Naukri Campus}

### 3.2 Act on matches {NEW · Superset / Unstop}

On screen: Tick students or whole colleges.

- **Invite these colleges** → Pop-up: confirm job and dates [invite goes to each TPO with the ticked students named; drive shows as Waiting for TPO] {NEW · Superset}
- **Ask students to apply (through TPO)** → Pop-up: confirm [TPO forwards the job; students apply in their portal] {NEW · Unstop}
- **Save as shortlist for later** → Stays here [named list kept under this job] {NEW · LinkedIn Recruiter projects}

## 4. Past Batches & Hires

_Campus hiring · offers, joining, history_

### 4.1 Offers in progress {NEW · HirePro}

On screen: Ready for offer → Approved → Sent → Signed → TPO confirmed → Joined.

- **Approve offer(s)** → Stays here [Lead HR only; one signed offer per student] {NEW · HirePro}
- **Send for e-sign** → Stays here [student signs online; status Sent; expiry date set] {NEW · HirePro}
- **Remind student / Extend expiry** → Stays here {NEW · HirePro}
- **Withdraw offer** → Pop-up: reason [student and TPO told; backfill rule runs] {NEW · Common practice}
- **Send to HR system** → Stays here [hire pushed to Workday / Darwinbox / Keka] {CHANGED}

### 4.2 Offer form

On screen: Student, role, package (must fit the band), joining date, location, offer letter template.

- **Preview letter** → PDF preview {NEW · HirePro}
- **Save as Ready for offer** → Past Batches & Hires › Offers in progress [goes to Lead HR for approval] {CHANGED}

### 4.3 Header and tiles

On screen: Offers issued · Placed & joining · Pending TPO verification · Average package.

- **Export Hired Roster CSV** → File downloads
- **Click a tile** → Stays here (filtered) [table shows that group only] {CHANGED}

### 4.4 Batch tabs and search

On screen: All batches · Batch 2026 · Batch 2025. Search hired candidates.

- **Click a tab / type a name** → Stays here [list filtered]

### 4.5 One card per drive

On screen: College, batch, role, hires count; table: candidate, branch, package, status & joining, offer letter.

- **Open Workbench** → Campus Drives › College page for that drive
- **View PDF** → Offer letter opens
- **Backed out / Declined row** → Stays here [top waitlisted student moves to Ready for offer; HR told] {NEW · Common practice}

## 5. Roles & College Discovery

_Campus hiring · post roles, pick colleges_

### 5.1 Header buttons

On screen: Badge shows number of roles.

- **Invite External College** → Roles & College Discovery › External outreach
- **Post New Role** → Post New Role, step 1

### 5.2 Post New Role (3 steps)

On screen: 1. Role: title, package band, batch, location. 2. Bar: CGPA, backlogs, branches, min AES, test. 3. Colleges: matching list with counts.

- **Next / Back** → Next step [each step checks its own boxes in plain words] {CHANGED}
- **Use a past role** → Stays here [form filled from an old role] {NEW · Common practice}
- **Publish and invite** → Roles & College Discovery (role row) [role live; ticked TPOs get the invite] {NEW · Superset}
- **Save draft** → Roles & College Discovery {NEW · Common practice}

### 5.3 Published job requisitions

On screen: Role & eligibility · package · colleges · live drives · discovery.

- **Select & Invite Colleges** → Roles & College Discovery › Readiness directory (for that role)
- **Click the role name** → Role details [Edit · Duplicate · Pause · Close] {NEW · Common practice}

### 5.4 Partner campus readiness directory

On screen: College · verified profiles · match your bar · ready (80+ AES) · status.

- **Tick colleges + Invite Selected (N)** → Stays here [invite goes to each TPO; status Invited; drive appears as Pending TPO]
- **Invite all matching** → Stays here [one click invites every college above a minimum match] {NEW · Superset}

### 5.5 External college outreach

On screen: Colleges outside the AIVI network, invited by TPO email.

- **Add College** → Pop-up: college, city, TPO name and email [saved; invite sent]

## 6. ATS & Webhooks

_Integrations · tests and HR system_

### 6.1 Assessment partner

On screen: HackerRank · Mettl · CodeSignal · SHL · Custom. Cutoff, API key, test URL, test ID.

- **Pick provider** → Stays here
- **Send Test Invites to Drive** → Pop-up: pick drive [each applicant gets a test link]
- **Save Assessment Config** → Stays here

### 6.2 Import scores & auto-shortlist

On screen: Target drive, cutoff, paste email + score.

- **Import & Auto-Shortlist** → Stays here [at or above cutoff → Shortlisted; shows how many moved]

### 6.3 Outbound ATS webhook sync

On screen: Workday · Darwinbox · Keka · Greenhouse · Custom. Switches: real time, on offer, on TPO lock.

- **Send Test Ping** → Stays here [OK or the error in plain words] {CHANGED}
- **Save Webhook** → Stays here
- **Copy URL / Rotate HMAC Secret** → Stays here [moved under Advanced so HR is not confused] {CHANGED}

### 6.4 Export center

On screen: One row per drive: candidates, format.

- **Export CSV / Resumes ZIP** → File downloads

### 6.5 Automatic rules {NEW · Staging fix}

On screen: 7 rules in plain words, each with an on/off switch (list at the bottom).

- **Switch on/off** → Stays here [rule starts or stops; log entry] {NEW · Staging fix}

## 7. Users & Password

_Workspace · team and sign in_

### 7.1 Team & panelist access

On screen: List of people, role, drives they can open.

- **Add Team User** → Pop-up: name, email, role [Co-recruiter or Panelist; invite email goes out]
- **Change role / Remove** → Pop-up: Are you sure? [access changes at once] {NEW · Common practice}
- **Add to drives** → Pop-up: tick drives [panelist sees only these] {CHANGED}

### 7.2 Who sees what {NEW · Common practice}

On screen: Lead HR: everything. Co-recruiter: all but offer approval and settings. Panelist: only My interviews.

- **? next to a role** → Stays here [one-line meaning] {NEW · Common practice}

### 7.3 Notifications {NEW · Common practice}

On screen: Which emails and bell alerts you get.

- **Switch on/off** → Stays here [saved for you only] {NEW · Common practice}

### 7.4 Password & account security

On screen: Current, new, confirm. 3 checks shown live.

- **Update Corporate Password** → Stays here [saved; other sessions signed out]

## 8. Organization Profile

_Workspace · how students see you_

### 8.1 Company details

On screen: Name, HR lead, industry, careers site, HQ city, state.

- **Edit any box** → Stays here [live preview updates]

### 8.2 Brand assets

On screen: Logo, cover banner, 5 banner presets.

- **Choose file / pick preset** → Stays here [live preview updates]

### 8.3 Brand page {NEW · LinkedIn / Naukri / Unstop}

On screen: About us, why join, photos, video, past hires, perks.

- **Edit sections** → Stays here [students see this on every invite] {NEW · LinkedIn Career Pages / Naukri Campus}
- **Preview as student** → Student view pop-up {NEW · Unstop}

### 8.4 Live campus invite preview

On screen: Right side, student view.

- **Save Organization & Branding** → Stays here [TPOs and students see the saved version; checklist tick 1]

## 9. My interviews (panelist only)

_The only screen a panelist sees_

### 9.1 Upcoming {NEW · HirePro}

On screen: Only my interviews: student, role, time, call link.

- **Join call** → Meeting link opens {NEW · HirePro}
- **View student** → Short profile [verified marks, test score; no contact details] {NEW · HirePro}
- **Give feedback** → Scorecard (9.2) {NEW · HirePro}

### 9.2 Scorecard {NEW · HirePro}

On screen: Technical depth, communication, problem solving (1–5), verdict, notes. Signed-in panelist is the author.

- **Submit** → Back to Upcoming [same rule as Save Panel Evaluation] {NEW · HirePro}

### 9.3 Past {NEW · HirePro}

On screen: Interviews already done, read only.

- **Click one** → Feedback I gave {NEW · HirePro}

## Automatic rules (ATS & Webhooks 6.5, each has an on/off switch)

- **Bar check**: when student applies → [below bar → “Below your bar” with reason (always on)]
- **Auto-shortlist**: when test score arrives → [score ≥ cutoff → Shortlisted, booking link sent]
- **Ready for offer**: when last scorecard in → [avg 4+ → Ready for offer; 3 to 4 → waitlist; below 3 → Not moving forward]
- **Reminders**: when time passes → [scorecard missing 24 h; offer expiring 48 h; TPO quiet 48 h]
- **Polite no**: when rejected → [branded note to the student after 24 h]
- **Auto-close**: when TPO confirms → [confirmed hires reach headcount → role closes]
- **Backfill**: when student declines or backs out → [top waitlisted student → Ready for offer; HR told]

## Stage words HR sees (in order)

Applied → Below your bar / Eligible → Test done → Shortlisted → Interview booked → Interviewed → Ready for offer / On waitlist → Offer sent → Signed → TPO confirmed → Joined. Side exits: Not moving forward, Declined, Backed out.
