import { useRef, useState } from 'react'
import { ClipboardCheck, Upload, Webhook, Download, Zap, Play, CheckCircle2, XCircle, AlertTriangle, Send, Save, Copy, RefreshCcw, FileArchive, Filter, ListChecks, Bell, MailX, Lock, FileSignature } from 'lucide-react'
import { useStore } from '../store'
import * as E from '../logic/engine'
import type { Prefs, RuleId } from '../logic/types'
import { fmtDT, relative } from '../logic/time'
import { Button, Card, CardHead, DotChip, Field, IconChip, Modal, Pill, SourceTag, Toggle, cx, inputCls } from '../components/ui'
import { candidateRows, importScores, type ImportRow } from './atsLogic'

const PARTNERS = ['HackerRank', 'Mettl', 'CodeSignal', 'SHL', 'Custom']
const ATS = ['Workday', 'Darwinbox', 'Keka', 'Greenhouse', 'Custom']
type ToastFn = (t: string, tone?: 'ok' | 'info' | 'warn') => void

/** Plain words for the seven automatic rules (spec "Automatic rules" list). */
const RULE_PLAIN: Record<RuleId, { name: string; when: string; does: string; icon: React.ComponentType<{ className?: string }> }> = {
  r1_shortlist: { name: 'Auto-shortlist', when: 'When a test score arrives', does: 'Score at or above the job pass mark moves the student to Shortlisted and sends the booking link.', icon: ListChecks },
  r2_advance: { name: 'Ready for offer', when: 'When the last scorecard is in', does: 'Average 4 or more moves to Ready for offer. 3.5 to 4 goes to the waitlist. Lower is not moving forward.', icon: Send },
  r3_reminders: { name: 'Reminders', when: 'As time passes', does: 'Reminds panelists 24 hours after an interview with no scorecard, and students 48 hours before an offer expires.', icon: Bell },
  r4_autoreject: { name: 'Polite no', when: 'When a student is not moving forward', does: 'Sends a kind, branded note after a short wait so no student is left guessing.', icon: MailX },
  r5_autoclose: { name: 'Auto-close', when: 'When the TPO confirms hires', does: 'Closes the job once confirmed hires reach the headcount.', icon: Lock },
  r6_backfill: { name: 'Backfill', when: 'When a student declines or backs out', does: 'Moves the top waitlisted student for the same job to Ready for offer and tells HR.', icon: RefreshCcw },
  r7_bulkoffer: { name: 'One-click offers', when: 'When students are Ready for offer', does: 'Builds offer letters from your template so you send them all after one approval.', icon: FileSignature },
}

function download(name: string, text: string, toast: ToastFn) {
  try {
    if (typeof URL.createObjectURL !== 'function') throw new Error('no blob urls')
    const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url; a.download = name
    document.body.appendChild(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast(`${name} downloaded`)
  } catch {
    toast('This browser blocked the download. Try again in Chrome or Edge.', 'warn')
  }
}

export function Ats() {
  const { s, update } = useStore()
  const importRef = useRef<HTMLDivElement>(null)
  const partner = s.integrations.find(i => i.category === 'Assessments' && i.status === 'connected')
  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-bold tracking-tight text-slate-900">ATS & Webhooks</h1><DotChip tone={partner ? 'green' : 'amber'}>{partner ? `${partner.vendor ?? partner.name} connected` : 'No test partner'}</DotChip></div>
          <p className="mt-1 text-sm text-slate-500">Tests, scores and your HR system. Scores come in, the rules move students on, and hires flow to your ATS.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" icon={Play} onClick={() => update(E.runAutomations, 'Rules ran on every drive')}>Run rules</Button>
          <Button icon={Upload} onClick={() => importRef.current?.scrollIntoView?.({ behavior: 'smooth' })}>Paste scores</Button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <PartnerCard />
        <div ref={importRef}><ImportCard /></div>
        <WebhookCard />
        <ExportCard />
      </div>
      <RulesCard />
    </>
  )
}

