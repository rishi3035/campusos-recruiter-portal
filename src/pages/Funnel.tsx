import { useState } from 'react'
import { ArrowRight, AlertTriangle, Zap, Plug, Sparkles, CheckCircle2 } from 'lucide-react'
import { Card, PageHead, Pill, Tabs, cx } from '../components/ui'

type Actor = 'Student' | 'TPO' | 'HR & panel' | 'CampusOS' | 'Company systems'
type Kind = 'live' | 'manual' | 'feature' | 'rule' | 'bridge'

const CURRENT: { actor: Actor; text: string; kind: Kind }[] = [
  { actor: 'HR & panel', text: 'Post role + hiring bar', kind: 'live' },
  { actor: 'CampusOS', text: 'Readiness map: match counts only', kind: 'live' },
  { actor: 'HR & panel', text: 'Invite partner or external colleges', kind: 'live' },
  { actor: 'TPO', text: 'Accepts or declines drive', kind: 'live' },
  { actor: 'Student', text: 'Applies to drive', kind: 'live' },
  { actor: 'HR & panel', text: 'Sends test link (HackerRank etc.)', kind: 'live' },
  { actor: 'Student', text: 'Takes test on vendor portal', kind: 'live' },
  { actor: 'HR & panel', text: 'Imports score CSV by hand', kind: 'manual' },
  { actor: 'CampusOS', text: 'Auto-shortlist, unmasks PII', kind: 'live' },
  { actor: 'HR & panel', text: 'Screens: filters, STAR, verified CV', kind: 'live' },
  { actor: 'HR & panel', text: 'One slot for all, external link', kind: 'live' },
  { actor: 'Student', text: 'Gets email + bell alert', kind: 'live' },
  { actor: 'HR & panel', text: 'Interview, one scorecard', kind: 'live' },
  { actor: 'HR & panel', text: 'Extends offer, auto PDF letter', kind: 'live' },
  { actor: 'TPO', text: 'Verifies offer, locks Placed', kind: 'live' },
  { actor: 'Student', text: 'Accepts joining', kind: 'live' },
  { actor: 'HR & panel', text: 'Exports roster CSV or webhook', kind: 'live' },
  { actor: 'Company systems', text: 'HR re-types hire into HRMS by hand', kind: 'manual' },
]

const STAGES = ['Plan', 'Attract', 'Source', 'Drive setup', 'Assess', 'Screen', 'Interview', 'Offer', 'Pre-join', 'Review'] as const

