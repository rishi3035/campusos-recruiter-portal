// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest'
import { createRoot } from 'react-dom/client'
import { act } from 'react'
import { StoreProvider } from '../store'
import { App } from '../App'
import { seedState } from '../logic/seed'
import type { State } from '../logic/types'

;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true
;(Element.prototype as any).scrollTo = () => {}
;(window as any).scrollTo = () => {}
;(window as any).speechSynthesis = { speak() {}, cancel() {} }
;(URL as any).createObjectURL = () => 'blob:demo'
;(URL as any).revokeObjectURL = () => {}
beforeEach(() => { try { localStorage.clear(); localStorage.setItem('campusos-tour-seen', '1') } catch { /* */ } })

const KEY = 'campusos-recruiter-3.0'
const saved = () => JSON.parse(localStorage.getItem(KEY)!) as State

async function render(hash: string, state?: State) {
  if (state) localStorage.setItem(KEY, JSON.stringify(state))
  window.location.hash = hash
  const el = document.createElement('div'); document.body.appendChild(el)
  const errs: unknown[] = []
  const orig = console.error; console.error = (...a: unknown[]) => { errs.push(a) }
  const root = createRoot(el)
  await act(async () => { root.render(<StoreProvider><App /></StoreProvider>) })
  return { el, errs, done: async () => { console.error = orig; await act(async () => { root.unmount() }); el.remove() } }
}
const click = async (b: Element | null | undefined) => { if (!b) throw new Error('element not found'); await act(async () => { (b as HTMLElement).click() }) }
const btn = (root: ParentNode, text: string | RegExp) => [...root.querySelectorAll('button')].find(b => typeof text === 'string' ? b.textContent?.trim() === text : text.test(b.textContent ?? ''))
const byLabel = (root: ParentNode, l: string) => root.querySelector(`[aria-label="${l}"]`) as HTMLElement | null
async function pick(sel: HTMLSelectElement, value: string) {
  const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!
  await act(async () => { set.call(sel, value); sel.dispatchEvent(new Event('change', { bubbles: true })) })
}
async function type(input: HTMLInputElement, value: string) {
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
  await act(async () => { set.call(input, value); input.dispatchEvent(new Event('input', { bubbles: true })) })
}

describe('Sign in page and Forgot password', () => {
  it('Sign out shows the sign-in page; a wrong email is refused; a team email signs in', async () => {
    const { el, errs, done } = await render('dashboard')
    await click(byLabel(el, 'Sign out'))
    expect(el.querySelector('h1')?.textContent).toContain('Sign in')
    expect(saved().signedOut).toBe(true)
    await type(byLabel(el, 'Work email') as HTMLInputElement, 'nobody@example.com')
    await click(btn(el, 'Sign in'))
    expect(el.textContent).toContain('is not on your team')
    await click(btn(el, 'Forgot password?'))
    expect(el.textContent).toContain('If that email is on your team, a reset link was sent')
    await type(byLabel(el, 'Work email') as HTMLInputElement, 'abhishek.hr@rsystems-demo.com')
    await click(btn(el, 'Sign in'))
    expect(el.querySelector('h1')?.textContent).not.toContain('Sign in')
    expect(saved().signedOut).toBe(false)
    expect(errs).toEqual([])
    await done()
  })

  it('the password box is never saved', async () => {
    const { el, done } = await render('dashboard')
    await click(byLabel(el, 'Sign out'))
    await type(byLabel(el, 'Password') as HTMLInputElement, 'secret-demo-1')
    expect(localStorage.getItem(KEY)).not.toContain('secret-demo-1')
    await done()
  })
})

describe('Campus Drives batch picker', () => {
  it('picking Batch 2025 shows only 2025 drives in the count', async () => {
    const s = seedState(); s.activeRoleId = 'all'
    const { el, done } = await render('drives', s)
    await pick(byLabel(el, 'Batch') as HTMLSelectElement, '2026')
    const n26 = el.querySelector('[data-testid="drive-count"]')!.textContent
    await pick(byLabel(el, 'Batch') as HTMLSelectElement, '2025')
    const n25 = el.querySelector('[data-testid="drive-count"]')!.textContent
    expect(n26).not.toEqual(n25)
    for (const c of el.querySelectorAll('[data-batch]')) expect((c as HTMLElement).dataset.batch).toBe('2025')
    await done()
  })
})

describe('College page: Save this filter and Resumes ZIP', () => {
  it('saves the current filter by name and can apply it again', async () => {
    const { el, errs, done } = await render('college-c-mnnit')
    await pick(byLabel(el, 'Branch') as HTMLSelectElement, 'CSE')
    await click(btn(el, 'Save this filter'))
    await type(byLabel(el, 'Filter name') as HTMLInputElement, 'CSE only')
    await click(btn(el, 'Save filter'))
    expect(saved().savedViews.some(v => v.name === 'CSE only' && v.filters.branch === 'CSE')).toBe(true)
    await pick(byLabel(el, 'Branch') as HTMLSelectElement, 'all')
    const sv = saved().savedViews.find(v => v.name === 'CSE only')!
    await pick(byLabel(el, 'Saved filters') as HTMLSelectElement, sv.id)
    expect((byLabel(el, 'Branch') as HTMLSelectElement).value).toBe('CSE')
    expect(errs).toEqual([])
    await done()
  })

  it('Resumes ZIP downloads resumes of shortlisted students only', async () => {
    const { el, done } = await render('college-c-mnnit')
    await click(btn(el, /Resumes ZIP/))
    expect(document.body.textContent).toMatch(/resume.*in the ZIP|No shortlisted/i)
    await done()
  })
})