// 6.1
function PartnerCard() {
  const { s, toast } = useStore()
  const partner = s.integrations.find(i => i.category === 'Assessments' && i.status === 'connected')
  const [pick, setPick] = useState(partner?.vendor ?? 'HackerRank')
  const [inviteOpen, setInviteOpen] = useState(false)
  const open = s.roles.filter(r => r.status === 'open')
  return (
    <Card>
      <CardHead title="Assessment partner" sub="The test students take after they pass your bar" icon={ClipboardCheck} tone="violet" />
      <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-3">
        <IconChip icon={CheckCircle2} tone={partner ? 'emerald' : 'slate'} />
        <div className="min-w-0 flex-1"><p className="text-[13px] font-semibold text-slate-900">{partner ? partner.name : 'No partner connected'}</p><p className="text-[11px] text-slate-500">{partner ? partner.detail : 'Pick a partner below to start sending tests'}</p></div>
        {partner && <Pill tone="green">Connected</Pill>}
      </div>
      <div className="mt-3 space-y-1.5">
        {open.map(r => <div key={r.id} className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-[13px]"><span className="truncate text-slate-600">{r.title}</span><span className="whitespace-nowrap font-semibold text-slate-900">Pass mark {r.testCutoff}%</span></div>)}
      </div>
      <div className="mt-4 flex flex-wrap items-end gap-2">
        <div className="min-w-[160px] flex-1"><Field label="Change partner"><select aria-label="Change partner" className={inputCls} value={pick} onChange={e => { const v = e.target.value; setPick(v); toast(v === partner?.vendor ? `${v} stays your test partner` : `${v} picked. In this demo, scores still arrive from ${partner?.vendor ?? 'HackerRank'}`, 'info') }}>{PARTNERS.map(p => <option key={p}>{p}</option>)}</select></Field></div>
        <Button variant="secondary" icon={Send} onClick={() => setInviteOpen(true)}>Send test links</Button>
        <Button variant="secondary" icon={Save} onClick={() => toast('Test settings saved')}>Save</Button>
      </div>
      {inviteOpen && <InviteModal onClose={() => setInviteOpen(false)} />}
    </Card>
  )
}

function InviteModal({ onClose }: { onClose: () => void }) {
  const { s, toast } = useStore()
  const live = s.drives.filter(d => d.status === 'live')
  const [drive, setDrive] = useState(live[0]?.id ?? '')
  const waiting = s.candidates.filter(c => c.driveId === drive && c.stage === 'eligible').length
  return (
    <Modal open onClose={onClose} title="Send test links" sub="Every student in the drive who passed your bar gets a test link." footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button disabled={!waiting} title={waiting ? undefined : 'Nobody in this drive is waiting for a test'} onClick={() => { toast(`Test link sent to ${waiting} student${waiting === 1 ? '' : 's'}`); onClose() }}>Send links</Button></>}>
      {live.length ? <Field label="Drive"><select aria-label="Drive" className={inputCls} value={drive} onChange={e => setDrive(e.target.value)}>{live.map(d => <option key={d.id} value={d.id}>{E.collegeOf(s, d.collegeId).short} · {E.byId(s.roles, d.roleId)?.title}</option>)}</select></Field> : <p className="text-sm text-slate-500">No live drives yet. Invite a college first.</p>}
      <p className="mt-3 text-xs text-slate-500">{waiting ? `${waiting} student${waiting === 1 ? ' is' : 's are'} waiting for a test in this drive.` : 'Nobody in this drive is waiting for a test right now.'}</p>
    </Modal>
  )
}

// 6.2
const GROUPS: { kind: ImportRow['kind']; label: string; tone: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { kind: 'shortlisted', label: 'Auto-shortlisted', tone: 'text-emerald-700', icon: CheckCircle2 },
  { kind: 'scored', label: 'Score saved', tone: 'text-blue-700', icon: CheckCircle2 },
  { kind: 'not_waiting', label: 'Skipped', tone: 'text-amber-700', icon: AlertTriangle },
  { kind: 'not_found', label: 'Not found', tone: 'text-red-700', icon: XCircle },
  { kind: 'unreadable', label: 'Could not read', tone: 'text-red-700', icon: XCircle },
]

function ImportCard() {
  const { s, update, toast } = useStore()
  const [text, setText] = useState('')
  const [rows, setRows] = useState<ImportRow[] | null>(null)
  const [r1WasOn, setR1WasOn] = useState(true)
  const r1On = E.rule(s, 'r1_shortlist').enabled
  const run = () => {
    const res = importScores(s, text)
    setRows(res.rows); setR1WasOn(r1On)
    const saved = res.rows.filter(r => r.kind === 'scored' || r.kind === 'shortlisted').length
    const moved = res.rows.filter(r => r.kind === 'shortlisted').length
    if (saved) update(() => res.s, `${saved} score${saved === 1 ? '' : 's'} imported${moved ? `, ${moved} auto-shortlisted` : ''}`)
    else toast('No scores were saved. See the list below.', 'warn')
  }
  const name = (id?: string) => { const c = E.byId(s.candidates, id); return c ? (E.piiVisible(c) ? c.name : E.maskName(c)) : '' }
  return (
    <Card>
      <CardHead title="Import scores & auto-shortlist" sub="Paste one student per line: roll number, then score" icon={Upload} tone="blue" />
      <textarea aria-label="Scores to import" rows={4} value={text} onChange={e => setText(e.target.value)} placeholder={'20224103,88\n20236083,64'} className={cx(inputCls, 'h-auto py-2 font-mono text-[12px]')} />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="max-w-sm text-[12px] text-slate-500">{r1On ? 'Auto-shortlist is on: a score at or above the pass mark shortlists the student.' : 'Auto-shortlist is off: scores are saved but nobody moves on their own.'}</p>
        <Button icon={Upload} disabled={!text.trim()} title={text.trim() ? undefined : 'Paste at least one line first'} onClick={run}>Import scores</Button>
      </div>
      {rows && (
        <div className="mt-4 space-y-3 border-t border-slate-100 pt-4" aria-live="polite">
          {!r1WasOn && rows.some(r => r.kind === 'scored') && <p className="rounded-lg bg-amber-50 px-3 py-2 text-[12px] text-amber-800">Auto-shortlist is off, so nobody was shortlisted. Turn it on under Automatic rules, or shortlist by hand.</p>}
          {GROUPS.map(g => {
            const list = rows.filter(r => r.kind === g.kind)
            if (!list.length) return null
            const I = g.icon
            return (
              <div key={g.kind}>
                <p className={cx('mb-1 flex items-center gap-1 text-[12px] font-semibold', g.tone)}><I className="h-3.5 w-3.5" />{g.label} ({list.length}){g.kind === 'shortlisted' && <span className="font-normal text-slate-500">, because Auto-shortlist is on</span>}</p>
                <ul className="space-y-1">{list.map((r, i) => <li key={g.kind + i} className="flex flex-wrap gap-x-2 rounded-lg bg-slate-50 px-3 py-1.5 text-[12px]"><b className="text-slate-800">{r.candidateId ? name(r.candidateId) : r.input}</b><span className="text-slate-500">{r.note}</span></li>)}</ul>
              </div>
            )
          })}
          {!rows.length && <p className="text-[12px] text-slate-500">Nothing to read. Paste lines like 20224103,88.</p>}
        </div>
      )}
    </Card>
  )
}

// 6.3
function WebhookCard() {
  const { s, update, toast } = useStore()
  const hrms = s.integrations.find(i => i.id === 'i-hrms')
  const wh = s.prefs?.webhook ?? {}
  const system = wh.system ?? hrms?.vendor ?? 'Workday'
  const sw = { realtime: wh.realtime ?? true, offer: wh.offer ?? true, lock: wh.lock ?? true }
  const setWh = (patch: NonNullable<Prefs['webhook']>) => update(x => E.setPref(x, 'webhook', { ...(x.prefs?.webhook ?? {}), ...patch }))
  const url = `https://hooks.rsystems-demo.com/${system.toLowerCase()}/campusos`
  const pings = s.log.filter(l => l.rule === 'ATS webhook').slice(0, 4)
  const pushed = s.candidates.map(c => c.hrms?.pushedAt).filter((x): x is string => !!x).sort()
  const last = pings[0]?.at ?? pushed[pushed.length - 1]
  const SW: [keyof typeof sw, string][] = [['realtime', 'Send every change at once'], ['offer', 'Send when an offer is signed'], ['lock', 'Send when the TPO confirms a hire']]
  return (
    <Card>
      <CardHead title="Outbound ATS webhook sync" sub="Hires and stage changes go to your HR system" icon={Webhook} tone="teal" right={<Pill tone="green">{system}</Pill>} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="HR system"><select aria-label="HR system" className={inputCls} value={system} onChange={e => { setWh({ system: e.target.value }); toast(`HR system set to ${e.target.value}`, 'info') }}>{ATS.map(a => <option key={a}>{a}</option>)}</select></Field>
        <Field label="Last sync"><p className="flex h-9 items-center text-[13px] font-semibold text-slate-800">{last ? `${relative(last, s.now)} · ${fmtDT(last)}` : 'Not synced yet'}</p></Field>
      </div>
      <p className="mt-3 truncate rounded-lg bg-slate-50 px-3 py-2 font-mono text-[11.5px] text-slate-600" title={url}>{url}</p>
      <div className="mt-3 space-y-2">{SW.map(([k, l]) => <div key={k} className="flex items-center justify-between text-[13px] text-slate-700"><span>{l}</span><Toggle label={l} on={sw[k]} onChange={v => { setWh({ [k]: v }); toast(`${l}: ${v ? 'on' : 'off'}`, 'info') }} /></div>)}</div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="secondary" icon={Send} onClick={() => update(x => { const d = E.clone(x); E.log(d, 'ATS webhook', `Test ping to ${system}: OK, answered in 210 ms`); return d }, `Test ping sent. ${system} answered OK`)}>Send test</Button>
        <Button variant="secondary" icon={Save} onClick={() => { setWh({ system, ...sw }); toast(`Webhook saved. ${system} gets updates as set above`) }}>Save webhook</Button>
      </div>
      {pings.length > 0 && <ul className="mt-3 space-y-1">{pings.map(p => <li key={p.id} className="flex gap-2 text-[12px]"><span className="w-16 shrink-0 text-slate-400">{relative(p.at, s.now)}</span><span className="text-slate-700">{p.text}</span></li>)}</ul>}
      <details className="mt-4 rounded-lg border border-slate-200 px-3 py-2">
        <summary className="cursor-pointer text-[12px] font-semibold text-slate-600">Advanced (for your IT team)</summary>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button size="sm" variant="ghost" icon={Copy} onClick={() => { try { void navigator.clipboard?.writeText(url)?.catch(() => undefined) } catch { /* ignore */ } toast('Address copied') }}>Copy address</Button>
          <Button size="sm" variant="ghost" icon={RefreshCcw} onClick={() => toast('New signing secret made. Share it with your IT team')}>New secret</Button>
        </div>
      </details>
    </Card>
  )
}

// 6.4
function ExportCard() {
  const { s, toast } = useStore()
  const drives = s.drives.filter(d => s.candidates.some(c => c.driveId === d.id))
  const offers = s.candidates.filter(c => c.offer)
  const joined = s.candidates.filter(c => c.stage === 'joined')
  const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return (
    <Card>
      <CardHead title="Export center" sub="Download a spreadsheet. Names stay hidden until a student is shortlisted." icon={Download} tone="amber" />
      <div className="divide-y divide-slate-100">
        {drives.map(d => {
          const list = s.candidates.filter(c => c.driveId === d.id)
          const col = E.collegeOf(s, d.collegeId), role = E.byId(s.roles, d.roleId)
          return (
            <div key={d.id} className="flex items-center gap-3 py-2.5">
              <div className="min-w-0 flex-1"><p className="truncate text-[13px] font-semibold text-slate-800">{col.short} · {role?.title}</p><p className="text-[11px] text-slate-500">{list.length} students · {d.batch} batch</p></div>
              <button onClick={() => download(`${slug(col.short)}-${slug(role?.title ?? 'job')}-students.csv`, candidateRows(s, list), toast)} className="rounded-lg bg-blue-50 px-2.5 py-1.5 text-[12px] font-semibold text-blue-700 hover:bg-blue-100">Export CSV</button>
            </div>
          )
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
        <Button size="sm" variant="secondary" icon={Download} disabled={!offers.length} title={offers.length ? undefined : 'No offers yet'} onClick={() => download('offers.csv', candidateRows(s, offers), toast)}>Offers ({offers.length})</Button>
        <Button size="sm" variant="secondary" icon={Download} disabled={!joined.length} title={joined.length ? undefined : 'Nobody has joined yet'} onClick={() => download('joined.csv', candidateRows(s, joined), toast)}>Joined ({joined.length})</Button>
        <Button size="sm" variant="secondary" icon={FileArchive} onClick={() => toast('Resumes ZIP is not part of this demo', 'info')}>Resumes ZIP</Button>
      </div>
    </Card>
  )
}

// 6.5
function RulesCard() {
  const { s, update } = useStore()
  const pending = Math.max(0, E.runAutomations(s).log.length - s.log.length)
  return (
    <Card className="mt-6">
      <CardHead title={<span className="flex flex-wrap items-center gap-2">Automatic rules <SourceTag src="Staging fix" /></span>} sub="Each rule runs on its own. Switch one off and it stops at once." icon={Zap} tone="blue" right={<Button icon={Play} onClick={() => update(E.runAutomations, pending ? `Rules ran: ${pending} thing${pending === 1 ? '' : 's'} done` : 'Rules ran. Nothing to do right now')}>Run rules now</Button>} />
      <div className="mb-3 flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3 text-[13px]"><IconChip icon={Filter} tone="slate" size="sm" /><div className="flex-1"><b className="text-slate-800">Bar check</b><span className="ml-2 text-slate-500">When a student applies, anyone below your bar is marked “Below your bar” with the reason.</span></div><Pill tone="slate">Always on</Pill></div>
      <div className="grid gap-3 lg:grid-cols-2">
        {s.rules.map((r, i) => {
          const p = RULE_PLAIN[r.id]
          return (
            <div key={r.id} className={cx('flex items-start gap-3 rounded-xl border border-slate-200 p-4', !r.enabled && 'bg-slate-50')}>
              <IconChip icon={p.icon} tone={r.enabled ? 'blue' : 'slate'} />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-slate-900">{p.name}</p>
                <p className="text-[11px] font-medium text-slate-500">{p.when}</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">{p.does}</p>
              </div>
              <div className="flex flex-col items-end gap-1"><Toggle label={p.name} on={r.enabled} onChange={v => update(x => { const d = E.clone(x); d.rules.find(y => y.id === r.id)!.enabled = v; E.log(d, 'Rules', `Rule ${i + 1} · ${p.name} turned ${v ? 'on' : 'off'} by ${E.me(d).name}`); return d }, `Rule ${i + 1} · ${p.name} turned ${v ? 'on' : 'off'}`)} /><span className="text-[10px] text-slate-400">{r.enabled ? 'On' : 'Off'}</span></div>
            </div>
          )
        })}
      </div>
    </Card>
  )
}
