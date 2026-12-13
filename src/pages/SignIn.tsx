import { useState } from 'react'
import { LogIn, ShieldCheck } from 'lucide-react'
import { useStore } from '../store'
import * as E from '../logic/engine'
import { Button, Card, Field, inputCls } from '../components/ui'

// 0.1 Sign in. Demo only: the email must belong to someone on the team.
// The password box is never kept in state, saved or sent anywhere.
export function SignIn() {
  const { s, update } = useStore()
  const [email, setEmail] = useState('')
  const [msg, setMsg] = useState<{ tone: 'err' | 'ok'; text: string } | null>(null)

  const go = () => {
    const r = E.signIn(s, email)
    if (!r.ok) {
      const m = s.members.find(x => x.email.toLowerCase() === email.trim().toLowerCase())
      setMsg({ tone: 'err', text: m ? `${m.name} is suspended. Ask your Lead HR to reactivate the account.` : `${email.trim() || 'That email'} is not on your team. Check the spelling or ask your Lead HR to add you.` })
      return
    }
    update(() => r.s)
  }
  const forgot = () => setMsg({ tone: 'ok', text: 'If that email is on your team, a reset link was sent. It works for 30 minutes.' })

  return (
    <div className="grid min-h-screen place-items-center bg-slate-50 px-4">
      <Card className="w-full max-w-sm">
        <div className="mb-5 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-600">CampusOS for recruiters</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Sign in</h1>
          <p className="mt-1 text-[13px] text-slate-500">{s.company.name}</p>
        </div>
        <form className="space-y-3" onSubmit={e => { e.preventDefault(); go() }}>
          <Field label="Work email"><input aria-label="Work email" type="email" autoComplete="username" className={inputCls} value={email} onChange={e => { setEmail(e.target.value); setMsg(null) }} placeholder="you@company.com" /></Field>
          <Field label="Password"><input aria-label="Password" type="password" autoComplete="current-password" className={inputCls} placeholder="Demo: any password works" /></Field>
          {msg && <p className={msg.tone === 'err' ? 'text-[12px] text-red-600' : 'text-[12px] text-emerald-700'}>{msg.text}</p>}
          <Button type="submit" icon={LogIn} className="w-full justify-center">Sign in</Button>
        </form>
        <div className="mt-3 flex items-center justify-between">
          <button type="button" onClick={forgot} className="text-[12px] font-semibold text-blue-700 hover:underline">Forgot password?</button>
          <span className="flex items-center gap-1 text-[11px] text-slate-500"><ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />Company SSO</span>
        </div>
        <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-500">Demo: sign in with any team email from Users & Password, for example {s.members[0]?.email}.</p>
      </Card>
    </div>
  )
}
