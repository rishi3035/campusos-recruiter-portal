import { useMemo, useState } from 'react'
import { Compass, Send, ShieldCheck, Search, Globe2, CheckSquare, Square, CalendarPlus, EyeOff } from 'lucide-react'
import { useStore, go } from '../store'
import * as E from '../logic/engine'
import { Button, Card, CardHead, Field, Modal, PageHead, Pill, Tabs, inputCls, cx, Bar } from '../components/ui'
import { Spark } from './Plan'
import { aesTone } from '../components/Candidate'

export function Discovery() {
  const { s, update } = useStore()
  const open = s.roles.filter(r => r.status === 'open')
  const [roleId, setRoleId] = useState(open[0]?.id ?? '')
  const [sel, setSel] = useState<string[]>([])
  const [inviting, setInviting] = useState(false)
  const [tab, setTab] = useState<'colleges' | 'talent'>('colleges')
  const role = s.roles.find(r => r.id === roleId)!
  const rows = useMemo(() => s.colleges.map(c => ({ c, r: E.readiness(c, role), f: E.supplyForecast(c, role), drive: s.drives.find(d => d.collegeId === c.id && d.roleId === role.id && d.status !== 'declined') })).sort((a, b) => b.r.ready - a.r.ready), [s, role])
  const toggle = (id: string) => setSel(x => x.includes(id) ? x.filter(y => y !== id) : [...x, id])

  return (
    <>
      <PageHead eyebrow="Steps 3–5 · Source" title="College discovery" sub="See how many registrar-verified students meet your bar at each college before you travel. Invite many colleges at once, with a Day-0 slot ask." right={<Button icon={Send} disabled={!sel.length} onClick={() => setInviting(true)}>Invite {sel.length || ''} college{sel.length === 1 ? '' : 's'}</Button>} />
      <Card className="mb-4">
        <div className="flex flex-wrap items-end gap-4">
          <div className="w-72"><Field label="Hiring for"><select className={inputCls} value={roleId} onChange={e => { setRoleId(e.target.value); setSel([]) }}>{open.map(r => <option key={r.id} value={r.id}>{r.title}</option>)}</select></Field></div>
          <div className="flex flex-wrap gap-1.5 pb-1"><Pill tone="sky">CGPA ≥ {role.bar.minCgpa}</Pill><Pill tone="slate">0 backlogs</Pill><Pill tone="indigo">AES ≥ {role.bar.minAes}</Pill><Pill tone="slate">{role.bar.branches.join(' · ')}</Pill><Pill tone="slate">Batch {role.bar.batch}</Pill></div>
          <p className="ml-auto flex items-center gap-1.5 pb-1 text-[11px] text-slate-500"><ShieldCheck className="h-4 w-4 text-emerald-600" />Counts only. No student names leave CampusOS before shortlist.</p>
        </div>
      </Card>
      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'colleges', label: 'Colleges', n: s.colleges.length }, { id: 'talent', label: 'Verified talent search' }]} />

      {tab === 'colleges' && (
        <div className="mt-4 grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
          {rows.map(({ c, r, f, drive }) => (
            <Card key={c.id} className={cx('relative', sel.includes(c.id) && 'border-blue-400 ring-2 ring-blue-100')}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0"><p className="truncate text-[15px] font-semibold text-slate-900">{c.name}</p><p className="text-xs text-slate-500">{c.city}, {c.state} · TPO {c.tpo.name}</p></div>
                {drive ? <a href={`#drive-${drive.id}`}><Pill tone={drive.status === 'live' ? 'green' : 'amber'}>{drive.status === 'live' ? 'Drive live' : 'Invite pending'}</Pill></a> : <button aria-label={`Select ${c.short}`} onClick={() => toggle(c.id)} className="text-blue-600">{sel.includes(c.id) ? <CheckSquare className="h-5 w-5" /> : <Square className="h-5 w-5 text-slate-300" />}</button>}
              </div>
              {c.partner ? (
                <>
                  <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <Stat l="Eligible" v={r.eligible} hint="Branch, CGPA, 0 backlogs" />
                    <Stat l="Match" v={r.match} hint={`AES ≥ ${role.bar.minAes}`} />
                    <Stat l="Ready" v={r.ready} hint="AES ≥ 80" strong />
                  </div>
                  <div className="mt-3 space-y-1.5">
                    <div className="flex items-center gap-2 text-[11px] text-slate-500"><span className="w-12">Match</span><Bar value={r.match} max={r.eligible || 1} tone="bg-blue-500" /></div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500"><span className="w-12">Ready</span><Bar value={r.ready} max={r.eligible || 1} tone="bg-emerald-500" /></div>
                  </div>
                  <div className="mt-3 flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2"><div><p className="text-[11px] text-slate-500">Forecast ready by Day 0</p><p className="text-sm font-semibold text-emerald-700">{f.readyBySeason} students</p></div><div className="text-right"><Spark data={c.mockTrend} /><p className="text-[10px] text-slate-400">Mock AES, 6 months</p></div></div>
                  <p className="mt-2 text-[11px] text-slate-400">{c.verifiedProfiles} registrar-verified profiles in CampusOS</p>
                </>
              ) : (
                <div className="mt-4 rounded-lg border border-dashed border-slate-200 p-4 text-center"><Globe2 className="mx-auto h-5 w-5 text-slate-300" /><p className="mt-1 text-[13px] font-medium text-slate-700">Outside the AIVI network</p><p className="mt-1 text-xs text-slate-500">You can still invite. The TPO gets a free join link so students apply with verified profiles.</p></div>
              )}
            </Card>
          ))}
        </div>
      )}

      {tab === 'talent' && <TalentSearch roleId={roleId} />}
      {inviting && <InviteModal roleId={roleId} ids={sel} onClose={() => setInviting(false)} onDone={() => { setSel([]); setInviting(false); go('drives') }} update={update} />}
    </>
  )
}