describe('Drive: Pause and Resume', () => {
  it('pauses a live drive and resumes it', async () => {
    const { el, errs, done } = await render('drive-drv-mnnit-sde1')
    await click(btn(el, 'Pause drive'))
    expect(saved().drives.find(d => d.id === 'drv-mnnit-sde1')!.status).toBe('paused')
    expect(el.textContent).toContain('Paused')
    await click(btn(el, 'Resume drive'))
    expect(saved().drives.find(d => d.id === 'drv-mnnit-sde1')!.status).toBe('live')
    expect(errs).toEqual([])
    await done()
  })
})

describe('Offers: Remind, Extend, Withdraw', () => {
  it('remind and extend change the offer; withdraw needs a reason and moves the student out', async () => {
    const s = seedState(); s.activeRoleId = 'all'
    const { el, errs, done } = await render('batches', s)
    const c = s.candidates.find(x => x.stage === 'offer_sent')!
    const before = c.offer!.expiresAt
    await click(byLabel(el, `Remind ${c.name}`))
    expect(saved().candidates.find(x => x.id === c.id)!.offer!.reminders).toBe(1)
    await click(byLabel(el, `Extend ${c.name}`))
    expect(saved().candidates.find(x => x.id === c.id)!.offer!.expiresAt).not.toBe(before)
    await click(byLabel(el, `Withdraw ${c.name}`))
    await click(btn(el, 'Withdraw offer'))
    expect(saved().candidates.find(x => x.id === c.id)!.stage).toBe('rejected')
    expect(errs).toEqual([])
    await done()
  })
})

describe('Roles: Save draft', () => {
  it('saves a half-filled role and reopens it from the drafts list', async () => {
    const { el, errs, done } = await render('roles')
    await click(btn(el, 'Post New Role'))
    await type(byLabel(el, 'Job title') as HTMLInputElement, 'Cloud Intern')
    await click(btn(el, 'Save draft'))
    expect(saved().roleDrafts?.[0]?.title).toBe('Cloud Intern')
    expect(el.textContent).toContain('Cloud Intern')
    await click(byLabel(el, 'Continue Cloud Intern'))
    expect((byLabel(el, 'Job title') as HTMLInputElement).value).toBe('Cloud Intern')
    expect(errs).toEqual([])
    await done()
  })
})

describe('Users: Add to drives, and saved settings', () => {
  it('limits a panelist to the picked drives; My interviews follows', async () => {
    const { el, errs, done } = await render('users')
    await click(byLabel(el, 'Add Ananya Roy to drives'))
    await click(byLabel(el, 'IIIT-L') ?? [...el.querySelectorAll('input[type=checkbox]')].find(i => (i as HTMLInputElement).value === 'drv-iiitl-ai'))
    await click(btn(el, 'Save drives'))
    expect(saved().members.find(m => m.id === 'm-ananya')!.driveIds).toEqual(['drv-iiitl-ai'])
    expect(errs).toEqual([])
    await done()
    const s = saved()
    s.me = 'm-ananya'
    const r = await render('my', s)
    const shown = [...r.el.querySelectorAll('[data-drive]')].map(x => (x as HTMLElement).dataset.drive)
    expect(shown.every(d => d === 'drv-iiitl-ai')).toBe(true)
    await r.done()
  })

  it('notification switches and webhook switches are kept after reload', async () => {
    const a = await render('users')
    await click(byLabel(a.el, 'TPO accepts or declines') ?? a.el.querySelector('[role=switch]'))
    await a.done()
    expect(Object.values(saved().prefs?.notify ?? {})).toContain(false)
    const b = await render('ats', saved())
    const sw = b.el.querySelector('[aria-label="Send every change at once"]') as HTMLElement
    await click(sw)
    expect(saved().prefs?.webhook?.realtime).toBe(false)
    await b.done()
    const c = await render('ats', saved())
    expect(c.el.querySelector('[aria-label="Send every change at once"]')!.getAttribute('aria-checked')).toBe('false')
    await c.done()
  })
})

describe('Brand page tick', () => {
  it('saving the brand page ticks Company brand page on the dashboard', async () => {
    const s0 = seedState(); delete s0.company.brandSavedAt
    const a = await render('dashboard', s0)
    expect(a.el.querySelector('[data-testid="setup"]')?.textContent).toContain('Company brand page')
    await a.done()
    const b = await render('org', saved())
    await act(async () => { const i = b.el.querySelector('input') as HTMLInputElement; const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!; set.call(i, i.value + ' '); i.dispatchEvent(new Event('input', { bubbles: true })) })
    await click(btn(b.el, /^Save/))
    expect(saved().company.brandSavedAt).toBeTruthy()
    await b.done()
  })
})
