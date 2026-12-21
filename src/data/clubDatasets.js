// DEVELOPMENT SAMPLE DATA ONLY. Not real club data.
// Each club has its own private dataset, shaped like the future database tables, so nothing
// can leak between clubs. A seeded generator keeps the numbers identical on every refresh.
const at = (days, hour = 12, minute = 0) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  d.setHours(hour, minute, 0, 0)
  return d
}
function seeded(seed) {
  let state = seed
  return () => { state = (state * 1664525 + 1013904223) % 4294967296; return state / 4294967296 }
}

function buildDataset({ id, seed, names, departments, userIds, leadNames, inactive, taskTitles, resources, invitations, meetings, activity, profile }) {
  const random = seeded(seed)
  const members = names.map((name, i) => ({
    id: `${id}-m${i + 1}`,
    userId: userIds[name] || null, // links a roster entry to a sign-in account
    name,
    department: departments[i % departments.length],
    role: leadNames.includes(name) ? 'Club Lead' : 'Member',
    status: inactive.includes(i) ? 'Inactive' : 'Active', // membership status, separate from attendance
    joined: at(-(60 + ((i * 29) % 300))),
  }))
  const sessions = Array.from({ length: 8 }, (_, i) => ({ id: `${id}-s${i + 1}`, date: at(-(7 - i) * 7) }))
  const attendanceRecords = [] // one record per member who was present; absent = no record
  members.forEach((member, i) => {
    const reliability = (0.35 + ((i * 37) % 65) / 100) * (inactive.includes(i) ? 0.5 : 1)
    sessions.forEach((session) => { if (random() < reliability) attendanceRecords.push({ sessionId: session.id, memberId: member.id }) })
  })
  const tasks = []
  Object.entries(taskTitles).forEach(([department, titles]) => {
    const deptMembers = members.filter((m) => m.department === department)
    titles.forEach((title, index) => {
      const departmentWide = titles.length > 1 && index === titles.length - 1 // last task per department is department-wide
      const forced = index === 0 ? deptMembers.find((m) => m.userId) : null // so sample accounts always have a task
      tasks.push({
        id: `${id}-t${tasks.length + 1}`, title, department,
        assigneeId: departmentWide ? null : (forced || deptMembers[Math.floor(random() * deptMembers.length)]).id,
        done: random() < 0.55, due: at(Math.floor(random() * 20) - 6),
        priority: ['High', 'Medium', 'Low'][Math.floor(random() * 3)],
      })
    })
  })
  return { id, members, departments, sessions, attendanceRecords, tasks, resources, invitations, meetings, activity, profile, threshold: 75 }
}

const eCell = buildDataset({
  id: 'e-cell', seed: 2026,
  names: ['Arjun Mehta', 'Riya Sharma', 'Ananya Iyer', 'Kabir Singh', 'Zara Khan', 'Meera Joshi', 'Rohan Patil', 'Isha Deshmukh',
    'Aditya Kulkarni', 'Neha Pawar', 'Vedant Jadhav', 'Sanika More', 'Om Bhosale', 'Tanvi Shinde', 'Yash Gaikwad', 'Pooja Naik',
    'Harsh Thakur', 'Dhruv Rao', 'Kavya Nair', 'Siddharth Menon', 'Aarav Gupta', 'Mira Kapoor', 'Nikhil Desai', 'Swara Kulkarni'],
  departments: ['Events', 'Marketing', 'Operations', 'Design', 'Tech'],
  userIds: { 'Arjun Mehta': 'u-arjun', 'Swara Kulkarni': 'u-swara' },
  leadNames: ['Arjun Mehta'], inactive: [5, 11, 20],
  taskTitles: {
    Events: ['Book Main Auditorium AV support', 'Finalise judging panel shortlist', 'Confirm speaker travel', 'Print entry passes'],
    Marketing: ['Draft sponsor outreach email', 'Design Pitch Night social posts', 'Schedule campus announcements', 'Collect sponsor logos'],
    Operations: ['Update Pitch Night run sheet', 'Arrange volunteer roster', 'Book seminar hall', 'Order refreshments'],
    Design: ['Poster for Pitch Night', 'Stage backdrop artwork', 'Certificate template'],
    Tech: ['Set up registration form', 'Test QR check-in', 'Build results page'],
  },
  resources: [
    { id: 'ec-r0', title: 'E-Cell handbook: how we work', kind: 'File', url: '', by: 'Arjun Mehta', added: at(-40), folder: 'Start here', pinned: true },
    { id: 'ec-r00', title: 'New member checklist', kind: 'File', url: '', by: 'Arjun Mehta', added: at(-40), folder: 'Start here', pinned: true },
    { id: 'ec-r1', title: 'Pitch Night 2026: Run Sheet', kind: 'File', url: '', by: 'Kabir Singh', added: at(-1), folder: 'Events' },
    { id: 'ec-r2', title: 'Sponsor Outreach Template', kind: 'File', url: '', by: 'Arjun Mehta', added: at(-4), folder: 'Operations' },
    { id: 'ec-r3', title: 'Founders’ Fireside: Speaker Brief', kind: 'File', url: '', by: 'Ananya Iyer', added: at(-12), folder: 'Events' },
    { id: 'ec-r4', title: 'Past Pitch Decks', kind: 'Folder', url: '', by: 'Ananya Iyer', added: at(-30), folder: 'Archive' },
  ],
  invitations: [
    { id: 'ec-i1', email: 'rohit.sawant@example.edu', role: 'Member', department: 'Tech', status: 'Pending', sent: at(-2), expires: at(5) },
    { id: 'ec-i2', email: 'priya.nair@example.edu', role: 'Member', department: 'Design', status: 'Pending', sent: at(-6), expires: at(1) },
    { id: 'ec-i3', email: 'karan.shah@example.edu', role: 'Department Lead', department: 'Events', status: 'Accepted', sent: at(-10), expires: at(-3) },
    { id: 'ec-i4', email: 'sneha.rao@example.edu', role: 'Member', department: 'Marketing', status: 'Pending', sent: at(-12), expires: at(-5) },
  ],
  meetings: [
    { id: 'ec-mt1', title: 'E-Cell core team meeting', date: at(1, 17) },
    { id: 'ec-mt2', title: 'Pitch Night planning meeting', date: at(8, 17) },
  ],
  activity: [
    { id: 'ec-a1', text: 'Ananya Iyer published the event Startup Pitch Night 2026', when: '2h ago' },
    { id: 'ec-a2', text: 'Arjun Mehta assigned “Poster for Pitch Night” to Swara Kulkarni', when: '4h ago' },
    { id: 'ec-a3', text: 'Kabir Singh added the resource Pitch Night 2026: Run Sheet', when: 'Yesterday' },
  ],
  profile: { name: 'E-Cell', description: 'Helping student founders go from idea to first customer.',
    about: 'E-Cell runs the campus startup ecosystem: speaker sessions, the annual Pitch Night, founder mentorship and an incubation track for student ventures.',
    advisor: 'Prof. Sameer Kulkarni', meets: 'Fridays, 5:00 PM' },
})

