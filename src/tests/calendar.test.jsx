import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, within, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from '../App.jsx'
import AppProviders from '../AppProviders.jsx'
import { layoutDay, buildCalendarItems, addDays, startOfDay, toDateInput } from '../features/calendar/calendarModel.js'
import { initialEvents } from '../data/sampleData.js'
import { datasets } from '../data/clubDatasets.js'

function show(path, scenario) {
  return render(<MemoryRouter initialEntries={[path]}><AppProviders initialScenario={scenario}><App /></AppProviders></MemoryRouter>)
}
beforeEach(() => { try { sessionStorage.clear() } catch { /* ignore */ } })
const at = (h, m = 0) => { const d = new Date(); d.setHours(h, m, 0, 0); return d }
const it_ = (id, s, e) => ({ id, start: s, end: e })

describe('overlap layout', () => {
  it('puts overlapping items side by side and leaves others full width', () => {
    const out = layoutDay([it_('a', at(9), at(11)), it_('b', at(10), at(12)), it_('c', at(14), at(15))])
    const by = Object.fromEntries(out.map((o) => [o.item.id, o]))
    expect(by.a.cols).toBe(2); expect(by.b.cols).toBe(2); expect(by.a.col).not.toBe(by.b.col)
    expect(by.c.cols).toBe(1)
  })
})

describe('what each person may see', () => {
  const clubState = Object.fromEntries(Object.entries(datasets).map(([id, d]) => [id, { tasks: d.tasks, meetings: d.meetings, resources: d.resources }]))
  const build = (roles, user) => buildCalendarItems({ scope: ['e-cell', 'design-club'], events: initialEvents, clubState, user, roleIn: (id) => roles[id] || null, registeredIds: new Set() })
  it('public visitors only get published public events', () => {
    const items = build({}, null)
    expect(items.length).toBeGreaterThan(0)
    expect(items.every((i) => i.kind === 'event' && !i.extra.draft && !i.extra.membersOnly)).toBe(true)
  })
  it('a member of one club gets that club’s meetings but never another club’s', () => {
    const items = build({ 'e-cell': 'member' }, { id: 'u-swara' })
    expect(items.some((i) => i.kind === 'meeting' && i.clubId === 'e-cell')).toBe(true)
    expect(items.some((i) => i.kind === 'meeting' && i.clubId === 'design-club')).toBe(false)
    expect(items.some((i) => i.extra.draft)).toBe(false)
  })
  it('a lead also sees draft events for their own club only', () => {
    const items = build({ 'e-cell': 'lead' }, { id: 'u-arjun' })
    expect(items.some((i) => i.extra.draft && i.clubId === 'e-cell')).toBe(true)
    expect(items.some((i) => i.extra.draft && i.clubId === 'design-club')).toBe(false)
  })
})

