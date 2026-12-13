// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest'
import { createRoot } from 'react-dom/client'
import { act } from 'react'
import { StoreProvider } from '../store'
import { App } from '../App'
import { seedState } from '../logic/seed'
import * as E from '../logic/engine'
import type { State } from '../logic/types'
import { importScores } from '../pages/atsLogic'

;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true
;(Element.prototype as any).scrollTo = () => {}
;(window as any).scrollTo = () => {}

const KEY = 'campusos-recruiter-3.0'
beforeEach(() => { try { localStorage.clear(); localStorage.setItem('campusos-tour-seen', '1') } catch { /* */ } })

async function render(hash: string, state?: State) {
  if (state) localStorage.setItem(KEY, JSON.stringify(state))
  window.location.hash = hash
  const el = document.createElement('div'); document.body.appendChild(el)
  const errs: unknown[] = []
  const orig = console.error; console.error = (...a: unknown[]) => { errs.push(a) }
  const root = createRoot(el)
  await act(async () => { root.render(<StoreProvider><App /></StoreProvider>) })
  return { el, errs, done: async () => { await act(async () => { root.unmount() }); el.remove(); console.error = orig } }
}
const stored = (): State => JSON.parse(localStorage.getItem(KEY)!)
const cand = (s: State, id: string) => s.candidates.find(c => c.id === id)!
const buttons = (root: ParentNode = document) => [...root.querySelectorAll('button')] as HTMLButtonElement[]
const btn = (text: string, root: ParentNode = document) => {
  const b = buttons(root).find(x => x.textContent?.trim() === text)
  if (!b) throw new Error(`No button "${text}"`)
  return b
}
const click = async (b: HTMLElement) => { await act(async () => { b.click() }) }
async function type(el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, v: string) {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype
  await act(async () => {
    Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, v)
    el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }))
  })
}
const dialog = () => document.querySelector('[role=dialog]') as HTMLElement | null

describe('ATS: import scores and rule 1', () => {
  it('engine: rule 1 on shortlists a passing score, rule 1 off does not (eligible and assessed)', () => {
    const on = seedState()
    expect(cand(on, 'cd-kabir').stage).toBe('eligible')
    const a = importScores(on, '20224103,90\n20236071,92\nNOPE123,80')
    expect(cand(a.s, 'cd-kabir').stage).toBe('shortlisted')
    expect(a.rows.find(r => r.input === 'NOPE123')?.kind).toBe('not_found')
    const off = E.clone(seedState()); off.rules.find(r => r.id === 'r1_shortlist')!.enabled = false
    const b = importScores(off, '20224103,90\n20236071,92')
    expect(cand(b.s, 'cd-kabir').stage).toBe('assessed')
    expect(cand(b.s, 'cd-kabir').test?.score).toBe(90)
    const assessed = b.s.candidates.find(c => c.roll === '20236071')!
    expect(assessed.stage).toBe('assessed')
    expect(assessed.test?.score).toBe(92)
    expect(b.rows.some(r => r.kind === 'shortlisted')).toBe(false)
  })

  it('UI: turning Auto-shortlist off then importing a passing score keeps the student unshortlisted', async () => {
    const { el, errs, done } = await render('ats')
    expect(el.querySelector('h1')?.textContent).toContain('ATS & Webhooks')
    const sw = el.querySelector('button[role=switch][aria-label="Auto-shortlist"]') as HTMLButtonElement
    expect(sw.getAttribute('aria-checked')).toBe('true')
    await click(sw)
    expect(sw.getAttribute('aria-checked')).toBe('false')
    expect(stored().rules.find(r => r.id === 'r1_shortlist')!.enabled).toBe(false)
    await type(el.querySelector('textarea[aria-label="Scores to import"]') as HTMLTextAreaElement, '20224103,90')
    await click(btn('Import scores'))
    expect(cand(stored(), 'cd-kabir').stage).toBe('assessed')
    expect(el.textContent).toContain('Auto-shortlist is off')
    expect(errs).toEqual([])
    await done()
  })

  it('UI: with Auto-shortlist on, the same score shortlists and says so', async () => {
    const { el, done } = await render('ats')
    await type(el.querySelector('textarea[aria-label="Scores to import"]') as HTMLTextAreaElement, '20224103,90\nZZZ999,50')
    await click(btn('Import scores'))
    expect(cand(stored(), 'cd-kabir').stage).toBe('shortlisted')
    expect(el.textContent).toContain('Auto-shortlisted')
    expect(el.textContent).toContain('Not found')
    await done()
  })
})