function Stat({ l, v, hint, strong }: { l: string; v: number; hint: string; strong?: boolean }) {
  return <div className={cx('rounded-lg py-2', strong ? 'bg-emerald-50' : 'bg-slate-50')} title={hint}><p className="text-[11px] text-slate-500">{l}</p><p className={cx('text-lg font-bold', strong ? 'text-emerald-700' : 'text-slate-800')}>{v}</p></div>
}

function InviteModal({ roleId, ids, onClose, onDone, update }: { roleId: string; ids: string[]; onClose: () => void; onDone: () => void; update: ReturnType<typeof useStore>['update'] }) {
  const { s } = useStore()
  const [day0, setDay0] = useState(true)
  const [date, setDate] = useState('2026-12-18')
  const role = s.roles.find(r => r.id === roleId)!
  return (
    <Modal open onClose={onClose} title={`Invite ${ids.length} college${ids.length > 1 ? 's' : ''}`} sub={role.title} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button icon={Send} onClick={() => { update(x => E.inviteColleges(x, roleId, ids, day0 ? `${date}T09:00:00+05:30` : undefined), `Invites sent to ${ids.length} TPO${ids.length > 1 ? 's' : ''}`); onDone() }}>Send invites</Button></>}>
      <div className="space-y-3">
        {ids.map(id => { const c = E.collegeOf(s, id); return <div key={id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm"><span className="font-medium">{c.name}</span><span className="text-xs text-slate-500">{c.tpo.name}{!c.partner && ' · free join link'}</span></div> })}
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={day0} onChange={e => setDay0(e.target.checked)} className="accent-blue-600" /><CalendarPlus className="h-4 w-4 text-blue-600" />Ask for a Day-0 slot</label>
        {day0 && <Field label="Preferred Day-0 date"><input type="date" className={inputCls} value={date} onChange={e => setDate(e.target.value)} /></Field>}
        <p className="rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-700">Each TPO gets the invite in their CampusOS inbox and a drive chat opens. In this demo nothing is sent outside the page.</p>
      </div>
    </Modal>
  )
}

function TalentSearch({ roleId }: { roleId: string }) {
  const { s } = useStore()
  const role = s.roles.find(r => r.id === roleId)!
  const [minAes, setMinAes] = useState(role.bar.minAes)
  const [branch, setBranch] = useState('All')
  const pool = s.candidates.filter(c => c.batch === role.bar.batch && c.aes >= minAes && (branch === 'All' || c.branch === branch) && c.cgpa >= role.bar.minCgpa && c.backlogs === 0)
  return (
    <div className="mt-4">
      <Card className="mb-4">
        <CardHead title="Always-on verified talent pool" sub="Search any week of the year for interns, off-cycle hires or renege replacements. Profiles stay masked until a student applies or you invite them." icon={Search} tone="blue" />
        <div className="flex flex-wrap gap-4">
          <div className="w-48"><Field label={`AES at least ${minAes}`}><input type="range" min={60} max={95} value={minAes} onChange={e => setMinAes(+e.target.value)} className="w-full accent-blue-600" /></Field></div>
          <div className="w-40"><Field label="Branch"><select className={inputCls} value={branch} onChange={e => setBranch(e.target.value)}>{['All', 'CSE', 'IT', 'ECE', 'AI-ML'].map(b => <option key={b}>{b}</option>)}</select></Field></div>
          <p className="ml-auto self-end text-sm text-slate-600"><b>{pool.length}</b> verified students</p>
        </div>
      </Card>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {pool.map(c => (
          <Card key={c.id} className="!p-4">
            <div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-full bg-slate-100 text-slate-400"><EyeOff className="h-4 w-4" /></span><div><p className="text-[13px] font-semibold text-slate-800">{E.maskName(c)}</p><p className="text-[11px] text-slate-500">{c.branch} · {E.collegeOf(s, c.collegeId).short}</p></div><span className={cx('ml-auto text-xl font-bold', aesTone(c.aes))}>{c.aes}</span></div>
            <div className="mt-2 flex flex-wrap gap-1">{c.skills.map(k => <Pill key={k} tone="slate">{k}</Pill>)}</div>
            <p className="mt-2 text-[11px] text-slate-400">CGPA ≥ {role.bar.minCgpa} verified · STAR recorded</p>
          </Card>
        ))}
      </div>
    </div>
  )
}