const UPDATED: { n: number; actor: Actor; text: string; kind: Kind; stage: typeof STAGES[number]; href: string; how: string }[] = [
  { n: 1, actor: 'Company systems', text: 'Headcount approved in HRMS', kind: 'bridge', stage: 'Plan', href: 'plan', how: 'Workday requisition sync drops approved headcount into the Hiring plan.' },
  { n: 2, actor: 'CampusOS', text: 'Role auto-created from the requisition', kind: 'rule', stage: 'Plan', href: 'plan', how: 'One click turns a requisition into a role with bar, CTC band and rounds.' },
  { n: 3, actor: 'CampusOS', text: 'Supply forecast + verified talent search', kind: 'feature', stage: 'Source', href: 'discovery', how: 'Eligible → Match → Ready per college for this exact bar, plus a 6-month mock-test trend.' },
  { n: 4, actor: 'HR & panel', text: 'Pick colleges, set the bar once', kind: 'feature', stage: 'Source', href: 'discovery', how: 'The bar lives on the role, so every drive and rule reuses it.' },
  { n: 5, actor: 'HR & panel', text: 'Bulk TPO invites with a Day-0 slot ask', kind: 'feature', stage: 'Drive setup', href: 'discovery', how: 'Select many colleges, ask for Day 0 in the same invite. Outside-network colleges get a free join link.' },
  { n: 6, actor: 'TPO', text: 'TPO accepts and plans logistics in chat', kind: 'feature', stage: 'Drive setup', href: 'drives', how: 'Drive chat with venue, labs, PPT and travellers. Nudge, edit or withdraw a stalled invite.' },
  { n: 7, actor: 'Student', text: 'Sponsored practice tracks', kind: 'feature', stage: 'Attract', href: 'roles', how: 'Students practise on your track and challenge before the drive; scores show on the careers page.' },
  { n: 8, actor: 'Student', text: 'One-tap apply', kind: 'feature', stage: 'Attract', href: 'workbench', how: 'CampusOS profile is already verified, so applying is one tap.' },
  { n: 9, actor: 'CampusOS', text: 'Auto-eligibility from the registrar', kind: 'rule', stage: 'Drive setup', href: 'automations', how: 'CGPA, backlogs, branch and batch are checked against registrar data, not self-reported.' },
  { n: 10, actor: 'CampusOS', text: 'Reuse AIVI test or run a proctored test', kind: 'feature', stage: 'Assess', href: 'assessments', how: 'Reuse the AIVI benchmark as round 1, or run a proctored test. Vendor scores arrive by webhook.' },
  { n: 11, actor: 'CampusOS', text: 'Rule 1: shortlist and send booking link', kind: 'rule', stage: 'Screen', href: 'automations', how: 'Test ≥ cutoff and AES ≥ bar → shortlist, unmask CGPA and phone, send the slot link.' },
  { n: 12, actor: 'Student', text: 'Student books a slot, WhatsApp reminder', kind: 'feature', stage: 'Interview', href: 'interviews', how: 'Each student picks a panel slot; WhatsApp reminder 2 hours before.' },
  { n: 13, actor: 'HR & panel', text: 'Multi-round video + async STAR round', kind: 'feature', stage: 'Interview', href: 'interviews', how: 'Per-panelist scorecards; the async STAR answer is reviewed in the dossier.' },
  { n: 14, actor: 'Company systems', text: 'Calendar invites and auto links', kind: 'bridge', stage: 'Interview', href: 'integrations', how: 'Google Workspace or Outlook invite with a video link on booking.' },
  { n: 15, actor: 'CampusOS', text: 'Rule 2: all scored and avg 4+ → Offer ready', kind: 'rule', stage: 'Interview', href: 'automations', how: 'Waits for every assigned panelist. 3.5–4 goes to the waitlist.' },
  { n: 16, actor: 'HR & panel', text: 'Bulk offers approved in Slack', kind: 'feature', stage: 'Offer', href: 'offers', how: 'Rule 7 drafts offers from the template; one approval in Slack sends them all.' },
  { n: 17, actor: 'Student', text: 'Aadhaar eSign', kind: 'bridge', stage: 'Offer', href: 'offers', how: 'Student signs with Aadhaar OTP; expiry and reminders run on their own.' },
  { n: 18, actor: 'TPO', text: 'TPO lock + renege signal', kind: 'feature', stage: 'Offer', href: 'offers', how: 'TPO verifies and locks Placed. Other offers on the TPO board raise the renege risk.' },
  { n: 19, actor: 'Company systems', text: 'HRMS bridge', kind: 'bridge', stage: 'Pre-join', href: 'prejoin', how: 'Placed hires are pushed to Workday as pre-hires. No re-typing.' },
  { n: 20, actor: 'Company systems', text: 'Employee ID, BGV, DigiLocker', kind: 'bridge', stage: 'Pre-join', href: 'prejoin', how: 'Employee ID and work email pulled back; BGV and DigiLocker documents start automatically.' },
  { n: 21, actor: 'Student', text: 'Pre-joining learning path', kind: 'feature', stage: 'Pre-join', href: 'prejoin', how: 'Learning path progress keeps hires engaged and lowers renege.' },
  { n: 22, actor: 'Company systems', text: 'Day 1, then 6- and 12-month ratings', kind: 'bridge', stage: 'Review', href: 'analytics', how: 'Day 1 attendance and manager ratings come back from the HRMS.' },
  { n: 23, actor: 'CampusOS', text: 'Quality loop into AES and college scorecards', kind: 'feature', stage: 'Review', href: 'analytics', how: 'Ratings recalibrate AES and rank colleges for next season.' },
]

const ACTORS: Actor[] = ['Student', 'TPO', 'HR & panel', 'CampusOS', 'Company systems']
const KIND: Record<Kind, { label: string; cls: string; icon?: React.ComponentType<{ className?: string }> }> = {
  live: { label: 'Live today', cls: 'border-slate-200 bg-white text-slate-700' },
  manual: { label: 'Manual step', cls: 'border-red-300 bg-red-50 text-red-800', icon: AlertTriangle },
  feature: { label: 'New feature', cls: 'border-blue-200 bg-blue-50 text-blue-800', icon: Sparkles },
  rule: { label: 'Automation rule', cls: 'border-violet-200 bg-violet-50 text-violet-800', icon: Zap },
  bridge: { label: 'Bridge to company systems', cls: 'border-orange-200 bg-orange-50 text-orange-800', icon: Plug },
}

