import { useState } from 'react'
import { FileSignature, Send, CheckCircle2, Lock, UploadCloud, UserCheck, Download, Search, Printer, FileText, PenLine, XCircle, IndianRupee, Briefcase, Users, History as HistoryIcon, BellRing, CalendarPlus, Undo2 } from 'lucide-react'
import { useStore, go } from '../store'
import * as E from '../logic/engine'
import type { Candidate, Stage, State } from '../logic/types'
import { fmtDateY, relative } from '../logic/time'
import { Avatar, Button, Card, CardHead, DotChip, Field, Kpi, Modal, Pill, SourceTag, Tabs, cx, inputCls, lpa } from '../components/ui'
import { Dossier, StagePill, displayName } from '../components/Candidate'

// ---------- page helpers (kept here, not in the shared engine) ----------

/** Save a custom package and joining date on an offer-ready student. Returns the same state when the package is outside the band. */
function saveOfferDraft(s: State, id: string, ctc: number, joiningIso: string): State {
  const c0 = s.candidates.find(x => x.id === id)
  if (!c0 || c0.stage !== 'offer_ready') return s
  const role = E.roleOf(s, c0)
  if (!(ctc >= role.ctcMin && ctc <= role.ctcMax)) return s
  const d = E.clone(s)
  const c = d.candidates.find(x => x.id === id)!
  const base = E.offerFor(d, c)
  const variable = +(ctc * d.settings.offerTemplate.variablePct / 100).toFixed(2)
  c.offer = { ...base, ctcLpa: ctc, variableLpa: variable, baseLpa: +(ctc - variable).toFixed(2), joiningDate: joiningIso }
  c.history.push({ at: d.now, stage: 'note', by: E.memberName(d, d.me), note: `Offer set to ₹${ctc} LPA, joining ${fmtDateY(joiningIso)}` })
  E.log(d, 'Offer form', `${c.name}: package ₹${ctc} LPA saved, ready for e-sign`)
  return d
}

/** Send for e-sign through the engine, keeping any package and joining date HR saved in the offer form. */
function sendWithDrafts(s: State, ids: string[]): State {
  const drafts = new Map(s.candidates.filter(c => ids.includes(c.id) && c.stage === 'offer_ready' && c.offer).map(c => [c.id, c.offer!]))
  const d = E.sendOffers(s, ids, s.me, 'Portal')
  if (d === s || !drafts.size) return d
  for (const c of d.candidates) {
    const o = drafts.get(c.id)
    if (!o || c.stage !== 'offer_sent' || !c.offer) continue
    c.offer = { ...c.offer, ctcLpa: o.ctcLpa, baseLpa: o.baseLpa, variableLpa: o.variableLpa, joiningDate: o.joiningDate }
    const h = c.history[c.history.length - 1]
    if (h) h.note = h.note.replace(/₹[\d.]+ LPA/, `₹${o.ctcLpa} LPA`)
  }
  return d
}

const PIPE: { stage: Stage; label: string; tone: string }[] = [
  { stage: 'offer_ready', label: 'Ready for offer', tone: 'bg-amber-500' },
  { stage: 'offer_sent', label: 'Approved / Sent', tone: 'bg-orange-500' },
  { stage: 'accepted', label: 'Signed', tone: 'bg-teal-500' },
  { stage: 'placed', label: 'TPO confirmed', tone: 'bg-green-600' },
  { stage: 'joined', label: 'Joined', tone: 'bg-emerald-600' },
]

type Group = 'sent' | 'accepted' | 'joined' | 'lost'
const GROUP: Record<Group, { label: string; stages: Stage[] }> = {
  sent: { label: 'Offers sent', stages: ['offer_sent', 'accepted', 'placed', 'joined', 'declined', 'reneged'] },
  accepted: { label: 'Accepted', stages: ['accepted', 'placed', 'joined'] },
  joined: { label: 'Joined', stages: ['joined'] },
  lost: { label: 'Reneged or declined', stages: ['declined', 'reneged'] },
}
const HIRED: Stage[] = ['accepted', 'placed', 'joined']

