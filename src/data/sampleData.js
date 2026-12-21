// DEVELOPMENT SAMPLE DATA ONLY. Not real data. Replaced by database queries with the backend.
const at = (daysFromToday, hour, minute = 0) => {
  const d = new Date(); d.setDate(d.getDate() + daysFromToday); d.setHours(hour, minute, 0, 0); return d
}
const ago = (hours) => new Date(Date.now() - hours * 3600000)

export const eventCategories = ['Talk', 'Workshop', 'Competition', 'Review', 'Cultural']

// The public club directory. A person's role is NOT stored here: roles belong to the person, per club.
export const allClubs = [
  { id: 'e-cell', name: 'E-Cell', initials: 'EC', tone: '#2563eb', description: 'Helping student founders go from idea to first customer.',
    about: 'E-Cell runs the campus startup ecosystem: speaker sessions, the annual Pitch Night, founder mentorship and an incubation track for student ventures.',
    lead: 'Arjun Mehta', advisor: 'Prof. Sameer Kulkarni', meets: 'Fridays, 5:00 PM', founded: 2016, memberCount: 24 },
  { id: 'design-club', name: 'Design Club', initials: 'DC', tone: '#0f766e', description: 'A studio for product, visual and interaction designers.',
    about: 'Design Club hosts workshops, portfolio reviews and design sprints, and gives members real briefs to work on with other clubs.',
    lead: 'Swara Kulkarni', advisor: 'Prof. Anita Deshpande', meets: 'Wednesdays, 4:00 PM', founded: 2018, memberCount: 14 },
  { id: 'robotics', name: 'Robotics Society', initials: 'RS', tone: '#7c3aed', description: 'Build robots, compete and learn embedded systems.',
    about: 'The Robotics Society builds competition robots and runs the annual Robo Race.',
    lead: 'Kabir Singh', advisor: 'Prof. R. Patil', meets: 'Saturdays, 10:00 AM', founded: 2014, memberCount: 52 },
  { id: 'code-circle', name: 'Code Circle', initials: 'CC', tone: '#b45309', description: 'Peer learning for programmers of every level.',
    about: 'Code Circle runs bootcamps, hack nights and open mic evenings for the wider campus.',
    lead: 'Ananya Iyer', advisor: 'Prof. M. Joshi', meets: 'Thursdays, 5:30 PM', founded: 2019, memberCount: 80 },
].map((c) => ({ ...c, cover: `/images/clubs/${c.id}.jpg` })) // Cover photo: public/images/clubs/<club-id>.jpg. If the file is missing, a branded fallback is shown.
export const getClub = (id) => allClubs.find((c) => c.id === id)

// Poster: public/images/events/<id>.jpg. Extra carousel photos: <id>-2.jpg and <id>-3.jpg. Missing files are skipped.
const imagesFor = (id) => [`/images/events/${id}.jpg`, `/images/events/${id}-2.jpg`, `/images/events/${id}-3.jpg`]
const event = (id, fields) => ({ id, hours: 2, images: imagesFor(id), cover: imagesFor(id)[0], membersOnly: false, closingSoon: false, published: true, ...fields })

