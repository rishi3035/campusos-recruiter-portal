// 5.2 Post New Role: a 3-step pop-up (role and package → who can apply → which colleges).
import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Save, CheckSquare, Copy, Send, Square, ShieldCheck } from 'lucide-react'
import { useStore } from '../store'
import * as E from '../logic/engine'
import type { Requisition, Role, RoleDraftSaved, State } from '../logic/types'
import { Button, Field, Modal, Pill, SourceTag, cx, inputCls } from './ui'

export const BRANCH_LIST = ['CSE', 'IT', 'ECE', 'AI-ML', 'ME']
const ROUNDS = ['AIVI benchmark', 'Async STAR', 'Technical panel', 'Hiring manager']

export interface RoleDraft {
  title: string; team: string; location: string; headcount: number; ctcMin: number; ctcMax: number
  minCgpa: number; maxBacklogs: number; branches: string[]; batch: number; minAes: number; testCutoff: number
}

export function defaultDraft(req?: Requisition): RoleDraft {
  const perHead = req ? req.budgetLpa / req.headcount : 0
  return {
    title: req?.title ?? '', team: req?.team ?? '', location: 'Noida / Pune', headcount: req?.headcount ?? 5,
    ctcMin: req ? +(perHead * 0.9).toFixed(1) : 8, ctcMax: req ? +(perHead * 1.1).toFixed(1) : 12,
    minCgpa: 7, maxBacklogs: 0, branches: ['CSE', 'IT', 'ECE'], batch: 2026, minAes: 70, testCutoff: 70,
  }
}

/** Turn the form into a Role shaped object (used for live college counts and for saving). */
export function draftToRole(d: RoleDraft, id = 'draft', reqId = 'Manual'): Role {
  return {
    id, reqId, title: d.title.trim(), team: d.team.trim() || 'Campus hiring', location: d.location.trim() || 'To be decided',
    headcount: d.headcount, ctcMin: d.ctcMin, ctcMax: d.ctcMax,
    bar: { minCgpa: d.minCgpa, maxBacklogs: d.maxBacklogs, minAes: d.minAes, branches: [...d.branches], batch: d.batch },
    testCutoff: d.testCutoff, rounds: [...ROUNDS], hiringManagerId: 'm-karan', status: 'open', createdFrom: 'Manual',
    careersBlurb: '',
  }
}

/** Adds the role to state, invites the colleges and switches the job picker to it. Pure (returns a new state). */
export function publishRole(s: State, d: RoleDraft, collegeIds: string[], req?: Requisition): State {
  const x = E.clone(s)
  x.seq += 1
  const id = `role-${x.seq}`
  const hm = x.members.find(m => m.role === 'hiring_manager' && m.status === 'active')?.id ?? x.me
  const role: Role = {
    ...draftToRole(d, id, req?.id ?? `Manual ${x.seq}`),
    hiringManagerId: hm,
    createdFrom: req ? 'HRMS requisition' : 'Manual',
    careersBlurb: `Join ${x.company.name} as ${d.title.trim()}${d.team.trim() ? ` in the ${d.team.trim()} team` : ''}.`,
  }
  x.roles.push(role)
  if (req) { const r = x.requisitions.find(q => q.id === req.id); if (r) { r.status = 'role_created'; r.roleId = id } }
  E.log(x, 'New role', `Role "${role.title}" posted (${role.headcount} to hire)`)
  const invited = collegeIds.length ? E.inviteColleges(x, id, collegeIds) : x
  return E.setActiveRole(invited, id)
}

function checkStep(step: number, d: RoleDraft): string {
  if (step === 1) {
    if (!d.title.trim()) return 'Type a job title to go on.'
    if (!(d.headcount >= 1)) return 'Hire at least 1 person.'
    if (!(d.ctcMin > 0)) return 'Lowest package must be more than 0.'
    if (!(d.ctcMax >= d.ctcMin)) return 'Highest package cannot be below the lowest.'
  }
  if (step === 2) {
    if (!(d.minCgpa >= 0 && d.minCgpa <= 10)) return 'Minimum CGPA must be between 0 and 10.'
    if (!(d.maxBacklogs >= 0)) return 'Backlogs allowed cannot be below 0.'
    if (!d.branches.length) return 'Pick at least one branch.'
    if (!(d.minAes >= 0 && d.minAes <= 100)) return 'Minimum AES must be between 0 and 100.'
    if (!(d.testCutoff >= 0 && d.testCutoff <= 100)) return 'Test pass mark must be between 0 and 100.'
  }
  return ''
}

const STEPS = ['Role and package', 'Who can apply', 'Which colleges']

export function PostRole({ open, onClose, req, draft }: { open: boolean; onClose: () => void; req?: Requisition; draft?: RoleDraftSaved }) {
  if (!open) return null
  return <PostRoleInner onClose={onClose} req={req} draft={draft} />
}

