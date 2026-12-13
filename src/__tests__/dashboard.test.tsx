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
beforeEach(() => { try { localStorage.clear(); localStorage.setItem('campusos-tour-seen', '1') } catch { /* */ } })

async function render(hash: string, state?: State) {
  if (state) localStorage.setItem('campusos-recruiter-3.0', JSON.stringify(state))
  window.location.hash = hash
  const el = document.createElement('div'); document.body.appendChild(el)
  const errs: unknown[] = []
  const orig = console.error; console.error = (...a: unknown[]) => { errs.push(a) }
  const root = createRoot(el)
  await act(async () => { root.render(<StoreProvider><App /></StoreProvider>) })
  return { el, errs, done: async () => { console.error = orig; await act(async () => { root.unmount() }); el.remove() } }
}

const stageCounts = (el: HTMLElement) =>
  [...el.querySelectorAll('[data-testid="progress"] [data-stage]')].map(x => `${x.getAttribute('data-stage')}:${x.querySelector('[data-count]')?.textContent}`)

describe('Dashboard Overview', () => {
  it('the next-step card has exactly one primary button', async () => {
    const { el, errs, done } = await render('dashboard')
    const card = el.querySelector('[data-testid="next-step"]')
    expect(card).toBeTruthy()
    const buttons = card!.querySelectorAll('button')
    expect(buttons.length).toBe(1)
    expect(buttons[0].className).toContain('bg-blue-600')
    expect(buttons[0].textContent!.length).toBeGreaterThan(3)
    expect(errs).toEqual([])
    await done()
  })

  it('header shows title, Verified Partner, Sync and Post New Role', async () => {
    const { el, done } = await render('dashboard')
    expect(el.querySelector('h1')?.textContent).toContain('Dashboard Overview')
    const main = el.textContent ?? ''
    expect(main).toContain('Verified Partner')
    expect(main).toContain('Campus hiring for Batch 2026')
    const post = [...el.querySelectorAll('button')].find(b => b.textContent?.includes('Post New Role'))!
    await act(async () => { post.click() })
    expect(window.location.hash).toBe('#roles')
    await done()
  })

  it('switching the job picker from SDE-1 to the AI role changes the progress bar', async () => {
    const { el, errs, done } = await render('dashboard')
    const before = stageCounts(el)
    expect(before.length).toBe(5)
    const sel = el.querySelector('select[aria-label="Job picker"]') as HTMLSelectElement
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!
      setter.call(sel, 'role-ai')
      sel.dispatchEvent(new Event('change', { bubbles: true }))
    })
    const after = stageCounts(el)
    expect(after.length).toBe(5)
    expect(after).not.toEqual(before)
    expect(errs).toEqual([])
    await done()
  })

  it('a saved AI-role pick shows different counts than SDE-1', async () => {
    const a = await render('dashboard', { ...seedState(), activeRoleId: 'role-sde1' })
    const sde = stageCounts(a.el); await a.done()
    const b = await render('dashboard', { ...seedState(), activeRoleId: 'role-ai' })
    const ai = stageCounts(b.el); await b.done()
    expect(ai).not.toEqual(sde)
  })

  it("'All jobs' renders without crashing", async () => {
    const { el, errs, done } = await render('dashboard', { ...seedState(), activeRoleId: 'all' })
    expect(el.querySelector('h1')?.textContent).toContain('Dashboard Overview')
    expect(stageCounts(el).length).toBe(5)
    expect(el.querySelector('[data-testid="next-step"] button')).toBeTruthy()
    expect(errs).toEqual([])
    await done()
  })

  it('live drives table has at most 5 rows and a View all drives link', async () => {
    const { el, done } = await render('dashboard', { ...seedState(), activeRoleId: 'all' })
    const rows = el.querySelectorAll('[data-testid="live-drives"] tbody tr')
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.length).toBeLessThanOrEqual(5)
    expect(el.querySelector('[data-testid="live-drives"]')?.textContent).toContain('View all drives')
    await done()
  })

  it('setup checklist hides at 4 of 4 and shows when a step is open', async () => {
    const a = await render('dashboard')
    expect(a.el.querySelector('[data-testid="setup"]')).toBeNull(); await a.done()
    const b = await render('dashboard', { ...seedState(), drives: [] })
    expect(b.el.querySelector('[data-testid="setup"]')?.textContent).toContain('Invite colleges')
    await b.done()
  })

  it('recent activity lists at most 10 events', async () => {
    const { el, done } = await render('dashboard')
    const items = el.querySelectorAll('[data-testid="activity"] li')
    expect(items.length).toBeGreaterThan(0)
    expect(items.length).toBeLessThanOrEqual(10)
    await done()
  })

  it('export hired roster and merge magic link work without errors', async () => {
    const { el, errs, done } = await render('dashboard')
    const btn = (txt: string) => [...document.querySelectorAll('button')].find(b => b.textContent?.includes(txt)) as HTMLButtonElement
    await act(async () => { btn('Export hired roster CSV').click() })
    await act(async () => { btn('Merge college magic link').click() })
    const input = document.querySelector('[role=dialog] input') as HTMLInputElement
    expect(btn('Merge link').disabled).toBe(true)
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'https://campusos-demo.ac.in/join/abc123')
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
    const before = el.querySelectorAll('[data-testid="live-drives"] tbody tr').length
    await act(async () => { btn('Merge link').click() })
    expect(document.querySelector('[role=dialog]')).toBeNull()
    expect(el.querySelectorAll('[data-testid="live-drives"] tbody tr').length).toBe(Math.min(5, before + 1))
    expect(errs).toEqual([])
    await done()
  })
})
