import { useState } from 'react'
import { FileSignature, Send, Slack, Settings2, ShieldAlert, Lock, Hourglass, Users, FileText, CheckCircle2 } from 'lucide-react'
import { useStore } from '../store'
import * as E from '../logic/engine'
import type { Candidate } from '../logic/types'
import { fmtDT, fmtDateY, hoursBetween } from '../logic/time'
import { Avatar, Button, Card, CardHead, Field, Modal, PageHead, Pill, Tabs, cx, inputCls, lpa } from '../components/ui'
import { Dossier, displayName } from '../components/Candidate'

export function Offers() {
  const { s, update } = useStore()
  const [tab, setTab] = useState<'ready' | 'sent' | 'accepted' | 'waitlist'>('ready')
  const [sel, setSel] = useState<string[]>([])
  const [approve, setApprove] = useState(false)
  const [tpl, setTpl] = useState(false)
  const [letter, setLetter] = useState<Candidate | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const blind = s.settings.blindMode
  const ready = s.candidates.filter(c => c.stage === 'offer_ready')
  const sent = s.candidates.filter(c => c.stage === 'offer_sent')
  const accepted = s.candidates.filter(c => c.stage === 'accepted')
  const wl = s.candidates.filter(c => c.stage === 'waitlisted')
  const selReady = ready.filter(c => sel.includes(c.id))
  const total = selReady.reduce((a, c) => a + E.offerFor(s, c).ctcLpa, 0)

  return (
    <>
      <PageHead eyebrow="Steps 16–18 · Offer" title="Offers" sub="Rule 7 drafts every Offer-ready student's letter from the template and CTC band. One approval in Slack sends them all for Aadhaar eSign." right={<><Button variant="secondary" icon={Settings2} onClick={() => setTpl(true)}>Offer template</Button><Button icon={Slack} disabled={!selReady.length} onClick={() => setApprove(true)}>Request approval ({selReady.length})</Button></>} />
      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'ready', label: 'Offer ready', n: ready.length }, { id: 'sent', label: 'Waiting for eSign', n: sent.length }, { id: 'accepted', label: 'Waiting for TPO lock', n: accepted.length }, { id: 'waitlist', label: 'Backfill waitlist', n: wl.length }]} />

      {tab === 'ready' && (
        <Card className="mt-4" pad={false}>
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3"><label className="flex items-center gap-2 text-xs font-semibold text-slate-600"><input type="checkbox" className="accent-blue-600" checked={!!ready.length && sel.length === ready.length} onChange={e => setSel(e.target.checked ? ready.map(c => c.id) : [])} />Select all</label><span className="text-xs text-slate-500">CTC scales inside the band with the panel average (4.0 → min, 5.0 → max)</span></div>
          {ready.map(c => { const o = E.offerFor(s, c), r = E.roleOf(s, c); return (
            <div key={c.id} className="flex flex-wrap items-center gap-4 border-b border-slate-100 px-5 py-3.5">
              <input type="checkbox" aria-label={`Select ${c.name}`} className="accent-blue-600" checked={sel.includes(c.id)} onChange={() => setSel(x => x.includes(c.id) ? x.filter(y => y !== c.id) : [...x, c.id])} />
              <button onClick={() => setOpen(c.id)} className="flex min-w-[200px] items-center gap-2.5 text-left"><Avatar name={c.name} size="sm" /><span><b className="block text-[13px] text-slate-800">{c.name}</b><span className="text-[11px] text-slate-500">{E.collegeOf(s, c.collegeId).short} · {r.title}</span></span></button>
              <span className="text-xs text-slate-500">Panel avg <b className="text-slate-800">{(E.panelAvg(c) ?? 0).toFixed(2)}</b></span>
              <span className="text-sm font-bold text-slate-900">{lpa(o.ctcLpa)}</span>
              <span className="text-xs text-slate-500">band ₹{r.ctcMin}–{r.ctcMax} L</span>
              <div className="ml-auto flex gap-2"><Button size="sm" variant="ghost" icon={FileText} onClick={() => setLetter(c)}>Letter</Button></div>
            </div>
          ) })}
          {!ready.length && <p className="py-10 text-center text-sm text-slate-500">No one is offer ready. Rule 2 adds students here after the panel scores them 4+.</p>}
          {selReady.length > 0 && <div className="flex items-center justify-between bg-slate-50 px-5 py-3 text-sm"><span>{selReady.length} offers · total CTC <b>{lpa(total)}</b></span><Button size="sm" icon={Slack} onClick={() => setApprove(true)}>Request approval in Slack</Button></div>}
        </Card>
      )}

      {tab === 'sent' && (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {sent.map(c => { const left = hoursBetween(s.now, c.offer!.expiresAt), risk = E.renegeRisk(c); return (
            <Card key={c.id}>
              <div className="flex items-start justify-between gap-2"><button onClick={() => setOpen(c.id)} className="flex items-center gap-2.5 text-left"><Avatar name={c.name} /><span><b className="block text-[14px] text-slate-900">{c.name}</b><span className="text-xs text-slate-500">{E.collegeOf(s, c.collegeId).short} · {lpa(c.offer!.ctcLpa)}</span></span></button><Pill tone={risk === 'High' ? 'red' : risk === 'Medium' ? 'amber' : 'green'}><ShieldAlert className="h-3 w-3" />Renege risk {risk}</Pill></div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs"><div className="rounded-lg bg-slate-50 p-2.5"><p className="text-slate-500">Expires</p><p className={cx('font-semibold', left < 48 ? 'text-red-600' : 'text-slate-800')}>{fmtDT(c.offer!.expiresAt)}</p><p className="text-slate-400">{Math.max(0, Math.round(left))} h left</p></div><div className="rounded-lg bg-slate-50 p-2.5"><p className="text-slate-500">Other offers (TPO board)</p><p className="font-semibold text-slate-800">{c.otherOffers}</p><p className="text-slate-400">Approved in {c.offer!.approvalChannel}</p></div></div>
              {c.history.some(h => h.by === 'Rule 3 · Reminder' && h.note.includes('expires')) && <p className="mt-2 flex items-center gap-1.5 text-[11px] text-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" />Rule 3 sent a WhatsApp reminder before expiry</p>}
              {risk === 'High' && <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-[11px] text-red-700">{c.otherOffers} other offers on the placement board. Consider a call from the hiring manager or a joining bonus.</p>}
              <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3"><span className="mr-auto self-center text-[11px] font-semibold uppercase tracking-wide text-slate-400">Demo: act as student</span><Button size="sm" variant="success" onClick={() => update(x => E.esign(x, c.id), `${c.name} e-signed with Aadhaar`)}>E-sign</Button><Button size="sm" variant="secondary" onClick={() => update(x => E.declineOffer(x, c.id), `${c.name} declined. Rule 6 backfill ran`)}>Decline</Button></div>
            </Card>
          ) })}
          {!sent.length && <p className="text-sm text-slate-500">No offers waiting for a signature.</p>}
        </div>
      )}

      {tab === 'accepted' && (
        <Card className="mt-4">
          <CardHead title="E-signed, waiting for the TPO" sub="The placement cell verifies every offer and locks the student as Placed. That lock is the renege shield: a placed student is blocked from other drives." icon={Lock} tone="teal" />
          <div className="divide-y divide-slate-100">{accepted.map(c => (
            <div key={c.id} className="flex flex-wrap items-center gap-3 py-3"><Avatar name={c.name} size="sm" /><button onClick={() => setOpen(c.id)} className="flex-1 text-left"><b className="text-[13px]">{c.name}</b><p className="text-[11px] text-slate-500">{E.collegeOf(s, c.collegeId).short} · signed {fmtDT(c.offer?.esign?.at)}</p></button><Button size="sm" variant="success" icon={Lock} onClick={() => update(x => E.tpoLock(x, c.id), `${E.collegeOf(s, c.collegeId).short} TPO locked ${c.name} as Placed`)}>Simulate TPO lock</Button><Button size="sm" variant="danger" onClick={() => update(x => E.renege(x, c.id), 'Renege recorded. Rule 6 backfill ran')}>Report renege</Button></div>
          ))}{!accepted.length && <p className="py-6 text-center text-sm text-slate-500">Nobody is waiting for a TPO lock.</p>}</div>
        </Card>
      )}

      {tab === 'waitlist' && (
        <Card className="mt-4">
          <CardHead title="Backfill waitlist" sub="Rule 6: when an offer is declined, expires or a hire doesn't show on Day 1, the top waitlisted student for that role moves to Offer ready." icon={Hourglass} tone="amber" />
          <div className="divide-y divide-slate-100">{[...wl].sort((a, b) => (E.panelAvg(b) ?? 0) - (E.panelAvg(a) ?? 0)).map((c, i) => (
            <div key={c.id} className="flex flex-wrap items-center gap-3 py-3"><span className="grid h-6 w-6 place-items-center rounded-full bg-amber-100 text-[11px] font-bold text-amber-700">{i + 1}</span><Avatar name={c.name} size="sm" masked={blind && !E.piiVisible(c)} /><button onClick={() => setOpen(c.id)} className="flex-1 text-left"><b className="text-[13px]">{displayName(c, blind)}</b><p className="text-[11px] text-slate-500">{E.roleOf(s, c).title} · panel avg {(E.panelAvg(c) ?? 0).toFixed(2)}</p></button><Button size="sm" variant="secondary" onClick={() => update(x => E.promoteFromWaitlist(x, c.id, E.memberName(x, x.me)), `${c.name} is offer ready`)}>Promote now</Button></div>
          ))}{!wl.length && <p className="py-6 text-center text-sm text-slate-500"><Users className="mx-auto mb-1 h-5 w-5 text-slate-300" />Waitlist is empty.</p>}</div>
        </Card>
      )}

      <Dossier id={open} onClose={() => setOpen(null)} />
      {approve && <ApproveModal ids={selReady.map(c => c.id)} onClose={() => setApprove(false)} onDone={() => { setSel([]); setApprove(false); setTab('sent') }} />}
      {tpl && <TemplateModal onClose={() => setTpl(false)} />}
      {letter && <LetterModal c={letter} onClose={() => setLetter(null)} />}
    </>
  )
}