describe('calendar page', () => {
  it('lead can create; member cannot', () => {
    show('/club/e-cell/calendar', 'lead')
    expect(screen.getByRole('button', { name: 'Create' })).toBeTruthy()
  })
  it('member has no Create button', () => {
    show('/club/e-cell/calendar', 'member')
    expect(screen.queryByRole('button', { name: 'Create' })).toBeNull()
  })
  it('switches between Day, Week, Month and Agenda', () => {
    show('/club/e-cell/calendar', 'lead')
    for (const name of ['Day', 'Month', 'Agenda', 'Week']) {
      fireEvent.click(screen.getByRole('button', { name, exact: true }))
      expect(screen.getByRole('button', { name, exact: true }).getAttribute('aria-pressed')).toBe('true')
    }
  })
  it('previous and next change the heading, Today brings it back', () => {
    show('/club/e-cell/calendar', 'lead')
    const title = () => screen.getByRole('heading', { level: 2, name: /20|\d{4}/ }).textContent
    const first = title()
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(title()).not.toBe(first)
    fireEvent.click(screen.getByRole('button', { name: 'Today' }))
    expect(title()).toBe(first)
  })
  it('a category toggle hides those items', () => {
    show('/club/e-cell/calendar', 'lead')
    fireEvent.click(screen.getByRole('button', { name: 'Agenda', exact: true }))
    expect(screen.getAllByText(/Confirm speaker travel/).length).toBeGreaterThan(0)
    fireEvent.click(screen.getByLabelText('Tasks'))
    expect(screen.queryByText(/Confirm speaker travel/)).toBeNull()
  })
  it('search narrows the agenda', () => {
    show('/club/e-cell/calendar', 'lead')
    fireEvent.click(screen.getByRole('button', { name: 'Agenda', exact: true }))
    fireEvent.change(screen.getByLabelText('Search calendar'), { target: { value: 'planning meeting' } })
    expect(screen.getAllByText(/Pitch Night planning meeting/).length).toBeGreaterThan(0)
    expect(screen.queryByText(/Confirm speaker travel/)).toBeNull()
  })
  it('clicking an item opens its details', () => {
    show('/club/e-cell/calendar', 'lead')
    fireEvent.click(screen.getByRole('button', { name: 'Agenda', exact: true }))
    fireEvent.click(screen.getAllByText(/E-Cell core team meeting/)[0])
    const sheet = screen.getByLabelText('Event details')
    expect(within(sheet).getByText('E-Cell core team meeting')).toBeTruthy()
    expect(within(sheet).getByRole('button', { name: 'Edit' })).toBeTruthy()
  })
  it('members see details but no edit or delete', () => {
    show('/club/e-cell/calendar', 'member')
    fireEvent.click(screen.getByRole('button', { name: 'Agenda', exact: true }))
    fireEvent.click(screen.getAllByText(/E-Cell core team meeting/)[0])
    const sheet = screen.getByLabelText('Event details')
    expect(within(sheet).queryByRole('button', { name: 'Edit' })).toBeNull()
    expect(within(sheet).queryByRole('button', { name: 'Delete' })).toBeNull()
  })
  it('a lead can create a meeting and then delete it', () => {
    show('/club/e-cell/calendar', 'lead')
    fireEvent.click(screen.getByRole('button', { name: 'Create' }))
    const dlg = screen.getByRole('dialog')
    fireEvent.click(within(dlg).getByRole('button', { name: 'Meeting' }))
    fireEvent.change(within(dlg).getByLabelText('Title'), { target: { value: 'Brand review sync' } })
    fireEvent.change(within(dlg).getByLabelText('Date'), { target: { value: toDateInput(addDays(startOfDay(new Date()), 2)) } })
    fireEvent.change(within(dlg).getByLabelText('Start'), { target: { value: '10:00' } })
    fireEvent.change(within(dlg).getByLabelText('End'), { target: { value: '11:00' } })
    fireEvent.click(within(dlg).getByRole('button', { name: 'Create' }))
    fireEvent.click(screen.getByRole('button', { name: 'Agenda', exact: true }))
    fireEvent.click(screen.getAllByText('Brand review sync')[0])
    const sheet = screen.getByLabelText('Event details')
    fireEvent.click(within(sheet).getByRole('button', { name: 'Delete' }))
    fireEvent.click(within(sheet).getByRole('button', { name: 'Confirm delete' }))
    expect(screen.queryByText('Brand review sync')).toBeNull()
  })
  it('rejects an end time before the start time', () => {
    show('/club/e-cell/calendar', 'lead')
    fireEvent.click(screen.getByRole('button', { name: 'Create' }))
    const dlg = screen.getByRole('dialog')
    fireEvent.change(within(dlg).getByLabelText('Title'), { target: { value: 'Bad times' } })
    fireEvent.change(within(dlg).getByLabelText('Start'), { target: { value: '11:00' } })
    fireEvent.change(within(dlg).getByLabelText('End'), { target: { value: '10:00' } })
    fireEvent.click(within(dlg).getByRole('button', { name: 'Create' }))
    expect(within(dlg).getByRole('alert').textContent).toMatch(/end time/i)
  })
  it('college calendar is public and shows no create button', () => {
    show('/calendar', 'signed-out')
    expect(screen.getByRole('button', { name: 'Week', exact: true })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Create' })).toBeNull()
  })
  it('college calendar lets a lead create only for clubs they lead', () => {
    show('/calendar', 'multi')
    fireEvent.click(screen.getByRole('button', { name: 'Create' }))
    const dlg = screen.getByRole('dialog')
    expect(within(dlg).queryByLabelText('Club')).toBeNull() // only Design Club is led, so no choice to make
  })
})
