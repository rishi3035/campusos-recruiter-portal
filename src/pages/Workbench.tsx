import { useMemo, useState } from 'react'
import { Users, Search, EyeOff, Eye, Columns3, Rows3, GitCompare, Zap, XCircle, FileSignature, Bookmark, Star as StarIcon, Filter } from 'lucide-react'
import { useStore, go } from '../store'
import * as E from '../logic/engine'
import type { Candidate, Stage } from '../logic/types'
import { Avatar, Button, Card, Field, Modal, PageHead, Pill, Toggle, cx, inputCls } from '../components/ui'
import { Dossier, StagePill, aesTone, displayName } from '../components/Candidate'

const BOARD: Stage[] = ['applied', 'eligible', 'assessed', 'shortlisted', 'slot_booked', 'interviewing', 'offer_ready', 'offer_sent', 'accepted', 'placed']

export function Workbench({ driveId }: { driveId?: string }) {
  const { s, update } = useStore()
  const [open, setOpen] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [stage, setStage] = useState<string>('all')
  const [minAes, setMinAes] = useState(0)
  const [noBacklog, setNoBacklog] = useState(false)
  const [sel, setSel] = useState<string[]>([])
  const [view, setView] = useState<'table' | 'board'>('table')
  const [compare, setCompare] = useState(false)
  const [saving, setSaving] = useState(false)
  const blind = s.settings.blindMode
  const drives = s.drives.filter(d => d.status === 'live' || s.candidates.some(c => c.driveId === d.id && c.batch === 2026))
  const drive = s.drives.find(d => d.id === driveId)

  const list = useMemo(() => s.candidates.filter(c =>
    c.batch === 2026 && (!driveId || c.driveId === driveId) && (stage === 'all' || c.stage === stage) && c.aes >= minAes && (!noBacklog || c.backlogs === 0) &&
    (!q || c.name.toLowerCase().includes(q.toLowerCase()) || c.roll.includes(q) || c.skills.join(' ').toLowerCase().includes(q.toLowerCase()))
  ).sort((a, b) => E.STAGE_ORDER.indexOf(b.stage) - E.STAGE_ORDER.indexOf(a.stage) || b.aes - a.aes), [s, driveId, stage, minAes, noBacklog, q])

  const counts = useMemo(() => { const m: Record<string, number> = {}; for (const c of s.candidates.filter(c => c.batch === 2026 && (!driveId || c.driveId === driveId))) m[c.stage] = (m[c.stage] ?? 0) + 1; return m }, [s, driveId])
  const selC = s.candidates.filter(c => sel.includes(c.id))
  const toggle = (id: string) => setSel(x => x.includes(id) ? x.filter(y => y !== id) : [...x, id])
  const by = E.memberName(s, s.me)

  const applyView = (f: Record<string, string | boolean>) => { setStage(String(f.stage ?? 'all')); setMinAes(Number(f.aes ?? 0)); setNoBacklog(!!f.backlogs) }

  return (
    <>
      <PageHead eyebrow="Steps 8–15 · Select" title={drive ? `Workbench · ${E.collegeOf(s, drive.collegeId).short}` : 'Candidate workbench'} sub="Every student in the season. Stage order is enforced: an action only shows when the student is at the right stage." right={<>
        <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700">{blind ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}Blind mode<Toggle on={blind} onChange={v => update(x => ({ ...x, settings: { ...x.settings, blindMode: v } }), v ? 'Names hidden until shortlist' : 'Names shown')} label="Blind mode" /></label>
        <Button variant="secondary" icon={Zap} onClick={() => update(E.runAutomations, 'Rules ran')}>Run rules</Button>
      </>} />

      <div className="mb-4 flex flex-wrap gap-2">
        <button onClick={() => go('workbench')} className={cx('rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset', !driveId ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50')}>All drives</button>
        {drives.map(d => <button key={d.id} onClick={() => go(`workbench-${d.id}`)} className={cx('rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset', driveId === d.id ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50')}>{E.collegeOf(s, d.collegeId).short} · {s.roles.find(r => r.id === d.roleId)!.title.split(' (')[0].replace('Software Development Engineer', 'SDE-1')}</button>)}
      </div>

      <Card className="mb-4 !p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[200px] flex-1"><Field label="Search"><div className="relative"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" /><input className={cx(inputCls, 'pl-8')} placeholder="Name, roll number or skill" value={q} onChange={e => setQ(e.target.value)} /></div></Field></div>
          <div className="w-44"><Field label="Stage"><select className={inputCls} value={stage} onChange={e => setStage(e.target.value)}><option value="all">All stages</option>{Object.entries(E.STAGE_META).map(([k, m]) => <option key={k} value={k}>{m.label} ({counts[k] ?? 0})</option>)}</select></Field></div>
          <div className="w-40"><Field label={`AES ≥ ${minAes}`}><input type="range" min={0} max={95} step={5} value={minAes} onChange={e => setMinAes(+e.target.value)} className="w-full accent-blue-600" /></Field></div>
          <label className="flex h-9 items-center gap-2 text-xs font-medium text-slate-600"><input type="checkbox" checked={noBacklog} onChange={e => setNoBacklog(e.target.checked)} className="accent-blue-600" />No backlogs</label>
          <div className="flex rounded-lg border border-slate-200 p-0.5"><button aria-label="Table view" onClick={() => setView('table')} className={cx('rounded-md p-1.5', view === 'table' ? 'bg-slate-100 text-slate-900' : 'text-slate-400')}><Rows3 className="h-4 w-4" /></button><button aria-label="Board view" onClick={() => setView('board')} className={cx('rounded-md p-1.5', view === 'board' ? 'bg-slate-100 text-slate-900' : 'text-slate-400')}><Columns3 className="h-4 w-4" /></button></div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2"><Bookmark className="h-3.5 w-3.5 text-slate-400" /><span className="text-[11px] font-semibold text-slate-400">SAVED VIEWS</span>
          {s.savedViews.map(v => <button key={v.id} onClick={() => applyView(v.filters)} className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-blue-50 hover:text-blue-700">{v.name}</button>)}
          <button onClick={() => setSaving(true)} className="rounded-full px-2.5 py-1 text-[11px] font-semibold text-blue-600 hover:bg-blue-50">+ Save current filters</button>
        </div>
      </Card>

      {sel.length > 0 && (
        <div className="sticky top-0 z-10 mb-3 flex flex-wrap items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm text-white shadow-lg">
          <b>{sel.length} selected</b>
          <Button size="sm" variant="secondary" icon={GitCompare} disabled={sel.length < 2 || sel.length > 3} onClick={() => setCompare(true)}>Compare</Button>
          <Button size="sm" variant="secondary" disabled={!selC.some(c => c.stage === 'assessed')} onClick={() => { update(x => selC.filter(c => c.stage === 'assessed').reduce((y, c) => E.shortlist(y, c.id, by), x), 'Shortlisted. Booking links sent'); setSel([]) }}>Shortlist</Button>
          <Button size="sm" variant="secondary" icon={FileSignature} disabled={!selC.some(c => c.stage === 'offer_ready')} onClick={() => { update(x => E.sendOffers(x, selC.map(c => c.id), x.me, 'Portal'), 'Offers sent for eSign'); setSel([]) }}>Send offers</Button>
          <Button size="sm" variant="danger" icon={XCircle} onClick={() => { update(x => selC.reduce((y, c) => E.reject(y, c.id, by), x), 'Rejected. Branded notes go out after the delay'); setSel([]) }}>Reject</Button>
          <button onClick={() => setSel([])} className="ml-auto text-xs text-slate-300 hover:text-white">Clear</button>
        </div>
      )}

      {view === 'table' ? (
        <Card pad={false} className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead><tr className="border-b border-slate-200 bg-slate-50 text-left text-[11px] uppercase tracking-wide text-slate-400"><th className="w-10 py-2.5 pl-4"><input type="checkbox" aria-label="Select all" className="accent-blue-600" checked={sel.length > 0 && sel.length === list.length} onChange={e => setSel(e.target.checked ? list.map(c => c.id) : [])} /></th><th className="pr-3">Student</th><th className="pr-3">College · role</th><th className="pr-3">AES <span className="normal-case">(AIVI Computed)</span></th><th className="pr-3">CGPA</th><th className="pr-3">Test</th><th className="pr-3">Panel</th><th className="pr-3">Stage</th><th className="pr-4">Next step</th></tr></thead>
            <tbody>
              {list.map(c => {
                const pii = E.piiVisible(c), avg = E.panelAvg(c), next = E.allowedActions(c)[0]
                return (
                  <tr key={c.id} onClick={() => setOpen(c.id)} className={cx('cursor-pointer border-b border-slate-100 hover:bg-blue-50/40', sel.includes(c.id) && 'bg-blue-50/60')}>
                    <td className="py-3 pl-4" onClick={e => e.stopPropagation()}><input type="checkbox" aria-label={`Select ${c.name}`} className="accent-blue-600" checked={sel.includes(c.id)} onChange={() => toggle(c.id)} /></td>
                    <td className="pr-3"><div className="flex items-center gap-2.5"><Avatar name={c.name} size="sm" masked={blind && !pii} /><div><p className="font-semibold text-slate-800">{displayName(c, blind)}</p><p className="text-[11px] text-slate-500">{c.branch} · {c.roll}</p></div></div></td>
                    <td className="pr-3 text-xs text-slate-600">{E.collegeOf(s, c.collegeId).short}<br /><span className="text-slate-400">{E.roleOf(s, c).title.replace('Software Development Engineer', 'SDE')}</span></td>
                    <td className={cx('pr-3 text-base font-bold', aesTone(c.aes))}>{c.aes}</td>
                    <td className="pr-3 text-slate-600">{pii ? c.cgpa.toFixed(2) : <span className="text-[11px] text-slate-400">≥ {E.roleOf(s, c).bar.minCgpa} ✓</span>}</td>
                    <td className="pr-3">{c.test ? <span className={cx('font-semibold', c.test.score >= E.roleOf(s, c).testCutoff ? 'text-emerald-600' : 'text-red-600')}>{c.test.score}%</span> : <span className="text-slate-300">—</span>}</td>
                    <td className="pr-3">{avg !== null ? <span className="inline-flex items-center gap-0.5 font-semibold text-slate-700"><StarIcon className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{avg.toFixed(1)}</span> : <span className="text-slate-300">—</span>}</td>
                    <td className="pr-3"><StagePill c={c} /></td>
                    <td className="pr-4 text-xs text-slate-500">{next ? E.ACTION_LABEL[next] : '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {!list.length && <p className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500"><Filter className="h-4 w-4" />No students match these filters.</p>}
        </Card>
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-3">
          {BOARD.map(st => {
            const col = list.filter(c => c.stage === st)
            return (
              <div key={st} className="w-60 shrink-0 rounded-xl bg-slate-100/70 p-2">
                <div className="flex items-center justify-between px-1.5 py-1"><Pill tone={E.STAGE_META[st].tone}>{E.STAGE_META[st].label}</Pill><span className="text-xs font-semibold text-slate-500">{col.length}</span></div>
                <div className="mt-2 space-y-2">{col.map(c => (
                  <button key={c.id} onClick={() => setOpen(c.id)} className="w-full rounded-lg border border-slate-200 bg-white p-3 text-left shadow-sm hover:border-blue-300">
                    <div className="flex items-center gap-2"><Avatar name={c.name} size="sm" masked={blind && !E.piiVisible(c)} /><p className="flex-1 truncate text-[13px] font-semibold text-slate-800">{displayName(c, blind)}</p><span className={cx('text-sm font-bold', aesTone(c.aes))}>{c.aes}</span></div>
                    <p className="mt-1 text-[11px] text-slate-500">{E.collegeOf(s, c.collegeId).short} · {c.branch}</p>
                  </button>
                ))}</div>
              </div>
            )
          })}
        </div>
      )}

      <Dossier id={open} onClose={() => setOpen(null)} />
      {compare && <CompareModal cands={selC} onClose={() => setCompare(false)} />}
      {saving && <SaveView onClose={() => setSaving(false)} filters={{ stage, aes: String(minAes), backlogs: noBacklog }} />}
    </>
  )
}

function CompareModal({ cands, onClose }: { cands: Candidate[]; onClose: () => void }) {
  const { s } = useStore()
  const blind = s.settings.blindMode
  const rows: [string, (c: Candidate) => React.ReactNode][] = [
    ['College', c => E.collegeOf(s, c.collegeId).short], ['Branch', c => c.branch], ['AES (AIVI Computed)', c => <b className={aesTone(c.aes)}>{c.aes}</b>],
    ['Technical', c => c.pillars.technical], ['Communication', c => c.pillars.communication], ['Problem solving', c => c.pillars.problemSolving], ['Behavioural', c => c.pillars.behavioural],
    ['Test', c => c.test ? `${c.test.score}% (${c.test.vendor})` : '—'], ['Panel average', c => E.panelAvg(c)?.toFixed(2) ?? '—'], ['STAR', c => `${c.star.wpm} WPM · ${c.star.clarity} clarity`], ['Stage', c => <StagePill c={c} />],
  ]
  return (
    <Modal open onClose={onClose} title="Compare students" width="max-w-3xl" footer={<Button variant="secondary" onClick={onClose}>Close</Button>}>
      <table className="w-full text-sm"><thead><tr><th />{cands.map(c => <th key={c.id} className="pb-3 text-left"><div className="flex items-center gap-2"><Avatar name={c.name} size="sm" masked={blind && !E.piiVisible(c)} /><span>{displayName(c, blind)}</span></div></th>)}</tr></thead>
        <tbody>{rows.map(([l, f]) => <tr key={l} className="border-t border-slate-100"><td className="py-2 pr-3 text-xs text-slate-500">{l}</td>{cands.map(c => <td key={c.id} className="py-2 pr-3">{f(c)}</td>)}</tr>)}</tbody>
      </table>
    </Modal>
  )
}

function SaveView({ onClose, filters }: { onClose: () => void; filters: Record<string, string | boolean> }) {
  const { update } = useStore()
  const [name, setName] = useState('')
  return (
    <Modal open onClose={onClose} title="Save this view" footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button disabled={!name.trim()} onClick={() => { update(s => ({ ...s, savedViews: [...s.savedViews, { id: `sv-${Date.now()}`, name: name.trim(), filters }] }), 'View saved'); onClose() }}>Save</Button></>}>
      <Field label="Name"><input autoFocus className={inputCls} value={name} onChange={e => setName(e.target.value)} placeholder="e.g. ECE, AES 80+" /></Field>
    </Modal>
  )
}

export { Users }
