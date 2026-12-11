import { Briefcase, Trophy, Globe, GraduationCap, Users, MapPin, ArrowLeft, Lock, BookOpen, Copy } from 'lucide-react'
import { useStore, go } from '../store'
import * as E from '../logic/engine'
import { fmtDate } from '../logic/time'
import { Bar, Button, Card, CardHead, Empty, PageHead, Pill, lpa } from '../components/ui'
import { StagePill } from '../components/Candidate'

export function Roles() {
  const { s } = useStore()
  return (
    <>
      <PageHead eyebrow="Step 2 + 7 · Plan & attract" title="Roles & careers" sub="Each role carries its hiring bar, CTC band, rounds, careers page and a sponsored practice track. Roles close on their own at headcount (Rule 5)." right={<Button icon={Briefcase} onClick={() => go('plan')}>New role from requisition</Button>} />
      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {s.roles.map(r => {
          const a = E.acceptedCount(s, r.id)
          const drives = s.drives.filter(d => d.roleId === r.id)
          const cands = s.candidates.filter(c => drives.some(d => d.id === c.driveId))
          return (
            <a key={r.id} href={`#role-${r.id}`} className="block rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow">
              <div className="flex items-start justify-between gap-2"><div><p className="text-[11px] font-semibold text-slate-400">{r.reqId}</p><p className="text-[15px] font-semibold text-slate-900">{r.title}</p><p className="text-xs text-slate-500">{r.team} · {r.location}</p></div><Pill tone={r.status === 'open' ? 'green' : 'slate'}>{r.status === 'open' ? 'Open' : 'Closed'}</Pill></div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-slate-50 py-2"><p className="text-[11px] text-slate-500">CTC</p><p className="text-xs font-semibold">₹{r.ctcMin}–{r.ctcMax} L</p></div>
                <div className="rounded-lg bg-slate-50 py-2"><p className="text-[11px] text-slate-500">Drives</p><p className="text-xs font-semibold">{drives.length}</p></div>
                <div className="rounded-lg bg-slate-50 py-2"><p className="text-[11px] text-slate-500">Applicants</p><p className="text-xs font-semibold">{cands.length}</p></div>
              </div>
              <div className="mt-4"><div className="mb-1 flex justify-between text-xs"><span className="text-slate-500">Accepted vs headcount</span><b>{a}/{r.headcount}</b></div><Bar value={a} max={r.headcount} tone="bg-emerald-500" /></div>
              <div className="mt-3 flex flex-wrap gap-1.5"><Pill tone="sky">CGPA ≥ {r.bar.minCgpa}</Pill><Pill tone="indigo">AES ≥ {r.bar.minAes}</Pill><Pill tone="violet">Test ≥ {r.testCutoff}%</Pill><Pill tone="slate">{r.bar.branches.join(', ')}</Pill></div>
            </a>
          )
        })}
      </div>
    </>
  )
}