export function Batches() {
  const { s, update, toast } = useStore()
  const [sel, setSel] = useState<string[]>([])
  const [form, setForm] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const [tab, setTab] = useState<'all' | '2026' | '2025'>('all')
  const [q, setQ] = useState('')
  const [group, setGroup] = useState<Group | null>(null)
  const [pdf, setPdf] = useState<string | null>(null)
  const blind = s.settings.blindMode
  const role = s.activeRoleId === 'all' ? undefined : E.byId(s.roles, s.activeRoleId)
  const name = (c: Candidate) => displayName(c, blind)

  // ---------- 4.1 pipeline ----------
  const inPipe = s.candidates.filter(c => PIPE.some(p => p.stage === c.stage) && c.batch >= 2026 && (!role || E.roleOf(s, c).id === role.id))
  const ready = inPipe.filter(c => c.stage === 'offer_ready')
  const selReady = ready.filter(c => sel.includes(c.id))
  const sendEsign = () => {
    const ids = selReady.map(c => c.id)
    update(x => sendWithDrafts(x, ids), `${ids.length} offer${ids.length === 1 ? '' : 's'} sent for e-sign. Students sign online`)
    setSel([])
  }

  // ---------- 4.3 to 4.5 history ----------
  const withOffer = s.candidates.filter(c => c.offer && GROUP.sent.stages.includes(c.stage))
  const count = (g: Group) => withOffer.filter(c => GROUP[g].stages.includes(c.stage)).length
  const hiredAll = withOffer.filter(c => HIRED.includes(c.stage))
  const tabRows = withOffer.filter(c => tab === 'all' || c.batch === Number(tab))
  const rows = tabRows.filter(c => (!group || GROUP[group].stages.includes(c.stage)) && (!q.trim() || name(c).toLowerCase().includes(q.trim().toLowerCase())))
  const driveIds = [...new Set(rows.map(c => c.driveId))]
  const drives = driveIds.map(id => E.byId(s.drives, id)).filter((d): d is NonNullable<typeof d> => !!d).sort((a, b) => b.batch - a.batch)
  const batchN = (b: number) => withOffer.filter(c => c.batch === b).length

  const exportCsv = () => {
    const lines = ['name,college,role,branch,batch,package_lpa,status,joining']
    for (const c of hiredAll) lines.push([name(c), E.collegeOf(s, c.collegeId).short, E.roleOf(s, c).title, c.branch, c.batch, c.offer!.ctcLpa, E.STAGE_META[c.stage].label, fmtDateY(c.offer!.joiningDate)].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
    const csv = lines.join('\n')
    if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
      a.download = 'hired-roster.csv'
      a.click()
      URL.revokeObjectURL?.(a.href)
    }
    toast(`Hired roster downloaded (${hiredAll.length} rows)`, 'info')
  }

  const backfilled = (c: Candidate) => s.candidates.some(x => x.history.some(h => h.by === 'Rule 6 · Backfill' && h.note.includes(`Backfill for ${c.name}`)))

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Past Batches & Hires</h1>
            <DotChip tone="green">{hiredAll.length} hires</DotChip>
          </div>
          <p className="mt-1 max-w-3xl text-sm text-slate-500">Offers in progress, who joined, and every past drive in one place</p>
        </div>
        <div className="flex flex-wrap gap-2"><Button variant="secondary" icon={Download} onClick={exportCsv}>Export roster</Button></div>
      </div>

      {/* 4.1 Offers in progress */}
      <Card>
        <CardHead icon={FileSignature} title={<span className="flex flex-wrap items-center gap-2">Offers in progress <SourceTag src="HirePro" /></span>}
          sub={role ? `Showing ${role.title}. Pick All jobs at the top to see every job.` : 'Every open job'}
          right={<Button icon={Send} disabled={!selReady.length} title={selReady.length ? undefined : 'Tick at least one student in Ready for offer first'} onClick={sendEsign}>Send for e-sign{selReady.length ? ` (${selReady.length})` : ''}</Button>} />
        {!selReady.length && ready.length > 0 && <p className="-mt-2 mb-3 text-xs text-slate-500">Tick students in Ready for offer, then press Send for e-sign. You approve as {E.memberName(s, s.me)}.</p>}
        <div className="grid gap-3 overflow-x-auto md:grid-cols-5">
          {PIPE.map(col => {
            const list = inPipe.filter(c => c.stage === col.stage)
            return (
              <div key={col.stage} className="min-w-[200px] rounded-xl bg-slate-50 p-3">
                <p className="mb-2 flex items-center gap-2 text-[12px] font-semibold text-slate-700"><span className={cx('h-2 w-2 rounded-full', col.tone)} />{col.label}<span className="ml-auto rounded-full bg-white px-1.5 text-[11px] text-slate-500 ring-1 ring-slate-200">{list.length}</span></p>
                <div className="space-y-2">
                  {list.map(c => <PipeCard key={c.id} c={c} name={name(c)} sel={sel.includes(c.id)} onSel={() => setSel(x => x.includes(c.id) ? x.filter(y => y !== c.id) : [...x, c.id])} onOpen={() => setOpen(c.id)} onEdit={() => setForm(c.id)} />)}
                  {!list.length && <p className="px-1 py-3 text-center text-[11px] text-slate-400">No one here yet</p>}
                </div>
              </div>
            )
          })}
        </div>
      </Card>

      {/* 4.3 tiles */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Offers sent" value={count('sent')} sub={group === 'sent' ? 'Showing below' : 'All batches · click to filter'} icon={Send} onClick={() => setGroup(g => g === 'sent' ? null : 'sent')} />
        <Kpi label="Accepted" value={count('accepted')} sub={group === 'accepted' ? 'Showing below' : 'Signed, confirmed or joined'} icon={CheckCircle2} tone="teal" onClick={() => setGroup(g => g === 'accepted' ? null : 'accepted')} />
        <Kpi label="Joined" value={count('joined')} sub={group === 'joined' ? 'Showing below' : 'Day 1 confirmed'} icon={UserCheck} tone="emerald" onClick={() => setGroup(g => g === 'joined' ? null : 'joined')} />
        <Kpi label="Reneged / declined" value={count('lost')} sub={group === 'lost' ? 'Showing below' : 'Backed out or said no'} icon={XCircle} tone="rose" onClick={() => setGroup(g => g === 'lost' ? null : 'lost')} />
      </div>

      {/* 4.4 batch tabs and search */}
      <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
        <Tabs value={tab} onChange={setTab} tabs={[{ id: 'all', label: 'All batches', n: withOffer.length }, { id: '2026', label: 'Batch 2026', n: batchN(2026) }, { id: '2025', label: 'Batch 2025', n: batchN(2025) }]} />
        <div className="flex items-center gap-2">
          {group && <Button size="sm" variant="ghost" onClick={() => setGroup(null)}>Showing {GROUP[group].label.toLowerCase()} · Clear</Button>}
          <label className="relative block w-64"><Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input aria-label="Search hired candidates" placeholder="Search hired candidates" className={cx(inputCls, 'pl-9')} value={q} onChange={e => setQ(e.target.value)} /></label>
        </div>
      </div>

      {/* 4.5 one card per drive */}
      <div className="mt-4 space-y-4">
        {drives.map(d => {
          const col = E.collegeOf(s, d.collegeId), r = E.byId(s.roles, d.roleId)!
          const list = rows.filter(c => c.driveId === d.id)
          const all = withOffer.filter(c => c.driveId === d.id)
          const hired = all.filter(c => HIRED.includes(c.stage))
          const avg = all.length ? all.reduce((a, c) => a + c.offer!.ctcLpa, 0) / all.length : 0
          return (
            <Card key={d.id} pad={false}>
              <div data-testid="drive-card">
                <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-5 py-3.5">
                  <Avatar name={col.short} />
                  <div className="min-w-0 flex-1"><b className="block text-[14px] text-slate-900">{col.name}</b><span className="text-[11px] text-slate-500">{r.title}</span></div>
                  <Pill tone="slate">Batch {d.batch}</Pill>
                  <span className="text-xs text-slate-600"><b className="text-slate-900">{hired.length}</b> hired</span>
                  <span className="text-xs text-slate-600">Avg <b className="text-slate-900">{lpa(+avg.toFixed(1))}</b></span>
                  <Button size="sm" variant="secondary" icon={FileText} onClick={() => setPdf(d.id)}>View PDF</Button>
                  <button onClick={() => go(`college-${d.collegeId}`)} className="h-8 rounded-lg bg-blue-50 px-3 text-xs font-semibold text-blue-700 hover:bg-blue-100">Open workbench</button>
                </div>
                <table className="w-full text-[13px]">
                  <thead><tr className="text-left text-[11px] uppercase tracking-wide text-slate-500"><th className="px-5 py-2 font-semibold">Candidate</th><th className="px-3 py-2 font-semibold">Branch</th><th className="px-3 py-2 font-semibold">Package</th><th className="px-3 py-2 font-semibold">Status & joining</th><th className="px-5 py-2" /></tr></thead>
                  <tbody>{list.map(c => (
                    <tr key={c.id} className="border-t border-slate-50 hover:bg-slate-50">
                      <td className="px-5 py-2.5"><button onClick={() => setOpen(c.id)} className="flex items-center gap-2.5 text-left"><Avatar name={c.name} size="sm" masked={blind && !E.piiVisible(c)} /><b className="text-slate-800">{name(c)}</b></button></td>
                      <td className="px-3 py-2.5 text-slate-600">{c.branch}</td>
                      <td className="px-3 py-2.5 font-semibold text-slate-900">{lpa(c.offer!.ctcLpa)}</td>
                      <td className="px-3 py-2.5"><span className="flex flex-wrap items-center gap-2"><StagePill c={c} /><span className="text-[11px] text-slate-500">{fmtDateY(c.offer!.joiningDate)}</span></span></td>
                      <td className="px-5 py-2.5 text-right">{['declined', 'reneged'].includes(c.stage) && r.status === 'open' && (backfilled(c)
                        ? <Pill tone="green">Backfilled</Pill>
                        : <Button size="sm" variant="secondary" onClick={() => update(x => E.backfill(x, c.id), 'Backfill ran. Top waitlisted student moved to Ready for offer if there was one')}>Find backfill</Button>)}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            </Card>
          )
        })}
        {!drives.length && (
          <Card className="text-center">
            <HistoryIcon className="mx-auto mb-2 h-6 w-6 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">No hires match this view</p>
            <p className="mt-1 text-xs text-slate-500">Try another batch or clear the search.</p>
            <Button className="mt-3" variant="secondary" onClick={() => { setQ(''); setGroup(null); setTab('all') }}>Show everything</Button>
          </Card>
        )}
      </div>

      <Dossier id={open} onClose={() => setOpen(null)} />
      {form && <OfferForm id={form} onClose={() => setForm(null)} />}
      {pdf && <DrivePdf driveId={pdf} rows={withOffer.filter(c => c.driveId === pdf)} name={name} onClose={() => setPdf(null)} />}
    </>
  )
}

function PipeCard({ c, name, sel, onSel, onOpen, onEdit }: { c: Candidate; name: string; sel: boolean; onSel: () => void; onOpen: () => void; onEdit: () => void }) {
  const { s, update } = useStore()
  const col = E.collegeOf(s, c.collegeId)
  const ctc = c.offer?.ctcLpa ?? E.offerFor(s, c).ctcLpa
  const act = (fn: (x: State) => State, msg: string) => update(fn, msg)
  const [withdrawing, setWithdrawing] = useState(false)
  const canWithdraw = ['offer_ready', 'offer_sent', 'accepted'].includes(c.stage)
  return (
    <div className={cx('rounded-lg border bg-white p-2.5', sel ? 'border-blue-400' : 'border-slate-200')}>
      <div className="flex items-start gap-2">
        {c.stage === 'offer_ready' && <input type="checkbox" aria-label={`Select ${c.name}`} className="mt-1 accent-blue-600" checked={sel} onChange={onSel} />}
        <button onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-2 text-left">
          <Avatar name={c.name} size="sm" />
          <span className="min-w-0"><b className="block truncate text-[12px] text-slate-800">{name}</b><span className="block truncate text-[11px] text-slate-500">{col.short} · {lpa(ctc)}</span></span>
        </button>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {c.stage === 'offer_ready' && <Button size="sm" variant="secondary" icon={PenLine} aria-label={`Edit offer for ${c.name}`} onClick={onEdit}>Edit offer</Button>}
        {c.stage === 'offer_sent' && <>
          <Button size="sm" variant="success" onClick={() => act(x => E.esign(x, c.id), `${c.name} signed the offer (demo)`)}>Mark signed</Button>
          <Button size="sm" variant="ghost" onClick={() => act(x => E.declineOffer(x, c.id), `${c.name} declined. Backfill rule ran`)}>Mark declined</Button>
          <Button size="sm" variant="secondary" icon={BellRing} aria-label={`Remind ${c.name}`} title="Sends the student a nudge to e-sign" onClick={() => act(x => E.remindOffer(x, c.id), `Reminder sent to ${name} to e-sign`)}>Remind</Button>
          <Button size="sm" variant="secondary" icon={CalendarPlus} aria-label={`Extend ${c.name}`} title="Gives the student 3 more days to sign" onClick={() => act(x => E.extendOffer(x, c.id, 3), `${name} has 3 more days to sign`)}>Extend 3 days</Button>
        </>}
        {canWithdraw && <Button size="sm" variant="ghost" icon={Undo2} aria-label={`Withdraw ${c.name}`} onClick={() => setWithdrawing(true)}>Withdraw</Button>}
        {c.stage === 'accepted' && <Button size="sm" variant="success" icon={Lock} onClick={() => act(x => E.tpoLock(x, c.id), `${col.short} TPO confirmed ${c.name}`)}>TPO confirm</Button>}
        {c.stage === 'placed' && <>
          <Button size="sm" variant="secondary" icon={UploadCloud} disabled={!!c.hrms?.pushedAt} title={c.hrms?.pushedAt ? `Already sent to ${s.company.hrms}` : undefined} onClick={() => act(x => E.pushHrms(x, c.id), `${c.name} sent to ${s.company.hrms}`)}>{c.hrms?.pushedAt ? 'In HRMS' : 'Push to HRMS'}</Button>
          <Button size="sm" variant="success" icon={UserCheck} disabled={!c.hrms} title={c.hrms ? undefined : 'Push to HRMS first'} onClick={() => act(x => E.markJoined(x, c.id, true), `${c.name} joined on Day 1`)}>Mark joined</Button>
        </>}
        {c.stage === 'joined' && <span className="text-[11px] text-emerald-700">Joined {fmtDateY(c.offer?.joiningDate)}</span>}
      </div>
      {c.stage === 'placed' && !c.hrms && <p className="mt-1 text-[10px] text-slate-400">Push to HRMS first, then mark joined</p>}
      {c.stage === 'offer_sent' && c.offer && <p className="mt-1 text-[10px] text-slate-500">Sign by {fmtDateY(c.offer.expiresAt)} ({relative(c.offer.expiresAt, s.now)}){c.offer.reminders ? ` · ${c.offer.reminders} reminder${c.offer.reminders === 1 ? '' : 's'} sent` : ''}</p>}
      {withdrawing && <WithdrawModal c={c} name={name} onClose={() => setWithdrawing(false)} />}
    </div>
  )
}

const WITHDRAW_REASONS = ['Role put on hold', 'Background check failed', 'Headcount cut', 'Student asked to drop out', 'Other']

// 4.1 Withdraw offer (Handshake / Superset). Rule 6 backfill runs after.
function WithdrawModal({ c, name, onClose }: { c: Candidate; name: string; onClose: () => void }) {
  const { update } = useStore()
  const [reason, setReason] = useState(WITHDRAW_REASONS[0])
  return (
    <Modal open onClose={onClose} title={`Withdraw the offer to ${name}?`} sub="The student and the college TPO are told. The next student on the waitlist moves up."
      footer={<><Button variant="secondary" onClick={onClose}>Keep offer</Button><Button variant="danger" icon={Undo2} onClick={() => { update(x => E.withdrawOffer(x, c.id, reason), `Offer to ${name} withdrawn. Backfill rule ran`); onClose() }}>Withdraw offer</Button></>}>
      <Field label="Reason"><select aria-label="Withdraw reason" className={inputCls} value={reason} onChange={e => setReason(e.target.value)}>{WITHDRAW_REASONS.map(r => <option key={r}>{r}</option>)}</select></Field>
      <p className="mt-2 text-[12px] text-slate-500">This cannot be undone after 10 seconds. Use Undo on the message if you pressed it by mistake.</p>
    </Modal>
  )
}

function OfferForm({ id, onClose }: { id: string; onClose: () => void }) {
  const { s, update } = useStore()
  const c = s.candidates.find(x => x.id === id)
  const role = c ? E.roleOf(s, c) : undefined
  const start = c ? (c.offer ?? E.offerFor(s, c)) : undefined
  const [ctc, setCtc] = useState(String(start?.ctcLpa ?? ''))
  const [date, setDate] = useState((start?.joiningDate ?? s.settings.offerTemplate.joiningDate).slice(0, 10))
  const [err, setErr] = useState('')
  if (!c || !role) return null
  const save = () => {
    const n = Number(ctc)
    if (!ctc.trim() || !Number.isFinite(n) || n < role.ctcMin || n > role.ctcMax) { setErr(`Package must be between ₹${role.ctcMin} and ₹${role.ctcMax} LPA`); return }
    if (!date) { setErr('Pick a joining date'); return }
    update(x => saveOfferDraft(x, c.id, n, `${date}T09:30:00+05:30`), `Offer for ${c.name} saved at ₹${n} LPA`)
    onClose()
  }
  return (
    <Modal open onClose={onClose} title="Offer form" sub="The package must fit the job's pay band"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button icon={IndianRupee} onClick={save}>Save offer</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Student"><div className="flex h-9 items-center gap-2 rounded-lg bg-slate-50 px-3 text-sm text-slate-700"><Users className="h-4 w-4 text-slate-400" />{c.name}</div></Field>
        <Field label="Job"><div className="flex h-9 items-center gap-2 truncate rounded-lg bg-slate-50 px-3 text-sm text-slate-700"><Briefcase className="h-4 w-4 shrink-0 text-slate-400" /><span className="truncate">{role.title}</span></div></Field>
        <Field label="Package (LPA)" hint={`Pay band ₹${role.ctcMin} to ₹${role.ctcMax} LPA`}><input aria-label="Package (LPA)" type="number" step="0.1" className={cx(inputCls, err.startsWith('Package') && 'border-red-400')} value={ctc} onChange={e => { setCtc(e.target.value); setErr('') }} /></Field>
        <Field label="Joining date"><input aria-label="Joining date" type="date" className={inputCls} value={date} onChange={e => { setDate(e.target.value); setErr('') }} /></Field>
        <Field label="Location"><div className="flex h-9 items-center rounded-lg bg-slate-50 px-3 text-sm text-slate-700">{role.location}</div></Field>
        <Field label="Letter template"><div className="flex h-9 items-center rounded-lg bg-slate-50 px-3 text-sm text-slate-700">Standard campus offer</div></Field>
      </div>
      {err && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-700">{err}</p>}
    </Modal>
  )
}

function DrivePdf({ driveId, rows, name, onClose }: { driveId: string; rows: Candidate[]; name: (c: Candidate) => string; onClose: () => void }) {
  const { s, toast } = useStore()
  const d = E.byId(s.drives, driveId)
  if (!d) return null
  const col = E.collegeOf(s, d.collegeId), r = E.byId(s.roles, d.roleId)!
  const hired = rows.filter(c => HIRED.includes(c.stage))
  const avg = rows.length ? rows.reduce((a, c) => a + c.offer!.ctcLpa, 0) / rows.length : 0
  const print = () => {
    const isJsdom = typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)
    if (typeof window.print === 'function' && !isJsdom) window.print()
    else toast('Printing opens in a real browser', 'info')
  }
  return (
    <Modal open onClose={onClose} title="Drive summary" sub={`${col.short} · ${r.title} · Batch ${d.batch}`} width="max-w-2xl"
      footer={<><Button variant="secondary" onClick={onClose}>Close</Button><Button icon={Printer} onClick={print}>Print</Button></>}>
      <div className="space-y-3 rounded-xl border border-slate-200 p-6 text-[13px] text-slate-700">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3"><p className="text-base font-bold text-slate-900">{s.company.name}</p><p className="text-xs text-slate-500">{fmtDateY(s.now)}</p></div>
        <p><b>{col.name}</b>, {col.city} · {r.title} · Batch {d.batch}</p>
        <p>{rows.length} offer{rows.length === 1 ? '' : 's'} · {hired.length} hired · average package {lpa(+avg.toFixed(1))}</p>
        <table className="w-full text-xs">
          <thead><tr className="text-left text-slate-500"><th className="py-1.5">Candidate</th><th>Branch</th><th>Package</th><th>Status</th><th>Joining</th></tr></thead>
          <tbody>{rows.map(c => <tr key={c.id} className="border-t border-slate-100"><td className="py-1.5 font-semibold">{name(c)}</td><td>{c.branch}</td><td>{lpa(c.offer!.ctcLpa)}</td><td>{E.STAGE_META[c.stage].label}</td><td>{fmtDateY(c.offer!.joiningDate)}</td></tr>)}</tbody>
        </table>
      </div>
      <p className="mt-2 flex items-center gap-1 text-[11px] text-slate-400"><FileText className="h-3.5 w-3.5" />Demo summary with made-up data.</p>
    </Modal>
  )
}
