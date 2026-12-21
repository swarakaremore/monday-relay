import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, within, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from '../App.jsx'
import AppProviders from '../AppProviders.jsx'

function show(path, scenario) {
  return render(<MemoryRouter initialEntries={[path]}><AppProviders initialScenario={scenario}><App /></AppProviders></MemoryRouter>)
}
beforeEach(() => { try { sessionStorage.clear() } catch { /* ignore */ } })

describe('lead dashboard', () => {
  it('shows the Action Centre with a count, severity labels and contextual actions', () => {
    show('/club/e-cell', 'lead')
    const panel = screen.getByRole('heading', { name: /Action Centre/ }).closest('section')
    expect(within(panel).getByText(/\d+ outstanding/)).toBeTruthy()
    expect(within(panel).getByText('Overdue')).toBeTruthy()
    expect(within(panel).getAllByRole('link', { name: 'Review' }).length).toBeGreaterThan(0)
  })
  it('has agenda, deadlines, quick actions and a compact calendar', () => {
    show('/club/e-cell', 'lead')
    for (const t of ['Agenda', 'Upcoming deadlines', 'Quick actions', 'Recent activity']) expect(screen.getByRole('heading', { name: t })).toBeTruthy()
    expect(screen.getByRole('link', { name: /Invite a member/ })).toBeTruthy()
  })
  it('compact calendar: clicking a date updates the day schedule; arrows change the month', () => {
    const { container } = show('/club/e-cell', 'lead')
    const cal = container.querySelector('.ccal')
    const heading = cal.querySelector('.ccal__head h3').textContent
    const days = [...cal.querySelectorAll('.ccal__day:not(.is-out)')]
    fireEvent.click(days[14])
    expect(cal.querySelector('.ccal__day-list').textContent).not.toBe('')
    expect(cal.querySelector('.is-selected')).toBe(days[14])
    fireEvent.click(within(cal).getAllByRole('button').find((b) => /next/i.test(b.getAttribute('aria-label') || '')))
    expect(cal.querySelector('.ccal__head h3').textContent).not.toBe(heading)
  })
})

describe('member dashboard', () => {
  it('uses the same layout but has no lead-only items', () => {
    show('/club/e-cell', 'member')
    expect(screen.getByRole('heading', { name: /Action Centre/ })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Agenda' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: /Invite a member/ })).toBeNull()
    expect(screen.queryByText(/awaiting publication/)).toBeNull()
    expect(screen.queryByText(/members below/)).toBeNull()
    expect(screen.getByRole('link', { name: /My tasks/ })).toBeTruthy()
  })
})
