import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, within, fireEvent } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import App from '../App.jsx'
import AppProviders from '../AppProviders.jsx'
import { buildClubCalendarItems } from '../features/calendar/calendarItems.js'
import { getDataset } from '../data/clubDatasets.js'

function Where() { const l = useLocation(); return <div data-testid="where">{l.pathname + l.search}</div> }
function show(path, scenario) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppProviders initialScenario={scenario}><App /><Where /></AppProviders>
    </MemoryRouter>,
  )
}
const where = () => screen.getByTestId('where').textContent
beforeEach(() => { try { sessionStorage.clear() } catch { /* ignore */ } })

describe('public visitor', () => {
  it('can see events and clubs without logging in', () => {
    show('/events', 'signed-out')
    expect(screen.getAllByText(/Founders/i).length).toBeGreaterThan(0)
    expect(where()).toBe('/events')
  })
  it('does not see draft events', () => {
    show('/events', 'signed-out')
    expect(screen.queryByText(/Market Research Bootcamp/i)).toBeNull()
    expect(screen.queryByText(/Portfolio Clinic/i)).toBeNull()
  })
  it('registering sends them to login with a return address', () => {
    show('/events/founders-fireside', 'signed-out')
    const link = screen.getByRole('link', { name: /log in to register/i })
    expect(link.getAttribute('href')).toBe('/login?next=%2Fevents%2Ffounders-fireside')
  })
  it('is redirected away from a club workspace', () => {
    show('/club/e-cell', 'signed-out')
    expect(where()).toContain('/login?next=')
  })
})

describe('signed-in student', () => {
  it('lands on Events from the landing page, with no club navigation', () => {
    show('/', 'student')
    expect(where()).toBe('/events')
    expect(screen.queryByText(/Manage Members/i)).toBeNull()
  })
  it('cannot open a club workspace they do not belong to', () => {
    show('/club/e-cell', 'student')
    expect(screen.getByText(/don’t have access to this club workspace/i)).toBeTruthy()
  })
})

describe('member', () => {
  it('sees member navigation but never lead pages', () => {
    show('/club/e-cell', 'member')
    const pages = screen.getByLabelText('E-Cell pages')
    expect(within(pages).getByText('Tasks')).toBeTruthy()
    expect(within(pages).queryByText('People')).toBeNull()
    expect(within(pages).queryByText('Settings')).toBeNull()
  })
  it('is blocked from lead URLs', () => {
    show('/club/e-cell/members', 'member')
    expect(screen.getByText(/This page is for club leads/i)).toBeTruthy()
  })
  it('is blocked from lead settings too', () => {
    show('/club/e-cell/settings', 'member')
    expect(screen.getByText(/This page is for club leads/i)).toBeTruthy()
  })
  it('cannot open another club', () => {
    show('/club/design-club', 'member')
    expect(screen.getByText(/don’t have access to this club workspace/i)).toBeTruthy()
  })
})

describe('lead', () => {
  it('sees management pages for their club', () => {
    show('/club/e-cell/members', 'lead')
    expect(within(screen.getByLabelText('E-Cell pages')).getByText('People')).toBeTruthy()
    expect(screen.queryByText(/This page is for club leads/i)).toBeNull()
  })
  it('has no lead powers in a club they do not belong to', () => {
    show('/club/design-club/members', 'lead')
    expect(screen.getByText(/don’t have access to this club workspace/i)).toBeTruthy()
  })
})

describe('multi-club person', () => {
  it('is only a member in E-Cell', () => {
    show('/club/e-cell/members', 'multi')
    expect(screen.getByText(/This page is for club leads/i)).toBeTruthy()
  })
  it('is a lead in Design Club', () => {
    show('/club/design-club/members', 'multi')
    expect(screen.queryByText(/This page is for club leads/i)).toBeNull()
  })
  it('switches club from the sidebar, staying on the same kind of page', () => {
    show('/club/e-cell/tasks', 'multi')
    const clubs = screen.getByRole('navigation', { name: /your clubs/i })
    fireEvent.click(within(clubs).getByRole('link', { name: /Design Club/i }))
    expect(where()).toBe('/club/design-club/tasks')
  })
})

describe('platform admin', () => {
  it('can reach /admin', () => {
    show('/admin', 'admin')
    expect(screen.queryByText(/This area is for platform admins/i)).toBeNull()
  })
  it('is closed to everyone else', () => {
    show('/admin', 'member')
    expect(screen.getByText(/This area is for platform admins/i)).toBeTruthy()
  })
})

describe('calendar data is club-scoped', () => {
  it('members never get drafts; other clubs events never leak in', () => {
    const ds = getDataset('e-cell')
    const items = buildClubCalendarItems({ clubId: 'e-cell', isLead: false, events: [
      { id: 'a', clubId: 'e-cell', title: 'A', start: '2027-01-05T10:00:00', published: true },
      { id: 'b', clubId: 'e-cell', title: 'B', start: '2027-01-06T10:00:00', published: false },
    ], tasks: ds.tasks, meetings: [], myMember: ds.members[0] })
    const titles = items.map((i) => i.title)
    expect(titles).toContain('A')
    expect(titles).not.toContain('B')
  })
})

describe('tasks', () => {
  it('member can move their own task to Done and see it leave the open list', () => {
    show('/club/e-cell/tasks', 'member')
    const selects = screen.getAllByRole('combobox').filter((el) => /Status of/.test(el.getAttribute('aria-label') || '') && !el.disabled)
    expect(selects.length).toBeGreaterThan(0)
    const before = screen.getByRole('button', { name: /^Open \(/ }).textContent
    fireEvent.change(selects[0], { target: { value: 'done' } })
    expect(screen.getByRole('button', { name: /^Open \(/ }).textContent).not.toBe(before)
  })
  it('board view shows the three statuses', () => {
    show('/club/e-cell/tasks', 'member')
    fireEvent.click(screen.getByRole('button', { name: 'Board' }))
    expect(screen.getByLabelText('To do')).toBeTruthy()
    expect(screen.getByLabelText('In progress')).toBeTruthy()
    expect(screen.getByLabelText('Done')).toBeTruthy()
  })
  it('only a lead can create tasks', () => {
    show('/club/e-cell/tasks', 'member')
    expect(screen.queryByRole('button', { name: 'New task' })).toBeNull()
  })
  it('lead sees the new-task button', () => {
    show('/club/e-cell/tasks', 'lead')
    expect(screen.getByRole('button', { name: 'New task' })).toBeTruthy()
  })
})

describe('one sidebar', () => {
  it('has Events and Clubs, and no separate My Clubs or Registrations item', () => {
    show('/events', 'member')
    const main = screen.getByRole('navigation', { name: 'Main' })
    expect(within(main).getByText('Events')).toBeTruthy()
    expect(within(main).getByText('Clubs')).toBeTruthy()
    expect(within(main).queryByText(/My Registrations/i)).toBeNull()
  })
  it('old manage URLs redirect to the merged pages', () => {
    show('/club/e-cell/manage-attendance', 'lead')
    expect(where()).toBe('/club/e-cell/attendance')
  })
})
