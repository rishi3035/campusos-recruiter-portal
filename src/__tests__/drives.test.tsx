// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest'
import { createRoot } from 'react-dom/client'
import { act } from 'react'
import { StoreProvider } from '../store'
import { App } from '../App'
import { seedState } from '../logic/seed'
import { collegeStats, matchScore } from '../logic/match'
import type { State } from '../logic/types'

;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true
;(Element.prototype as any).scrollTo = () => {}
;(window as any).scrollTo = () => {}
;(window as any).speechSynthesis = { speak() {}, cancel() {} }
beforeEach(() => { try { localStorage.clear(); localStorage.setItem('campusos-tour-seen', '1') } catch { /* */ } })

const KEY = 'campusos-recruiter-3.0'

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
async function pick(sel: HTMLSelectElement, value: string) {
  const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!
  await act(async () => { set.call(sel, value); sel.dispatchEvent(new Event('change', { bubbles: true })) })
}

describe('Campus Drives & Approvals (2.1 to 2.3)', () => {
  it('SDE-1 picked: the MNNIT card shows the same eligible number as collegeStats', async () => {
    const { el, errs, done } = await render('drives')
    expect(el.querySelector('h1')?.textContent).toContain('Campus Drives & Approvals')
    const want = collegeStats(seedState(), 'c-mnnit', 'role-sde1').eligible
    const card = el.querySelector('[data-college="c-mnnit"]')!
    expect(card).toBeTruthy()
    expect(card.querySelector('[data-k="eligible"]')?.textContent).toContain(String(want))
    expect(errs).toEqual([])
    await done()
  })

  it('"Most matches" sort puts the highest best count first; Name sorts A to Z', async () => {
    const { el, done } = await render('drives')
    const cards = () => [...el.querySelectorAll('[data-college]')] as HTMLElement[]
    const bests = cards().map(c => Number(c.dataset.best))
    expect(bests.length).toBeGreaterThan(2)
    expect(bests[0]).toBe(Math.max(...bests))
    await pick(el.querySelector('select[aria-label="Sort colleges"]') as HTMLSelectElement, 'name')
    const names = cards().map(c => c.dataset.name!)
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)))
    await done()
  })

  it('a magic link code adds a pending drive; a bad code shows a plain error', async () => {
    const { el, done } = await render('drives')
    const before = el.querySelectorAll('[data-college]').length
    await click(btn(el, 'Merge College Magic Link'))
    const input = document.querySelector('input[aria-label="Magic link code"]') as HTMLInputElement
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
    await act(async () => { set.call(input, 'hello'); input.dispatchEvent(new Event('input', { bubbles: true })) })
    await click(btn(document, 'Add drive'))
    expect(document.body.textContent).toContain('does not look right')
    await act(async () => { set.call(input, 'SEC-REC-1234'); input.dispatchEvent(new Event('input', { bubbles: true })) })
    await click(btn(document, 'Add drive'))
    expect(el.querySelectorAll('[data-college]').length).toBeGreaterThanOrEqual(before)
    expect(document.body.textContent).toMatch(/joined the list/)
    await done()
  })
})

