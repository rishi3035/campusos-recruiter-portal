import { useEffect, useMemo, useState } from 'react'
import { Users, Send, Building2, Bookmark, BookmarkPlus, Lock, ChevronRight, Sparkles, Filter, X, Briefcase } from 'lucide-react'
import { useStore } from '../store'
import * as E from '../logic/engine'
import { activeRole, openRoles, rankForJob, type Match } from '../logic/match'
import type { PoolStudent } from '../logic/types'
import { Avatar, Button, Card, CardHead, DotChip, Drawer, Empty, Field, Modal, Pill, SourceTag, Toggle, cx, inputCls } from '../components/ui'
import { aesTone } from '../components/Candidate'

type Row = PoolStudent & { match: Match }

/** Pool students never show their name, email or phone on this page. */
const poolLabel = (p: PoolStudent) => `Student ${p.roll.slice(-4)}`

const EMPTY_F = { college: '', city: '', branch: '', minCgpa: '', minAes: '', skill: '', batch: '' }

function scoreTone(n: number) { return n >= 85 ? 'green' : n >= 75 ? 'blue' : 'amber' }

export function TalentPool() {
  const { s, update, toast } = useStore()
  const role = activeRole(s)
  const [f, setF] = useState(EMPTY_F)
  const [group, setGroup] = useState(false)
  const [sel, setSel] = useState<string[]>([])
  const [openId, setOpenId] = useState<string | null>(null)
  const [saveOpen, setSaveOpen] = useState(false)
  const [showN, setShowN] = useState(40)

  useEffect(() => { setSel([]); setShowN(40) }, [role?.id])

  const ranked: Row[] = useMemo(() => (role ? rankForJob(s.pool ?? [], role, true) : []), [s.pool, role])
  const colleges = useMemo(() => [...new Set(ranked.map(p => p.collegeId))].map(id => E.collegeOf(s, id)), [ranked, s])
  const cities = [...new Set(colleges.map(c => c.city))].sort()
  const branches = [...new Set(ranked.map(p => p.branch))].sort()
  const skills = [...new Set(ranked.flatMap(p => p.skills))].sort()
  const batches = [...new Set(ranked.map(p => p.batch))].sort()

  const rows = ranked.filter(p =>
    (!f.college || p.collegeId === f.college) &&
    (!f.city || E.collegeOf(s, p.collegeId).city === f.city) &&
    (!f.branch || p.branch === f.branch) &&
    (!f.minCgpa || p.cgpa >= Number(f.minCgpa)) &&
    (!f.minAes || p.aes >= Number(f.minAes)) &&
    (!f.skill || p.skills.includes(f.skill)) &&
    (!f.batch || p.batch === Number(f.batch)))
  const filtered = Object.values(f).some(Boolean)

  const header = (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">AIVI Talent Pool</h1>
          <SourceTag src="LinkedIn / Superset / Naukri Campus" />
          {role && <DotChip>{ranked.length} matches</DotChip>}
        </div>
        <p className="mt-1 max-w-3xl text-sm text-slate-500">Verified students from every AIVI partner college who fit {role ? role.title : 'your job'} and have not applied yet</p>
      </div>
    </div>
  )

  if (!role) {
    const roles = openRoles(s)
    return (
      <>
        {header}
        <Card className="mx-auto max-w-xl text-center">
          <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-blue-50 text-blue-600"><Briefcase className="h-5 w-5" /></span>
          <h2 className="text-base font-semibold text-slate-900">Pick a job to see matches</h2>
          <p className="mt-1 text-[13px] text-slate-500">The Talent Pool ranks students for one job at a time. Choose the job you are hiring for.</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {roles.map(r => <Button key={r.id} variant="secondary" onClick={() => update(x => E.setActiveRole(x, r.id))}>{r.title}</Button>)}
          </div>
          {!roles.length && <p className="mt-3 text-xs text-slate-500">You have no open jobs. Open one in Roles & College Discovery.</p>}
        </Card>
      </>
    )
  }

  const visible = rows.slice(0, showN)
  const selRows = ranked.filter(p => sel.includes(p.id))
  const selColleges = [...new Set(selRows.map(p => p.collegeId))]
  const toggle = (id: string) => setSel(x => x.includes(id) ? x.filter(y => y !== id) : [...x, id])
  const toggleMany = (ids: string[], on: boolean) => setSel(x => on ? [...new Set([...x, ...ids])] : x.filter(y => !ids.includes(y)))
  const lists = (s.shortlists ?? []).filter(l => l.roleId === role.id)

  const invite = (ids: string[]) => {
    const n = new Set(ranked.filter(p => ids.includes(p.id)).map(p => p.collegeId)).size
    update(x => E.inviteFromPool(x, ids, role.id), `Invited ${n} college${n === 1 ? '' : 's'} for ${role.title}. Each TPO got a drive request (Waiting for TPO)`)
    setSel([])
  }
  const askApply = (ids: string[]) => {
    update(x => E.inviteFromPool(x, ids, role.id), `${ids.length} student${ids.length === 1 ? '' : 's'} asked to apply. The request goes through their TPO`)
    setSel([])
  }

  const rowEl = (p: Row) => {
    const col = E.collegeOf(s, p.collegeId)
    const invited = p.invitedForRoleIds.includes(role.id)
    return (
      <div key={p.id} data-testid="pool-row" data-score={p.match.score} data-college={p.collegeId} className={cx('grid grid-cols-[auto_minmax(0,1.4fr)_minmax(0,1fr)] items-center gap-3 border-b border-slate-100 px-5 py-3 last:border-0 md:grid-cols-[auto_minmax(0,1.3fr)_60px_50px_50px_minmax(0,1.2fr)_minmax(0,1.4fr)]', sel.includes(p.id) && 'bg-blue-50/40')}>
        <input type="checkbox" aria-label={`Tick ${poolLabel(p)}`} className="accent-blue-600" checked={sel.includes(p.id)} onChange={() => toggle(p.id)} />
        <button data-open onClick={() => setOpenId(p.id)} className="flex min-w-0 items-center gap-2.5 text-left">
          <Avatar name={p.roll} size="sm" masked />
          <span className="min-w-0">
            <b className="flex items-center gap-1.5 text-[13px] text-slate-800">{poolLabel(p)}{invited && <Pill tone="green">Invited</Pill>}</b>
            <span className="block truncate text-[11px] text-slate-500">{col.short} · {p.branch} · Batch {p.batch}</span>
          </span>
        </button>
        <span className="hidden text-[13px] text-slate-700 md:block">{p.cgpa.toFixed(2)}</span>
        <span className={cx('hidden text-[13px] font-semibold md:block', aesTone(p.aes))}>{p.aes}</span>
        <span className="hidden text-[13px] text-slate-700 md:block">{p.test ? `${p.test.score}%` : <span className="text-slate-400">None</span>}</span>
        <span className="hidden flex-wrap gap-1 md:flex">{p.skills.map(k => <span key={k} className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">{k}</span>)}</span>
        <span className="min-w-0 text-right md:text-left">
          <Pill tone={scoreTone(p.match.score)}>{p.match.score} match</Pill>
          <span className="mt-0.5 block truncate text-[11px] text-slate-500" title={p.match.reason}>{p.match.reason}</span>
        </span>
      </div>
    )
  }

  const tableHead = (
    <div className="hidden grid-cols-[auto_minmax(0,1.3fr)_60px_50px_50px_minmax(0,1.2fr)_minmax(0,1.4fr)] gap-3 border-b border-slate-100 bg-slate-50/60 px-5 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500 md:grid">
      <input type="checkbox" aria-label="Tick all shown" className="accent-blue-600" checked={!!visible.length && visible.every(p => sel.includes(p.id))} onChange={e => toggleMany(visible.map(p => p.id), e.target.checked)} />
      <span>Student</span><span>CGPA</span><span>AES</span><span>Test</span><span>Skills</span><span>Match</span>
    </div>
  )

  const byCollege = colleges.map(c => ({ c, list: rows.filter(p => p.collegeId === c.id) })).filter(g => g.list.length).sort((a, b) => b.list.length - a.list.length)

  return (
    <>
      {header}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0 space-y-4">
          <Card>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-2 text-[13px] font-semibold text-slate-800"><Filter className="h-4 w-4 text-slate-400" />Filters <span className="font-normal text-slate-500">{rows.length} of {ranked.length} matches</span></p>
              <div className="flex items-center gap-3">
                {filtered && <Button size="sm" variant="ghost" icon={X} onClick={() => setF(EMPTY_F)}>Clear filters</Button>}
                <label className="flex items-center gap-2 text-xs font-medium text-slate-600"><Toggle on={group} onChange={setGroup} label="Group by college" />Group by college</label>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
              <Field label="College"><select aria-label="College" className={inputCls} value={f.college} onChange={e => setF({ ...f, college: e.target.value })}><option value="">Any</option>{colleges.map(c => <option key={c.id} value={c.id}>{c.short}</option>)}</select></Field>
              <Field label="City"><select aria-label="City" className={inputCls} value={f.city} onChange={e => setF({ ...f, city: e.target.value })}><option value="">Any</option>{cities.map(c => <option key={c}>{c}</option>)}</select></Field>
              <Field label="Branch"><select aria-label="Branch" className={inputCls} value={f.branch} onChange={e => setF({ ...f, branch: e.target.value })}><option value="">Any</option>{branches.map(c => <option key={c}>{c}</option>)}</select></Field>
              <Field label="Min CGPA"><input aria-label="Min CGPA" type="number" step="0.1" min="0" max="10" placeholder="Any" className={inputCls} value={f.minCgpa} onChange={e => setF({ ...f, minCgpa: e.target.value })} /></Field>
              <Field label="Min AES"><input aria-label="Min AES" type="number" min="0" max="100" placeholder="Any" className={inputCls} value={f.minAes} onChange={e => setF({ ...f, minAes: e.target.value })} /></Field>
              <Field label="Skill"><select aria-label="Skill" className={inputCls} value={f.skill} onChange={e => setF({ ...f, skill: e.target.value })}><option value="">Any</option>{skills.map(c => <option key={c}>{c}</option>)}</select></Field>
              <Field label="Batch"><select aria-label="Batch" className={inputCls} value={f.batch} onChange={e => setF({ ...f, batch: e.target.value })}><option value="">Any</option>{batches.map(c => <option key={c} value={c}>{c}</option>)}</select></Field>
            </div>
          </Card>

          {!rows.length ? (
            <Card>
              <Empty icon={Users} title={ranked.length ? 'No student matches these filters' : `No pool students fit ${role.title} yet`} sub={ranked.length ? 'Loosen a filter to see more students.' : 'Try another job in the picker at the top.'} />
              {filtered && <div className="mt-3 text-center"><Button variant="secondary" onClick={() => setF(EMPTY_F)}>Clear filters</Button></div>}
            </Card>
          ) : group ? (
            byCollege.map(({ c, list }) => {
              const allOn = list.every(p => sel.includes(p.id))
              return (
                <Card key={c.id} pad={false}>
                  <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-5 py-3">
                    <input type="checkbox" aria-label={`Tick all at ${c.short}`} className="accent-blue-600" checked={allOn} onChange={e => toggleMany(list.map(p => p.id), e.target.checked)} />
                    <Avatar name={c.short} size="sm" />
                    <span className="min-w-0 flex-1"><b className="block text-[14px] text-slate-900">{c.name}</b><span className="text-[11px] text-slate-500">{c.city}</span></span>
                    <DotChip tone="green">{list.length} match{list.length === 1 ? '' : 'es'}</DotChip>
                  </div>
                  {list.map(rowEl)}
                </Card>
              )
            })
          ) : (
            <Card pad={false}>
              {tableHead}
              {visible.map(rowEl)}
              {rows.length > showN && <div className="border-t border-slate-100 px-5 py-3 text-center"><Button size="sm" variant="secondary" onClick={() => setShowN(n => n + 40)}>Show more ({rows.length - showN} left)</Button></div>}
            </Card>
          )}
        </div>

        <aside className="space-y-4">
          <Card>
            <CardHead title="Saved shortlists" sub={`Kept under ${role.title}`} icon={Bookmark} tone="violet" />
            {lists.length ? (
              <ul className="space-y-1">
                {lists.map(l => (
                  <li key={l.id}>
                    <button onClick={() => { setSel(l.ids.filter(id => ranked.some(p => p.id === id))); toast(`Ticked the ${l.ids.length} students in "${l.name}"`, 'info') }} className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-slate-50">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-violet-50 text-violet-600"><Bookmark className="h-3.5 w-3.5" /></span>
                      <span className="min-w-0 flex-1"><b className="block truncate text-[13px] text-slate-800">{l.name}</b><span className="text-[11px] text-slate-500">{l.ids.length} student{l.ids.length === 1 ? '' : 's'}</span></span>
                      <ChevronRight className="h-4 w-4 text-slate-300" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p className="text-xs text-slate-500">No saved lists yet. Tick students and press Save as shortlist.</p>}
          </Card>
          <Card>
            <CardHead title="Matches by college" sub="Click a college to see only its students" icon={Building2} />
            <ul className="space-y-1">
              {colleges.map(c => { const n = ranked.filter(p => p.collegeId === c.id).length; return (
                <li key={c.id}>
                  <button onClick={() => setF({ ...EMPTY_F, college: f.college === c.id ? '' : c.id })} className={cx('flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-slate-50', f.college === c.id && 'bg-blue-50')}>
                    <Avatar name={c.short} size="sm" />
                    <span className="min-w-0 flex-1"><b className="block truncate text-[13px] text-slate-800">{c.short}</b><span className="text-[11px] text-slate-500">{c.city}</span></span>
                    <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">{n}</span>
                  </button>
                </li>
              ) })}
            </ul>
          </Card>
          <Card className="bg-slate-50/60">
            <p className="flex items-start gap-2 text-xs text-slate-600"><Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />Names and contact details stay hidden (DPDP). You see them once a student applies and you shortlist them.</p>
          </Card>
        </aside>
      </div>

      {sel.length > 0 && (
        <div className="sticky bottom-4 z-20 mt-5 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3 shadow-lg">
          <span className="text-[13px] text-slate-700"><b>{sel.length}</b> ticked from {selColleges.length} college{selColleges.length === 1 ? '' : 's'}</span>
          <div className="ml-auto flex flex-wrap gap-2">
            <Button variant="ghost" size="sm" onClick={() => setSel([])}>Clear</Button>
            <Button variant="secondary" icon={BookmarkPlus} onClick={() => setSaveOpen(true)}>Save as shortlist</Button>
            <Button variant="secondary" icon={Send} onClick={() => askApply(sel)}>Ask students to apply</Button>
            <Button icon={Building2} onClick={() => invite(sel)}>Invite these colleges</Button>
          </div>
        </div>
      )}

      <PoolDrawer row={ranked.find(p => p.id === openId)} roleId={role.id} roleTitle={role.title} onClose={() => setOpenId(null)} onAsk={id => { askApply([id]); setOpenId(null) }} />
      {saveOpen && <SaveModal n={sel.length} onClose={() => setSaveOpen(false)} onSave={name => { update(x => E.saveShortlist(x, role.id, name, sel), `Saved "${name}" with ${sel.length} student${sel.length === 1 ? '' : 's'}`); setSaveOpen(false); setSel([]) }} />}
    </>
  )
}

function PoolDrawer({ row, roleId, roleTitle, onClose, onAsk }: { row?: Row; roleId: string; roleTitle: string; onClose: () => void; onAsk: (id: string) => void }) {
  const { s } = useStore()
  if (!row) return null
  const col = E.collegeOf(s, row.collegeId)
  const invited = row.invitedForRoleIds.includes(roleId)
  const facts: [string, string][] = [['CGPA', row.cgpa.toFixed(2)], ['Active backlogs', String(row.backlogs)], ['AES', String(row.aes)], ['Test score', row.test ? `${row.test.score}%` : 'Not taken yet'], ['Branch', row.branch], ['Batch', String(row.batch)]]
  return (
    <Drawer open onClose={onClose} width="max-w-lg" title={poolLabel(row)} sub={`${col.name} · ${col.city}`}
      footer={<div className="flex items-center justify-between gap-2"><span className="text-[11px] text-slate-500">{invited ? `Already invited for ${roleTitle}` : 'Goes to the student through their TPO'}</span><Button icon={Send} disabled={invited} title={invited ? 'This student is already invited for this job' : undefined} onClick={() => onAsk(row.id)}>Ask to apply</Button></div>}>
      <div className="space-y-5">
        <div className="flex items-center gap-3 rounded-xl bg-blue-50/60 p-4">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-white text-blue-600"><Sparkles className="h-5 w-5" /></span>
          <div><p className="text-[13px] font-semibold text-slate-900">{row.match.score} match for {roleTitle}</p><p className="text-xs text-slate-600">{row.match.reason}</p></div>
        </div>
        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Verified by the college registrar</p>
          <div className="grid grid-cols-2 gap-2">{facts.map(([k, v]) => <div key={k} className="rounded-lg border border-slate-200 px-3 py-2"><p className="text-[11px] text-slate-500">{k}</p><p className="text-[13px] font-semibold text-slate-900">{v}</p></div>)}</div>
        </div>
        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Skills</p>
          <div className="flex flex-wrap gap-1.5">{row.skills.map(k => <span key={k} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">{k}</span>)}</div>
        </div>
        <p className="flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2.5 text-xs text-slate-600"><Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />Read only. Name and contact details stay hidden until the student applies and you shortlist them.</p>
      </div>
    </Drawer>
  )
}

function SaveModal({ n, onClose, onSave }: { n: number; onClose: () => void; onSave: (name: string) => void }) {
  const [name, setName] = useState('')
  const ok = name.trim().length > 0
  return (
    <Modal open onClose={onClose} title="Save as shortlist" sub={`${n} student${n === 1 ? '' : 's'} will be kept under this job`}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button icon={BookmarkPlus} disabled={!ok} title={ok ? undefined : 'Type a name first'} onClick={() => onSave(name.trim())}>Save list</Button></>}>
      <Field label="List name" hint="For example: Java, AES 85+"><input aria-label="Shortlist name" autoFocus className={inputCls} value={name} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && ok) onSave(name.trim()) }} /></Field>
    </Modal>
  )
}