function PostRoleInner({ onClose, req, draft }: { onClose: () => void; req?: Requisition; draft?: RoleDraftSaved }) {
  const { s, update, toast } = useStore()
  const [step, setStep] = useState(() => Math.min(3, Math.max(1, Number(draft?.data.step) || 1)))
  const [d, setD] = useState<RoleDraft>(() => draft ? { ...defaultDraft(req), ...(draft.data.form as Partial<RoleDraft>) } : defaultDraft(req))
  const [err, setErr] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const set = <K extends keyof RoleDraft>(k: K, v: RoleDraft[K]) => { setD(x => ({ ...x, [k]: v })); setErr('') }
  const num = (k: keyof RoleDraft) => (e: React.ChangeEvent<HTMLInputElement>) => set(k, (e.target.value === '' ? NaN : +e.target.value) as never)
  const val = (n: number) => (Number.isNaN(n) ? '' : String(n))

  const role = useMemo(() => draftToRole(d), [d])
  const colleges = useMemo(() => s.colleges.filter(c => c.partner).map(c => {
    const r = E.readiness(c, role)
    return { c, fit: r.match, ready: r.ready }
  }).sort((a, b) => b.fit - a.fit), [s.colleges, role])

  const next = () => {
    const e = checkStep(step, d)
    if (e) { setErr(e); return }
    setErr(''); setStep(step + 1)
  }
  const copyPast = (id: string) => {
    const r = s.roles.find(x => x.id === id)
    if (!r) return
    setD({ title: r.title, team: r.team, location: r.location, headcount: r.headcount, ctcMin: r.ctcMin, ctcMax: r.ctcMax, minCgpa: r.bar.minCgpa, maxBacklogs: r.bar.maxBacklogs, branches: [...r.bar.branches], batch: r.bar.batch, minAes: r.bar.minAes, testCutoff: r.testCutoff })
    setErr('')
    toast(`Form filled from "${r.title}". Change anything you like.`, 'info')
  }
  const finish = () => {
    for (const st of [1, 2]) { const e = checkStep(st, d); if (e) { setStep(st); setErr(e); return } }
    const n = picked.length
    update(x => publishRole(draft ? E.deleteRoleDraft(x, draft.id) : x, d, picked, req), n ? `"${d.title.trim()}" is live. Invite sent to ${n} TPO${n > 1 ? 's' : ''}.` : `"${d.title.trim()}" is live. Invite colleges any time.`)
    onClose()
  }
  // 5.2 Save draft (Naukri Campus / Superset): keep a half-filled role and finish it later.
  const saveDraft = () => {
    const title = d.title.trim() || 'Untitled role'
    update(x => E.saveRoleDraft(draft ? E.deleteRoleDraft(x, draft.id) : x, title, { form: d, step }), `Draft "${title}" saved. Find it under Drafts on this page`)
    onClose()
  }
  const toggle = (id: string) => setPicked(x => x.includes(id) ? x.filter(y => y !== id) : [...x, id])
  const withFit = colleges.filter(x => x.fit > 0).map(x => x.c.id)

  const footer = (
    <>
      {step > 1 && <Button variant="secondary" icon={ArrowLeft} onClick={() => { setErr(''); setStep(step - 1) }}>Back</Button>}
      {step === 1 && <Button variant="secondary" onClick={onClose}>Cancel</Button>}
      <Button variant="ghost" icon={Save} onClick={saveDraft}>Save draft</Button>
      {step < 3 ? <Button onClick={next}>Next<ArrowRight className="h-4 w-4" /></Button>
        : <Button icon={Send} onClick={finish}>Publish and invite ({picked.length})</Button>}
    </>
  )

  return (
    <Modal open onClose={onClose} width="max-w-2xl" title={req ? `Post role from requisition` : 'Post New Role'} sub={`Step ${step} of 3 · ${STEPS[step - 1]}`} footer={footer}>
      <ol className="mb-4 flex items-center gap-2" aria-label="Steps">
        {STEPS.map((t, i) => (
          <li key={t} className="flex flex-1 items-center gap-2">
            <span className={cx('grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold', i + 1 < step ? 'bg-emerald-500 text-white' : i + 1 === step ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500')}>{i + 1 < step ? <Check className="h-3.5 w-3.5" /> : i + 1}</span>
            <span className={cx('truncate text-xs font-semibold', i + 1 === step ? 'text-slate-900' : 'text-slate-500')}>{t}</span>
          </li>
        ))}
      </ol>

      {step === 1 && (
        <div className="space-y-4">
          {!req && (
            <div className="flex flex-wrap items-end gap-2 rounded-xl bg-slate-50 p-3">
              <div className="min-w-[14rem] flex-1">
                <Field label="Start from a past role (optional)">
                  <select aria-label="Use a past role" className={inputCls} value="" onChange={e => copyPast(e.target.value)}>
                    <option value="">Pick a role to copy…</option>
                    {s.roles.map(r => <option key={r.id} value={r.id}>{r.title}{r.status === 'closed' ? ' (closed)' : ''}</option>)}
                  </select>
                </Field>
              </div>
              <span className="flex items-center gap-1 pb-2 text-[11px] text-slate-500"><Copy className="h-3.5 w-3.5" />Fills every box for you</span>
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><Field label="Job title"><input aria-label="Job title" className={inputCls} placeholder="e.g. Graduate Engineer Trainee" value={d.title} onChange={e => set('title', e.target.value)} /></Field></div>
            <Field label="Team"><input aria-label="Team" className={inputCls} placeholder="e.g. Platform Engineering" value={d.team} onChange={e => set('team', e.target.value)} /></Field>
            <Field label="Work location"><input aria-label="Work location" className={inputCls} value={d.location} onChange={e => set('location', e.target.value)} /></Field>
            <Field label="How many people to hire"><input aria-label="Headcount" type="number" min={1} className={inputCls} value={val(d.headcount)} onChange={num('headcount')} /></Field>
            <div />
            <Field label="Lowest package (₹ LPA)"><input aria-label="Lowest package" type="number" step="0.5" className={inputCls} value={val(d.ctcMin)} onChange={num('ctcMin')} /></Field>
            <Field label="Highest package (₹ LPA)"><input aria-label="Highest package" type="number" step="0.5" className={inputCls} value={val(d.ctcMax)} onChange={num('ctcMax')} /></Field>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <p className="rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-700">We filled in a common bar. Students who do not meet it are skipped for you, so you only see people who can join.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Minimum CGPA" hint={`Only students with CGPA ${val(d.minCgpa)} or more can apply.`}><input aria-label="Minimum CGPA" type="number" step="0.1" className={inputCls} value={val(d.minCgpa)} onChange={num('minCgpa')} /></Field>
            <Field label="Backlogs allowed" hint={d.maxBacklogs === 0 ? 'No pending backlogs.' : `Up to ${val(d.maxBacklogs)} pending backlogs.`}><input aria-label="Backlogs allowed" type="number" min={0} className={inputCls} value={val(d.maxBacklogs)} onChange={num('maxBacklogs')} /></Field>
            <Field label="Passing out in (batch)" hint={`Final-year students graduating in ${val(d.batch)}.`}><input aria-label="Batch" type="number" className={inputCls} value={val(d.batch)} onChange={num('batch')} /></Field>
            <Field label="Minimum AES" hint={`AIVI Employability Score of ${val(d.minAes)} or more, out of 100.`}><input aria-label="Minimum AES" type="number" className={inputCls} value={val(d.minAes)} onChange={num('minAes')} /></Field>
            <Field label="Test pass mark (%)" hint={`Students who score ${val(d.testCutoff)}% or more in the test are shortlisted.`}><input aria-label="Test pass mark" type="number" className={inputCls} value={val(d.testCutoff)} onChange={num('testCutoff')} /></Field>
          </div>
          <Field label="Branches that can apply">
            <div className="flex flex-wrap gap-1.5">
              {BRANCH_LIST.map(b => <button key={b} type="button" aria-pressed={d.branches.includes(b)} onClick={() => set('branches', d.branches.includes(b) ? d.branches.filter(x => x !== b) : [...d.branches, b])} className={cx('rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset', d.branches.includes(b) ? 'bg-blue-600 text-white ring-blue-600' : 'text-slate-600 ring-slate-200 hover:bg-slate-50')}>{b}</button>)}
            </div>
          </Field>
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-[13px] text-slate-700">In plain words: <b>{d.branches.join(', ') || 'no branch yet'}</b> students of batch {val(d.batch)} with CGPA {val(d.minCgpa)}+, {d.maxBacklogs === 0 ? 'no backlogs' : `at most ${val(d.maxBacklogs)} backlogs`} and AES {val(d.minAes)}+ can apply. A test score of {val(d.testCutoff)}% gets them shortlisted.</p>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs text-slate-500">Partner colleges, most students who fit first <SourceTag src="Superset" /></p>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" onClick={() => setPicked(withFit)} disabled={!withFit.length} title={withFit.length ? undefined : 'No college has students who fit this bar yet'}>Invite all</Button>
              {picked.length > 0 && <Button size="sm" variant="ghost" onClick={() => setPicked([])}>Clear</Button>}
            </div>
          </div>
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {colleges.map(({ c, fit, ready }) => {
              const on = picked.includes(c.id)
              return (
                <button key={c.id} type="button" aria-pressed={on} aria-label={`Pick ${c.short}`} onClick={() => toggle(c.id)} className={cx('flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-slate-50', on && 'bg-blue-50/60')}>
                  {on ? <CheckSquare className="h-4 w-4 shrink-0 text-blue-600" /> : <Square className="h-4 w-4 shrink-0 text-slate-300" />}
                  <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-semibold text-slate-800">{c.name}</span><span className="block text-[11px] text-slate-500">{c.city} · TPO {c.tpo.name}</span></span>
                  <span className="text-right"><span className="block text-sm font-bold text-slate-900">{fit}</span><span className="block text-[10px] text-slate-500">verified students fit</span></span>
                  <Pill tone={ready ? 'green' : 'slate'}>{ready} ready (AES 80+)</Pill>
                </button>
              )
            })}
          </div>
          <p className="flex items-center gap-1.5 text-[11px] text-slate-500"><ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />Counts only. Student names stay hidden until you shortlist. Each ticked TPO gets the invite in CampusOS.</p>
        </div>
      )}

      {err && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{err}</p>}
    </Modal>
  )
}