describe('College page (2.4 to 2.10)', () => {
  it('switch ON lists only fitting students, best score first', async () => {
    const { el, errs, done } = await render('college-c-mnnit')
    expect(el.querySelector('h1')?.textContent).toContain('MNNIT Allahabad')
    const rows = [...el.querySelectorAll('tr[data-id]')] as HTMLElement[]
    expect(rows.length).toBeGreaterThan(5)
    expect(rows.every(r => r.dataset.fits === 'true')).toBe(true)
    const scores = rows.map(r => Number(r.dataset.score))
    expect(scores[0]).toBe(Math.max(...scores))
    expect(el.textContent).toContain('Showing students who fit')
    // pool students who have not applied are in the list
    expect(el.textContent).toContain('Not applied yet')
    expect(errs).toEqual([])
    await done()
  })

  it('switch OFF shows a below-bar student greyed with the reason', async () => {
    const { el, done } = await render('college-c-mnnit')
    expect(el.querySelector('tr[data-id="cd-vikram"]')).toBeNull()
    await click(el.querySelector('button[role=switch][aria-label="Match my job"]'))
    const row = el.querySelector('tr[data-id="cd-vikram"]') as HTMLElement
    expect(row).toBeTruthy()
    expect(row.dataset.fits).toBe('false')
    expect(row.textContent).toContain('CGPA 7.10 is below 7.5')
    await done()
  })

  it('bulk shortlist of one passing and one not-ready student says how many were skipped', async () => {
    const { el, done } = await render('college-c-mnnit')
    await click(el.querySelector('input[data-select="cd-arjun"]'))
    await click(el.querySelector('input[data-select="cd-kabir"]'))
    const bar = document.querySelector('[data-bulkbar]')!
    expect(bar.textContent).toContain('2 selected')
    await click(btn(bar, 'Shortlist 2'))
    expect(document.body.textContent).toContain('1 shortlisted, 1 skipped (below your bar)')
    // Arjun is now shortlisted, so his name is unmasked
    expect(el.querySelector('tr[data-id="cd-arjun"]')?.textContent).toContain('Arjun Mishra')
    await done()
  })

  it('names stay masked until shortlisted', async () => {
    const { el, done } = await render('college-c-mnnit')
    expect(el.querySelector('tr[data-id="cd-arjun"]')?.textContent).not.toContain('Arjun Mishra')
    expect(el.querySelector('tr[data-id="cd-rohan"]')?.textContent).toContain('Rohan Kulkarni')
    await done()
  })

  it('a college with zero fits shows "Nobody here fits" and Show everyone turns the switch off', async () => {
    const s = seedState()
    s.activeRoleId = 'role-ai'
    // make every JSS student miss the AI bar, then check with matchScore
    for (const p of s.pool) if (p.collegeId === 'c-jss') p.cgpa = 6.5
    const ai = s.roles.find(r => r.id === 'role-ai')!
    expect(s.pool.filter(p => p.collegeId === 'c-jss').some(p => matchScore(p, ai).fits)).toBe(false)
    const { el, done } = await render('college-c-jss', s)
    expect(el.textContent).toContain('Nobody here fits')
    expect(el.querySelectorAll('tr[data-id]').length).toBe(0)
    await click(btn(el, 'Show everyone'))
    expect(el.querySelector('button[role=switch][aria-label="Match my job"]')?.getAttribute('aria-checked')).toBe('false')
    expect(el.querySelectorAll('tr[data-id]').length).toBeGreaterThan(0)
    await done()
  })

  it('a stage filter from the address narrows the table', async () => {
    const { el, done } = await render('college-c-mnnit~shortlisted')
    const rows = [...el.querySelectorAll('tr[data-id]')] as HTMLElement[]
    expect(rows.map(r => r.dataset.id).sort()).toEqual(['cd-priya', 'cd-rohan'])
    await done()
  })

  it('row Actions menu: only the next step is enabled and grey ones say why', async () => {
    const { el, errs, done } = await render('college-c-mnnit')
    await click(el.querySelector('tr[data-id="cd-arjun"] button[aria-haspopup="menu"]'))
    const menu = document.querySelector('[role=menu]')!
    const item = (l: string) => [...menu.querySelectorAll('button[role=menuitem]')].find(b => b.textContent?.startsWith(l)) as HTMLButtonElement
    expect(item('Shortlist').disabled).toBe(false)
    expect(item('Extend offer').disabled).toBe(true)
    expect(item('Extend offer').title).toContain('Ready for offer')
    await click(item('Shortlist'))
    expect(document.querySelector('[role=menu]')).toBeNull()
    expect(el.querySelector('tr[data-id="cd-arjun"]')?.textContent).toContain('Arjun Mishra')
    // pool student: invite to apply
    const poolRow = el.querySelector('tr[data-id^="p-mnnit"]') as HTMLElement
    await click(btn(poolRow, 'Invite to apply'))
    expect(el.querySelector(`tr[data-id="${poolRow.dataset.id}"]`)?.textContent).toContain('Invited to apply')
    // export never throws, even where downloads are not supported
    await click(btn(el, 'Export CSV'))
    expect(errs).toEqual([])
    await done()
  })

  it('Interviews view lists booked slots for this college', async () => {
    const { el, done } = await render('college-c-mnnit')
    await click(btn(el, 'Interviews'))
    expect(el.querySelectorAll('[data-slot]').length).toBeGreaterThan(3)
    expect(el.textContent).toContain('Join call')
    await done()
  })
})

describe('Drive details (2.11)', () => {
  it('pending drive: TPO accepts in the demo and the drive goes live', async () => {
    const { el, done } = await render('drive-drv-bit-ai')
    expect(el.querySelector('h1')?.textContent).toContain('BIT Mesra')
    expect(el.textContent).toContain('Pending approval')
    await click(btn(el, /TPO accepts/))
    expect(el.textContent).toContain('TPO approved')
    expect(btn(el, /TPO accepts/)).toBeUndefined()
    await done()
  })
  it('Open students goes to the college page', async () => {
    const { el, done } = await render('drive-drv-mnnit-sde1')
    await click(btn(el, /Open students/))
    expect(window.location.hash).toBe('#college-c-mnnit')
    await done()
  })
})