// ONE list of events for the whole app: public discovery, club management and club calendars all read it.
// registeredCount excludes the signed-in student's own registration (added on top when they register).
export const initialEvents = [
  event('founders-fireside', { title: 'Founders’ Fireside: Building in College', clubId: 'e-cell', category: 'Talk', start: at(3, 17, 30), hours: 1.5, venue: 'Seminar Hall A', capacity: 200, registeredCount: 141,
    description: 'An honest conversation with three alumni founders about starting up while studying. Bring your questions: the last half hour is open Q&A.' }),
  event('figma-prototype-workshop', { title: 'Figma to Prototype Workshop', clubId: 'design-club', category: 'Workshop', start: at(5, 14), hours: 3, venue: 'Design Lab', capacity: 60, registeredCount: 45,
    description: 'Go from static screens to an interactive prototype in one afternoon. Bring a laptop with Figma installed; starter files are shared after you register.' }),
  event('portfolio-review', { title: 'Portfolio Review Evening', clubId: 'design-club', category: 'Review', start: at(8, 18), hours: 2.5, venue: 'Studio 3', capacity: 24, registeredCount: 18, membersOnly: true,
    description: 'One-on-one portfolio feedback from senior members and alumni. Open to Design Club members only.' }),
  event('open-mic', { title: 'Campus Open Mic Night', clubId: 'code-circle', category: 'Cultural', start: at(10, 18, 30), venue: 'Amphitheatre', capacity: 150, registeredCount: 63,
    description: 'Music, poetry and stand-up from students across clubs. Sign up to perform or just come to watch.' }),
  event('pitch-night', { title: 'Startup Pitch Night 2026', clubId: 'e-cell', category: 'Competition', start: at(12, 16), hours: 3, venue: 'Main Auditorium', capacity: 300, registeredCount: 268, closingSoon: true,
    description: 'Student teams pitch to a panel of founders and investors. Registration closes when the 300 seats are gone.' }),
  event('robo-race', { title: 'Robo Race 2026', clubId: 'robotics', category: 'Competition', start: at(15, 10), hours: 6, venue: 'Workshop Ground', capacity: 80, registeredCount: 41,
    description: 'Build a line-following robot and race it against other teams. Kits and track rules are shared after registration.' }),
  event('ml-bootcamp', { title: 'Intro to Machine Learning Bootcamp', clubId: 'code-circle', category: 'Workshop', start: at(18, 10), hours: 5, venue: 'Computer Lab 2', capacity: 60, registeredCount: 60,
    description: 'A hands-on introduction to machine learning with Python. No prior experience needed.' }),
  event('brand-identity-teardown', { title: 'Brand Identity Teardown', clubId: 'design-club', category: 'Workshop', start: at(9, 15), venue: 'Design Lab', capacity: 40, registeredCount: 12,
    description: 'Take apart the brand of a well-known company and learn what makes it work.' }),
  // Drafts and past events: visible only to the club's own leads.
  event('market-research-bootcamp', { title: 'Market Research Bootcamp', clubId: 'e-cell', category: 'Workshop', start: at(7, 14), venue: 'Room 204', capacity: 60, registeredCount: 0, published: false,
    description: 'A hands-on session on validating a startup idea.' }),
  event('portfolio-clinic', { title: 'Portfolio Clinic (draft)', clubId: 'design-club', category: 'Review', start: at(16, 17), venue: 'Studio 3', capacity: 20, registeredCount: 0, published: false,
    description: 'Small-group portfolio feedback.' }),
  event('ideathon-2026', { title: 'Ideathon 2026', clubId: 'e-cell', category: 'Competition', start: at(-20, 10), hours: 6, venue: 'Innovation Lab', capacity: 120, registeredCount: 97,
    description: 'A one-day ideas competition for first and second years.' }),
]

export const initialRegistrations = { 'u-swara': ['founders-fireside', 'figma-prototype-workshop', 'portfolio-review'] }

// Notifications belong to a person. In the real app they are created by actual events.
export const initialNotifications = {
  'u-swara': [
    { id: 'n1', type: 'task', text: 'Arjun Mehta assigned you “Poster for Pitch Night”', clubId: 'e-cell', time: ago(4), read: false, link: '/club/e-cell/tasks' },
    { id: 'n2', type: 'event', text: 'Startup Pitch Night 2026 was published', clubId: 'e-cell', time: ago(2), read: false, link: '/events/pitch-night' },
    { id: 'n3', type: 'resource', text: 'Zara Khan added Workshop Starter Files', clubId: 'design-club', time: ago(5), read: false, link: '/club/design-club/resources' },
    { id: 'n4', type: 'resource', text: 'Kabir Singh added Pitch Night 2026: Run Sheet', clubId: 'e-cell', time: ago(20), read: false, link: '/club/e-cell/resources' },
    { id: 'n5', type: 'registration', text: 'You’re registered for Figma to Prototype Workshop', clubId: 'design-club', time: ago(26), read: true, link: '/events/figma-prototype-workshop' },
    { id: 'n6', type: 'event', text: 'Registration for Startup Pitch Night 2026 closes soon', clubId: 'e-cell', time: ago(50), read: true, link: '/events/pitch-night' },
  ],
}