const designClub = buildDataset({
  id: 'design-club', seed: 7,
  names: ['Swara Kulkarni', 'Meera Joshi', 'Zara Khan', 'Neil Dsouza', 'Ritika Bose', 'Aman Verma', 'Pallavi Rane', 'Jay Sheth',
    'Sana Qureshi', 'Tushar Kale', 'Diya Menon', 'Kunal Joshi', 'Ishaan Roy', 'Anjali Pillai'],
  departments: ['UX', 'Visual', 'Research'],
  userIds: { 'Swara Kulkarni': 'u-swara' },
  leadNames: ['Swara Kulkarni'], inactive: [9],
  taskTitles: {
    UX: ['Run usability test round', 'Update onboarding flow', 'Prototype the registration screens'],
    Visual: ['Poster for Brand Identity Teardown', 'Refresh the club brand kit', 'Workshop slides'],
    Research: ['Competitor audit', 'Interview synthesis'],
  },
  resources: [
    { id: 'dc-r0', title: 'Design Club handbook', kind: 'File', url: '', by: 'Swara Kulkarni', added: at(-45), folder: 'Start here', pinned: true },
    { id: 'dc-r1', title: 'Workshop Starter Files', kind: 'Folder', url: '', by: 'Zara Khan', added: at(0), folder: 'Workshops' },
    { id: 'dc-r2', title: 'Brand Guidelines', kind: 'File', url: '', by: 'Meera Joshi', added: at(-9), folder: 'Brand' },
    { id: 'dc-r3', title: 'Portfolio Review Checklist', kind: 'File', url: '', by: 'Zara Khan', added: at(-15), folder: 'Workshops' },
  ],
  invitations: [
    { id: 'dc-i1', email: 'aditi.rao@example.edu', role: 'Member', department: 'UX', status: 'Pending', sent: at(-1), expires: at(6) },
    { id: 'dc-i2', email: 'rahul.jain@example.edu', role: 'Member', department: 'Visual', status: 'Accepted', sent: at(-9), expires: at(-2) },
  ],
  meetings: [{ id: 'dc-mt1', title: 'Design Club weekly sync', date: at(6, 16) }],
  activity: [
    { id: 'dc-a1', text: 'Zara Khan uploaded Workshop Starter Files', when: '5h ago' },
    { id: 'dc-a2', text: 'Meera Joshi published the event Brand Identity Teardown', when: 'Yesterday' },
    { id: 'dc-a3', text: 'Ritika Bose completed “Run usability test round”', when: '2 days ago' },
  ],
  profile: { name: 'Design Club', description: 'A studio for product, visual and interaction designers.',
    about: 'Design Club hosts workshops, portfolio reviews and design sprints, and gives members real briefs to work on with other clubs.',
    advisor: 'Prof. Anita Deshpande', meets: 'Wednesdays, 4:00 PM' },
})

export const datasets = { 'e-cell': eCell, 'design-club': designClub }
export const getDataset = (clubId) => datasets[clubId] || null // clubs without a workspace return null