function ApproveModal({ ids, onClose, onDone }: { ids: string[]; onClose: () => void; onDone: () => void }) {
  const { s, update } = useStore()
  const cands = s.candidates.filter(c => ids.includes(c.id))
  const hm = s.members.find(m => m.role === 'hiring_manager')!
  const [approved, setApproved] = useState(false)
  return (
    <Modal open onClose={onClose} title="Bulk offer approval" sub={`Rule 7 posts one approval request to ${hm.name} in Slack`} width="max-w-xl" footer={approved ? <Button icon={Send} onClick={() => { update(x => E.sendOffers(x, ids, hm.id, 'Slack'), `${ids.length} offers approved in Slack and sent for eSign`); onDone() }}>Send {ids.length} offers for eSign</Button> : <Button variant="secondary" onClick={onClose}>Cancel</Button>}>
      <div className="rounded-xl border border-slate-200 bg-[#fbfbfb] p-4">
        <div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-md bg-blue-600 text-xs font-bold text-white">C</span><div><p className="text-[13px] font-bold text-slate-900">CampusOS <span className="rounded bg-slate-200 px-1 text-[10px] font-semibold text-slate-600">APP</span></p><p className="text-[11px] text-slate-500">#campus-hiring-approvals</p></div></div>
        <p className="mt-3 text-[13px] text-slate-800">@{hm.name.split(' ')[0]}, {cands.length} campus offers are ready for approval:</p>
        <ul className="mt-2 space-y-1 text-[13px] text-slate-700">{cands.map(c => { const o = E.offerFor(s, c); return <li key={c.id}>• <b>{c.name}</b>, {E.roleOf(s, c).title}, {lpa(o.ctcLpa)}, joins {fmtDateY(o.joiningDate)}</li> })}</ul>
        <p className="mt-2 text-[12px] text-slate-500">All inside the approved CTC band. Joining bonus ₹{s.settings.offerTemplate.joiningBonus.toLocaleString('en-IN')}. Offers expire in {s.settings.offerTemplate.expiryDays} days.</p>
        <div className="mt-3 flex gap-2">{approved ? <Pill tone="green"><CheckCircle2 className="h-3 w-3" />Approved by {hm.name}</Pill> : <><button onClick={() => setApproved(true)} className="rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800">Approve all</button><button onClick={onClose} className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700">Ask a question</button></>}</div>
      </div>
      <p className="mt-3 text-[11px] text-slate-400">Demo: press Approve all to act as the hiring manager. Nothing is posted to a real Slack.</p>
    </Modal>
  )
}

function TemplateModal({ onClose }: { onClose: () => void }) {
  const { s, update } = useStore()
  const [t, setT] = useState(s.settings.offerTemplate)
  return (
    <Modal open onClose={onClose} title="Offer template" sub="Merge fields fill name, role, CTC breakup and dates for every letter" footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={() => { update(x => ({ ...x, settings: { ...x.settings, offerTemplate: t } }), 'Offer template saved'); onClose() }}>Save template</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Joining bonus (₹)"><input type="number" className={inputCls} value={t.joiningBonus} onChange={e => setT({ ...t, joiningBonus: +e.target.value })} /></Field>
        <Field label="Variable pay (% of CTC)"><input type="number" className={inputCls} value={t.variablePct} onChange={e => setT({ ...t, variablePct: +e.target.value })} /></Field>
        <Field label="Offer expires after (days)"><input type="number" className={inputCls} value={t.expiryDays} onChange={e => setT({ ...t, expiryDays: +e.target.value })} /></Field>
        <Field label="Joining date"><input type="date" className={inputCls} value={t.joiningDate.slice(0, 10)} onChange={e => setT({ ...t, joiningDate: `${e.target.value}T09:30:00+05:30` })} /></Field>
      </div>
    </Modal>
  )
}

function LetterModal({ c, onClose }: { c: Candidate; onClose: () => void }) {
  const { s } = useStore()
  const o = c.offer ?? E.offerFor(s, c), r = E.roleOf(s, c)
  return (
    <Modal open onClose={onClose} title="Offer letter preview" width="max-w-2xl" footer={<Button variant="secondary" onClick={onClose}>Close</Button>}>
      <div className="space-y-3 rounded-xl border border-slate-200 p-6 text-[13px] leading-relaxed text-slate-700">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3"><p className="text-base font-bold text-slate-900">{s.company.name}</p><p className="text-xs text-slate-500">{fmtDateY(s.now)}</p></div>
        <p>Dear {c.name},</p>
        <p>We are pleased to offer you the position of <b>{r.title}</b> in our {r.team} team, based in {r.location}, starting <b>{fmtDateY(o.joiningDate)}</b>.</p>
        <table className="w-full text-xs"><tbody>{[['Fixed pay', lpa(o.baseLpa)], ['Variable pay', lpa(o.variableLpa)], ['Total CTC', lpa(o.ctcLpa)], ['Joining bonus', `₹${o.joiningBonus.toLocaleString('en-IN')} (one time)`]].map(([k, v]) => <tr key={k} className="border-b border-slate-100"><td className="py-1.5 text-slate-500">{k}</td><td className="py-1.5 text-right font-semibold">{v}</td></tr>)}</tbody></table>
        <p>This offer is valid until {fmtDT(o.expiresAt)}. Please sign with Aadhaar eSign in the CampusOS app. Your placement cell will verify the offer.</p>
        <p>Regards,<br />{E.memberName(s, s.me)}<br />{E.me(s).title}, {s.company.name}</p>
      </div>
      <p className="mt-2 flex items-center gap-1 text-[11px] text-slate-400"><FileSignature className="h-3.5 w-3.5" />Demo letter with made-up data.</p>
    </Modal>
  )
}