export function RoleDetail({ id }: { id: string }) {
  const { s, toast } = useStore()
  const r = s.roles.find(x => x.id === id)
  if (!r) return <Empty icon={Briefcase} title="Role not found" />
  const drives = s.drives.filter(d => d.roleId === r.id)
  const cands = s.candidates.filter(c => drives.some(d => d.id === c.driveId))
  const top = [...cands].filter(c => c.practiceTrack).sort((a, b) => b.aes - a.aes).slice(0, 5)
  const careersUrl = `careers.campusos.in/${s.company.name.toLowerCase().split(' ')[0]}/${r.id}`
  return (
    <>
      <button onClick={() => go('roles')} className="mb-3 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800"><ArrowLeft className="h-3.5 w-3.5" />All roles</button>
      <PageHead eyebrow={`${r.reqId} · from ${r.createdFrom}`} title={r.title} sub={`${r.team} · ${r.location} · hiring manager ${E.memberName(s, r.hiringManagerId)}`} right={<><Pill tone={r.status === 'open' ? 'green' : 'slate'}>{r.status === 'open' ? 'Open' : `Closed ${fmtDate(r.closedAt)}`}</Pill><Button variant="secondary" onClick={() => go(`workbench-${drives[0]?.id ?? ''}`)}>Open pipeline</Button></>} />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardHead title="Careers page preview" sub="What students see in the CampusOS app and on your branded page" icon={Globe} tone="sky" right={<Button size="sm" variant="secondary" icon={Copy} onClick={() => { try { navigator.clipboard.writeText(`https://${careersUrl}`); toast('Careers link copied') } catch { toast('Copy not allowed in this browser', 'warn') } }}>Copy link</Button>} />
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <div className="bg-gradient-to-r from-slate-900 to-blue-900 px-6 py-6 text-white"><p className="text-xs uppercase tracking-wider text-blue-200">{s.company.name} · Campus 2026</p><p className="mt-1 text-xl font-bold">{r.title}</p><p className="mt-1 flex items-center gap-3 text-xs text-blue-100"><span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{r.location}</span><span>{lpa(r.ctcMin)}–{r.ctcMax} LPA</span><span>Batch {r.bar.batch}</span></p></div>
              <div className="space-y-3 p-5 text-sm text-slate-700"><p>{r.careersBlurb}</p>
                <div className="flex flex-wrap gap-1.5">{r.rounds.map((x, i) => <Pill key={x} tone="blue">{i + 1}. {x}</Pill>)}</div>
                <div className="flex items-center justify-between rounded-lg bg-slate-50 p-3"><span className="text-xs text-slate-500">Your profile is already verified. Applying takes one tap.</span><span className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white">Apply in one tap</span></div>
              </div>
            </div>
            <p className="mt-2 text-[11px] text-slate-400">{careersUrl} (demo address)</p>
          </Card>
          <Card>
            <CardHead title="Applicants for this role" sub={`${cands.length} across ${drives.length} drives`} icon={Users} />
            <div className="divide-y divide-slate-100">{cands.slice(0, 10).map(c => <a key={c.id} href={`#workbench-${c.driveId}`} className="flex items-center justify-between gap-3 py-2.5 text-sm hover:bg-slate-50"><span className="min-w-0 truncate"><b className="font-semibold text-slate-800">{s.settings.blindMode && !E.piiVisible(c) ? E.maskName(c) : c.name}</b><span className="text-slate-500"> · {E.collegeOf(s, c.collegeId).short}</span></span><StagePill c={c} /></a>)}</div>
          </Card>
        </div>
        <div className="space-y-6">
          <Card>
            <CardHead title="Hiring bar" sub="Set once, reused by every drive and rule" icon={Lock} tone="indigo" />
            <dl className="space-y-2 text-sm">{[['Minimum CGPA', r.bar.minCgpa], ['Backlogs allowed', r.bar.maxBacklogs], ['Minimum AES', r.bar.minAes], ['Test cutoff', `${r.testCutoff}%`], ['Branches', r.bar.branches.join(', ')], ['Batch', r.bar.batch], ['Headcount', r.headcount]].map(([k, v]) => <div key={String(k)} className="flex justify-between"><dt className="text-slate-500">{k}</dt><dd className="font-semibold text-slate-800">{v}</dd></div>)}</dl>
          </Card>
          {r.challenge && (
            <Card>
              <CardHead title="Employer challenge" sub="Runs before the drive to warm up students" icon={Trophy} tone="amber" />
              <p className="text-sm font-semibold text-slate-800">{r.challenge.name}</p>
              <div className="mt-2 grid grid-cols-2 gap-2 text-center"><div className="rounded-lg bg-amber-50 py-2"><p className="text-[11px] text-amber-700">Participants</p><p className="font-bold text-amber-800">{r.challenge.participants.toLocaleString('en-IN')}</p></div><div className="rounded-lg bg-amber-50 py-2"><p className="text-[11px] text-amber-700">Top score</p><p className="font-bold text-amber-800">{r.challenge.topScore}</p></div></div>
            </Card>
          )}
          <Card>
            <CardHead title="Sponsored practice track" sub="Students practise your interview style in AIVI mock tests" icon={BookOpen} tone="emerald" />
            <div className="space-y-2.5">{top.map(c => <div key={c.id} className="flex items-center justify-between text-sm"><span className="flex items-center gap-1.5 truncate"><GraduationCap className="h-4 w-4 text-slate-400" />{s.settings.blindMode && !E.piiVisible(c) ? E.maskName(c) : c.name}</span><span className="text-xs text-slate-500">{c.practiceTrack} · +{c.mockTrend[c.mockTrend.length - 1] - c.mockTrend[0]} pts</span></div>)}{!top.length && <p className="text-sm text-slate-500">No students on a track yet.</p>}</div>
          </Card>
        </div>
      </div>
    </>
  )
}