describe('Users: add a panelist', () => {
  it('a bad email shows a plain error; a good work email adds them as invited', async () => {
    const { el, errs, done } = await render('users')
    expect(el.querySelector('h1')?.textContent).toContain('Users & Password')
    const before = stored().members.length
    await click(btn('Add user'))
    const d = dialog()!
    await type(d.querySelector('input[aria-label="Full name"]') as HTMLInputElement, 'Priya Nair')
    await type(d.querySelector('input[aria-label="Work email"]') as HTMLInputElement, 'priya@gmail.com')
    await type(d.querySelector('select[aria-label="Role"]') as HTMLSelectElement, 'panelist')
    await click(btn('Send invite', d))
    expect(dialog()?.querySelector('[role=alert]')?.textContent).toContain('@rsystems-demo.com')
    expect(stored().members.length).toBe(before)
    await type(dialog()!.querySelector('input[aria-label="Work email"]') as HTMLInputElement, 'priya.n@rsystems-demo.com')
    await click(btn('Send invite', dialog()!))
    expect(dialog()).toBeNull()
    const added = stored().members.find(m => m.email === 'priya.n@rsystems-demo.com')!
    expect(added.role).toBe('panelist')
    expect(added.status).toBe('invited')
    const row = [...el.querySelectorAll('tbody tr')].find(r => r.textContent?.includes('Priya Nair'))
    expect(row?.textContent).toContain('Invited')
    expect(errs).toEqual([])
    await done()
  })
})

describe('My interviews: panelist scorecard', () => {
  it('all 5s on the last missing card moves the student to offer_ready', async () => {
    const s = { ...seedState(), me: 'm-ananya' }
    const target = s.candidates.find(c => c.stage === 'interviewing' && E.missingScorers(s, c).length === 1 && E.missingScorers(s, c)[0] === 'm-ananya')!
    expect(target).toBeTruthy()
    const { el, errs, done } = await render('my', s)
    expect(el.querySelector('h1')?.textContent).toContain('My interviews')
    const row = el.querySelector(`[data-slot="${target.slotId}"]`) as HTMLElement
    expect(row.textContent).toContain(target.name)
    expect(row.textContent).not.toContain(target.phone)
    expect(row.textContent).not.toContain(target.email)
    await click(btn('Give feedback', row))
    const d = dialog()!
    for (const g of ['Technical', 'Communication', 'Problem solving']) {
      const five = buttons(d.querySelector(`[role=group][aria-label="${g}"]`)!)[4]
      await click(five)
    }
    await type(d.querySelector('select[aria-label="Verdict"]') as HTMLSelectElement, 'strong_hire')
    await click(btn('Submit', d))
    const after = cand(stored(), target.id)
    expect(after.stage).toBe('offer_ready')
    expect(after.scorecards.find(k => k.panelistId === 'm-ananya')?.technical).toBe(5)
    expect(el.textContent).toContain('Past interviews')
    expect(errs).toEqual([])
    await done()
  })
})

describe('My interviews: every button works for a panelist', () => {
  it('clicks each button once as m-ananya without errors', async () => {
    const s = { ...seedState(), me: 'm-ananya' }
    const { el, errs, done } = await render('my', s)
    const main = el.querySelector('main') ?? el
    const pageButtons = () => [...main.querySelectorAll('button')].filter(b => !b.closest('header')) as HTMLButtonElement[]
    const n = pageButtons().length
    expect(n).toBeGreaterThan(3)
    for (let i = 0; i < n; i++) {
      const b = pageButtons()[i]
      if (!b || b.disabled) continue
      await click(b)
      await act(async () => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })) })
    }
    expect(el.querySelector('h1')?.textContent).toContain('My interviews')
    await click(btn('View student', el))
    const page = document.body.textContent ?? ''
    for (const c of s.candidates.filter(c => s.slots.some(sl => sl.candidateId === c.id && sl.panelIds.includes('m-ananya')))) {
      expect(page).not.toContain(c.email)
      expect(page).not.toContain(c.phone)
    }
    expect(errs).toEqual([])
    await done()
  })
})