export function Funnel() {
  const [tab, setTab] = useState<'updated' | 'current' | 'stages'>('updated')
  return (
    <>
      <PageHead eyebrow="How the new portal works" title="Funnel map" sub="The old flow had two manual steps: importing test scores by hand and re-typing every hire into the HRMS. The updated flow removes both. Each step links to the screen that runs it." />
      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'updated', label: 'Updated funnel', n: 23 }, { id: 'current', label: 'Current funnel', n: CURRENT.length }, { id: 'stages', label: 'By hiring stage', n: 10 }]} />
      <div className="mt-4 flex flex-wrap gap-2">{(tab === 'current' ? ['live', 'manual'] : ['feature', 'rule', 'bridge']).map(k => { const m = KIND[k as Kind]; return <span key={k} className={cx('inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold', m.cls)}>{m.icon && <m.icon className="h-3 w-3" />}{m.label}</span> })}</div>

      {tab !== 'stages' && (
        <Card className="mt-4 overflow-x-auto" pad={false}>
          <div className="grid min-w-[960px] grid-cols-5">
            {ACTORS.map(a => <div key={a} className="border-b border-r border-slate-200 bg-slate-50 px-3 py-2.5 text-center text-xs font-bold uppercase tracking-wide text-slate-500 last:border-r-0">{a}</div>)}
            {(tab === 'current' ? CURRENT.map((x, i) => ({ ...x, n: i + 1, href: '', how: '' })) : UPDATED).map(step => (
              <FunnelRow key={step.n} col={ACTORS.indexOf(step.actor)}>
                {step.href ? (
                  <a href={`#${step.href}`} title={step.how} className={cx('group block rounded-lg border px-3 py-2 text-[12px] font-medium shadow-sm transition hover:shadow-md', KIND[step.kind].cls)}>
                    <span className="mr-1 font-bold opacity-60">{step.n}.</span>{step.text}<span className="mt-1 hidden text-[11px] font-normal opacity-80 group-hover:block">{step.how}</span><ArrowRight className="ml-1 inline h-3 w-3 opacity-50" />
                  </a>
                ) : (
                  <div className={cx('rounded-lg border px-3 py-2 text-[12px] font-medium', KIND[step.kind].cls)}><span className="mr-1 font-bold opacity-60">{step.n}.</span>{step.text}</div>
                )}
              </FunnelRow>
            ))}
          </div>
        </Card>
      )}

      {tab === 'stages' && (
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {STAGES.map((st, i) => {
            const steps = UPDATED.filter(u => u.stage === st)
            return (
              <Card key={st}>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-600">Stage {i + 1}</p>
                <p className="text-base font-semibold text-slate-900">{st}</p>
                <div className="mt-3 space-y-2">
                  {steps.length ? steps.map(u => <a key={u.n} href={`#${u.href}`} className="block rounded-lg bg-slate-50 p-2.5 hover:bg-blue-50"><p className="text-[12px] font-semibold text-slate-800">{u.n}. {u.text}</p><p className="mt-0.5 text-[11px] text-slate-500">{u.how}</p></a>) : <StageExtra stage={st} />}
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <Card className="mt-6">
        <p className="text-sm font-semibold text-slate-900">What changed for HR</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {[['Score CSV import', 'Scores arrive by webhook and Rule 1 shortlists on its own.'], ['Re-typing hires into Workday', 'The HRMS bridge pushes pre-hires and pulls back employee ID and Day 1.'], ['One slot for everyone', 'Each student books a slot with their own panel and WhatsApp reminders.']].map(([a, b]) => (
            <div key={a} className="flex gap-2.5 rounded-lg bg-emerald-50 p-3"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /><div><p className="text-[13px] font-semibold text-slate-800"><s className="text-slate-400">{a}</s></p><p className="text-xs text-slate-600">{b}</p></div></div>
          ))}
        </div>
      </Card>
    </>
  )
}

function FunnelRow({ col, children }: { col: number; children: React.ReactNode }) {
  return <>{[0, 1, 2, 3, 4].map(i => <div key={i} className="border-r border-slate-100 px-2.5 py-1.5 last:border-r-0">{i === col ? children : null}</div>)}</>
}

function StageExtra({ stage }: { stage: string }) {
  const extra: Record<string, [string, string]> = {
    Attract: ['Careers page + challenge', 'roles'],
    Screen: ['Blind mode, compare, saved views', 'workbench'],
  }
  const e = extra[stage]
  return e ? <a href={`#${e[1]}`} className="block rounded-lg bg-slate-50 p-2.5 text-[12px] font-semibold text-slate-800 hover:bg-blue-50">{e[0]}</a> : null
}
