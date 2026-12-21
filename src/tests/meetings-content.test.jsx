import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, within, fireEvent, act } from '@testing-library/react'
import { MemoryRouter, useNavigate } from 'react-router-dom'
import App from '../App.jsx'
import AppProviders from '../AppProviders.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { useContentActions, useEventsStore, attendanceState, canStartAttendance } from '../features/clubs/ClubStore.jsx'
import FeaturedEvents from '../features/events/FeaturedEvents.jsx'
import { coverGeometry, validateImageFile, eventThumbSrc, eventCoverSrc } from '../features/content/imageSpecs.js'
import { allClubs } from '../data/sampleData.js'

let switchTo, go
function Switcher() { const { setScenario } = useAuth(); switchTo = setScenario; go = useNavigate(); return null }
const show = (path, scenario) => render(
  <MemoryRouter initialEntries={[path]}><AppProviders initialScenario={scenario}><Switcher /><App /></AppProviders></MemoryRouter>,
)
const sidebar = () => within(screen.getByRole('navigation', { name: 'Your clubs' }))
beforeEach(() => { try { sessionStorage.clear(); localStorage.clear() } catch { /* ignore */ } })

const inAnHour = () => { const d = new Date(Date.now() + 3600000); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}` }

function scheduleMeeting(title = 'Test sync') {
  fireEvent.click(screen.getByRole('button', { name: 'Schedule meeting' }))
  const form = screen.getByRole('form', { name: 'Schedule a meeting' })
  fireEvent.change(within(form).getByLabelText('Title'), { target: { value: title } })
  fireEvent.change(within(form).getByLabelText('Date and time'), { target: { value: inAnHour() } })
  fireEvent.click(within(form).getByRole('button', { name: 'Schedule meeting' }))
}

describe('meetings and attendance are separate', () => {
  it('attendance page no longer schedules meetings', () => {
    show('/club/e-cell/attendance', 'lead')
    expect(screen.queryByRole('button', { name: 'Schedule meeting' })).toBeNull()
    expect(screen.queryByText('Upcoming meetings')).toBeNull()
    expect(screen.getByRole('heading', { name: 'Meeting-wise report' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Go to Meetings' })).toBeTruthy()
  })
  it('lead schedules a meeting and sees it in Upcoming; the sidebar has Meetings', () => {
    show('/club/e-cell/meetings', 'lead')
    expect(sidebar().getByRole('link', { name: 'Meetings' })).toBeTruthy()
    scheduleMeeting('Budget review')
    expect(screen.getAllByText(/Budget review/).length).toBeGreaterThan(1)
    expect(screen.getByRole('status').textContent).toMatch(/scheduled/)
  })
  it('member can view meetings but not schedule', () => {
    show('/club/e-cell/meetings', 'member')
    expect(screen.queryByRole('button', { name: 'Schedule meeting' })).toBeNull()
    expect(screen.getByText('E-Cell core team meeting')).toBeTruthy()
  })
  it('lead starts attendance; a member checks in; duplicates, wrong codes and outsiders are refused', async () => {
    show('/club/e-cell/meetings', 'lead')
    scheduleMeeting('Check-in test')
    fireEvent.click(screen.getByRole('link', { name: /Check-in test/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Start attendance' }))
    expect(await screen.findByAltText('Check-in QR code')).toBeTruthy()
    const href = screen.getByRole('link', { name: 'Open check-in link' }).getAttribute('href')
    expect(href).toMatch(/^\/checkin\/e-cell\/.+\/[0-9a-f]{24}$/)

    // a wrong code is refused
    act(() => switchTo('member'))
    act(() => go(href.slice(0, -4) + 'ffff'))
    fireEvent.click(screen.getByRole('button', { name: 'Check me in' }))
    expect(screen.getByRole('alert').textContent).toMatch(/isn’t valid/)

    // the right code works once
    act(() => go(href))
    fireEvent.click(screen.getByRole('button', { name: 'Check me in' }))
    expect(screen.getByRole('status').textContent).toMatch(/checked in/)

    // a second scan (a fresh page load) is a duplicate
    act(() => go('/events')); act(() => go(href))
    fireEvent.click(screen.getByRole('button', { name: 'Check me in' }))
    expect(screen.getByRole('alert').textContent).toMatch(/already checked in/)

    // a signed-in student who isn't in the club is refused
    act(() => switchTo('student'))
    act(() => go('/events')); act(() => go(href))
    fireEvent.click(screen.getByRole('button', { name: 'Check me in' }))
    expect(screen.getByRole('alert').textContent).toMatch(/aren’t a member/)
  })
  it('the lead sees the member as present on the meeting, and it lands in the attendance records', async () => {
    show('/club/e-cell/meetings', 'lead')
    scheduleMeeting('Records test')
    fireEvent.click(screen.getByRole('link', { name: /Records test/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Start attendance' }))
    const href = screen.getByRole('link', { name: 'Open check-in link' }).getAttribute('href')
    act(() => switchTo('member')); act(() => go(href))
    fireEvent.click(screen.getByRole('button', { name: 'Check me in' }))
    act(() => switchTo('lead')); act(() => go('/club/e-cell/meetings'))
    fireEvent.click(screen.getByRole('link', { name: /Records test/ }))
    expect(screen.getByText(/1 of \d+ present/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Close attendance now' }))
    act(() => go('/club/e-cell/attendance'))
    expect(screen.getByText('Records test')).toBeTruthy()
  })
})

describe('attendance rules', () => {
  const meeting = (hours, extra = {}) => ({ id: 'm', date: new Date(Date.now() + hours * 3600000), status: 'scheduled', ...extra })
  it('can start from a day before until a day after, never when cancelled', () => {
    expect(canStartAttendance(meeting(2)).ok).toBe(true)
    expect(canStartAttendance(meeting(-3)).ok).toBe(true)
    expect(canStartAttendance(meeting(72)).ok).toBe(false)
    expect(canStartAttendance(meeting(-72)).ok).toBe(false)
    expect(canStartAttendance(meeting(1, { status: 'cancelled' })).ok).toBe(false)
  })
  it('a session expires on time', () => {
    const open = { attendance: { status: 'open', expiresAt: new Date(Date.now() + 60000) } }
    expect(attendanceState(open)).toBe('open')
    expect(attendanceState({ attendance: { status: 'open', expiresAt: new Date(Date.now() - 1000) } })).toBe('closed')
    expect(attendanceState({ attendance: { status: 'closed', expiresAt: new Date(Date.now() + 60000) } })).toBe('closed')
    expect(attendanceState({ attendance: null })).toBe('none')
  })
})

// ---- content permissions ----
let probe
function Probe() {
  const actions = useContentActions('e-cell')
  const { events } = useEventsStore()
  probe = { actions, events }
  return null
}
const showProbe = (scenario) => render(<MemoryRouter><AppProviders initialScenario={scenario}><Probe /></AppProviders></MemoryRouter>)
const PIC = 'data:image/jpeg;base64,AAAA'
const ecellEvents = () => probe.events.filter((e) => e.clubId === 'e-cell')

describe('content permissions are enforced by the store, not just hidden buttons', () => {
  it('lead can change the workspace cover and any event image; other events are untouched', () => {
    showProbe('lead')
    const [first, second] = ecellEvents()
    let r; act(() => { r = probe.actions.setClubBranding({ cover: PIC }) }); expect(r.ok).toBe(true)
    act(() => { r = probe.actions.setEventVisual(first.id, { cover: PIC }) }); expect(r.ok).toBe(true)
    expect(ecellEvents().find((e) => e.id === first.id).coverUpload).toBe(PIC)
    expect(ecellEvents().find((e) => e.id === second.id).coverUpload || null).toBeNull()
    expect(JSON.parse(localStorage.getItem('relay.content.v1')).clubs['e-cell'].cover).toBe(PIC) // workspace cover stored separately
  })
  it('a plain member can change nothing', () => {
    showProbe('member')
    let r; act(() => { r = probe.actions.setClubBranding({ cover: PIC }) }); expect(r.ok).toBe(false)
    act(() => { r = probe.actions.setEventVisual(ecellEvents()[0].id, { cover: PIC }) }); expect(r.ok).toBe(false)
    act(() => { r = probe.actions.grant('x', 'branding') }); expect(r.ok).toBe(false)
  })
})

describe('content & branding page by role', () => {
  it('lead sees everything including permissions', () => {
    show('/club/e-cell/content', 'lead')
    expect(screen.getByRole('heading', { name: 'Club identity' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Workspace appearance' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Event visuals' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Content permissions' })).toBeTruthy()
    expect(sidebar().getByRole('link', { name: 'Content & Branding' })).toBeTruthy()
  })
  it('a member without a grant has no menu item and is told they lack access', () => {
    show('/club/e-cell/content', 'member')
    expect(sidebar().queryByRole('link', { name: 'Content & Branding' })).toBeNull()
    expect(screen.getByText(/don’t have access to edit/)).toBeTruthy()
  })
  it('lead grants branding to a member, who then sees branding but not permissions or other leads’ tools', () => {
    show('/club/e-cell/content', 'lead')
    const form = screen.getByRole('form', { name: 'Grant access' })
    const select = within(form).getAllByRole('combobox')[0]
    const swara = [...select.options].find((o) => o.text === 'Swara Kulkarni')
    fireEvent.change(select, { target: { value: swara.value } })
    fireEvent.click(within(form).getByRole('button', { name: 'Grant access' }))
    expect(screen.getByText(/Access granted to Swara/)).toBeTruthy()
    act(() => switchTo('member'))
    expect(sidebar().getByRole('link', { name: 'Content & Branding' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Workspace appearance' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Content permissions' })).toBeNull()
    expect(screen.getByText(/haven’t been given access to any events/)).toBeTruthy()
  })
  it('an event manager sees only their event, and no branding or permissions', () => {
    show('/club/e-cell/content', 'lead')
    const form = screen.getByRole('form', { name: 'Grant access' })
    const [memberSel, typeSel] = within(form).getAllByRole('combobox')
    fireEvent.change(memberSel, { target: { value: [...memberSel.options].find((o) => o.text === 'Swara Kulkarni').value } })
    fireEvent.change(typeSel, { target: { value: 'event-visuals' } })
    fireEvent.click(within(form).getByLabelText('All events')) // untick, choose one
    const boxes = within(form).getAllByRole('checkbox')
    fireEvent.click(boxes[1])
    fireEvent.click(within(form).getByRole('button', { name: 'Grant access' }))
    expect(screen.getByText(/Access granted to Swara/)).toBeTruthy()
    act(() => switchTo('member'))
    expect(screen.queryByRole('heading', { name: 'Workspace appearance' })).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Club identity' })).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Content permissions' })).toBeNull()
    expect(screen.getAllByRole('button', { name: /Upload cover|Replace cover/ })).toHaveLength(1)
  })
  it('public visitors are sent to log in', () => {
    show('/club/e-cell/content', 'signed-out')
    expect(screen.queryByRole('heading', { name: 'Club identity' })).toBeNull()
  })
})

describe('event images and the public carousel', () => {
  const club = allClubs[0]
  const base = { id: 'a', title: 'Alpha', clubId: club.id, category: 'Talk', start: new Date(Date.now() + 86400000), venue: 'Hall', cover: '/images/events/none.jpg', images: [] }
  it('uses the cover by default and a thumbnail override when there is one', () => {
    expect(eventThumbSrc({ ...base })).toBe(base.cover)
    expect(eventThumbSrc({ ...base, coverUpload: 'data:cover' })).toBe('data:cover')
    expect(eventThumbSrc({ ...base, coverUpload: 'data:cover', thumbUpload: 'data:thumb' })).toBe('data:thumb')
    expect(eventCoverSrc({ ...base, coverUpload: 'data:cover', thumbUpload: 'data:thumb' })).toBe('data:cover')
  })
  it('carousel renders the thumbnail override, otherwise the updated cover', () => {
    const { container, rerender } = render(<MemoryRouter><FeaturedEvents events={[{ ...base, coverUpload: 'data:cover' }]} /></MemoryRouter>)
    expect(container.querySelector('.feat__slide img').getAttribute('src')).toBe('data:cover')
    rerender(<MemoryRouter><FeaturedEvents events={[{ ...base, coverUpload: 'data:cover', thumbUpload: 'data:thumb' }]} /></MemoryRouter>)
    expect(container.querySelector('.feat__slide img').getAttribute('src')).toBe('data:thumb')
  })
})

describe('image editor rules', () => {
  it('validates type and size', () => {
    expect(validateImageFile(new File(['x'], 'a.gif', { type: 'image/gif' }))).toMatch(/JPG, PNG or WebP/)
    expect(validateImageFile(new File([new Uint8Array(6 * 1048576)], 'a.jpg', { type: 'image/jpeg' }))).toMatch(/5 MB/)
    expect(validateImageFile(new File(['x'], 'a.png', { type: 'image/png' }))).toBe('')
  })
  it('crop never leaves the frame empty', () => {
    const g = coverGeometry({ natural: { w: 2000, h: 1000 }, frame: { w: 400, h: 200 }, zoom: 1, offset: { x: 500, y: 500 } })
    expect(g.x).toBe(0); expect(g.y).toBe(0)
    const z = coverGeometry({ natural: { w: 2000, h: 1000 }, frame: { w: 400, h: 200 }, zoom: 2, offset: { x: -9999, y: -9999 } })
    expect(z.x).toBe(400 - z.w); expect(z.y).toBe(200 - z.h)
  })
})
