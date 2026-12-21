import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import SiteHeader from '../components/SiteHeader.jsx'
import Logo from '../components/Logo.jsx'
import Icon from '../components/Icon.jsx'

const forStudents = ['Discover student clubs', 'Explore upcoming events', 'Register for public events', 'Find ways to get involved']
const forClubs = ['Keep membership organised', 'Plan and publish events', 'Assign tasks and track deadlines', 'Maintain shared resources']

const features = [
  ['overview', 'Club workspaces', 'A private space for each club, kept separate from every other.'],
  ['events', 'Events', 'Publish events, take registrations and keep a calendar.'],
  ['tasks', 'Tasks', 'Assign work to a person or department, with due dates.'],
  ['clubs', 'People and teams', 'Organise members into departments. Roles carry over each batch.'],
  ['resources', 'Resources', 'Keep important documents with the club, not with one person.'],
  ['attendance', 'Attendance', 'QR check-in for each meeting, and a clear view of who is falling behind.'],
]

const roles = [
  ['Public visitors', 'Browse clubs and events and register without joining anything.'],
  ['Students', 'Keep track of registrations and see which clubs are open to them.'],
  ['Members', 'Reach their club’s workspace: tasks, calendar, resources and their own attendance.'],
  ['Club leads', 'Run the club: invite people, publish events, assign work and read the records.'],
]

const steps = [
  ['Discover Relay', 'Explore campus clubs and events, no account needed.'],
  ['Join your club', 'Receive an invitation from a club lead.'],
  ['Get things done', 'Open your club’s tasks, events and resources.'],
]

// Static preview of the product. Plain markup with sample content, so it can never be mistaken for live data.
function ProductPreview() {
  return (
    <figure className="lp-preview" aria-label="Preview of a club workspace, with sample data">
      <div className="lp-preview__bar"><i /><i /><i /><span>E-Cell · Home</span><em>Sample data</em></div>
      <div className="lp-preview__body">
        <p className="lp-preview__title">Action Centre <span>3 outstanding</span></p>
        <ul>
          <li style={{ '--r': 0 }}><b className="is-high"><Icon name="tasks" size={14} /></b><div><strong>Book seminar hall</strong><small>Overdue by 1 day</small></div><span className="is-high">Overdue</span></li>
          <li style={{ '--r': 1 }}><b className="is-med"><Icon name="events" size={14} /></b><div><strong>Bootcamp awaiting publication</strong><small>Draft · Sun, 2:00 pm</small></div><span className="is-med">Draft</span></li>
          <li style={{ '--r': 2 }}><b className="is-rev"><Icon name="attendance" size={14} /></b><div><strong>Members below 75% attendance</strong><small>Review in Attendance</small></div><span className="is-rev">Review</span></li>
        </ul>
        <p className="lp-preview__title lp-preview__title--sub">This week</p>
        <div className="lp-week">
          {['M', 'T', 'W', 'T', 'F'].map((d, i) => (
            <div key={i} style={{ '--d': i }}><small>{d}</small>{i === 0 && <i className="c-green" />}{i === 2 && <i className="c-blue" />}{i === 4 && <i className="c-lav" />}</div>
          ))}
        </div>
      </div>
    </figure>
  )
}

function Facade() {
  // Quiet architectural line pattern: decorative only, hidden from assistive tech.
  return (
    <svg className="lp-facade" viewBox="0 0 200 160" aria-hidden="true" focusable="false">
      {[0, 1, 2, 3, 4, 5].map((i) => <line key={`v${i}`} x1={40 + i * 24} y1="0" x2={40 + i * 24} y2="160" />)}
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <line key={`h${i}`} x1="40" y1={10 + i * 24} x2="200" y2={10 + i * 24} />)}
    </svg>
  )
}

export default function LandingPage() {
  const { isSignedIn } = useAuth()
  if (isSignedIn) return <Navigate to="/events" replace />
  return (
    <div className="lp">
      <SiteHeader landing />
      <main>
        <section className="lp-hero">
          <div className="lp-wrap lp-hero__grid">
            <div className="lp-hero__copy">
              {/* Same text and line breaks as before; each line is its own block so it can reveal in turn. */}
              <h1>
                <span className="lp-line" style={{ '--i': 0 }}>Everything that</span>{' '}
                <span className="lp-line" style={{ '--i': 1 }}>keeps a college</span>{' '}
                <span className="lp-line" style={{ '--i': 2 }}>club running.</span>{' '}
                <em className="lp-line" style={{ '--i': 3 }}>In one place.</em>
              </h1>
              <p>Discover campus events, find student communities and give every club a dedicated space to organise its people, plans and work.</p>
              <div className="lp-actions">
                <Link to="/events" className="lp-btn lp-btn--solid">Explore events <Icon name="chevronRight" size={14} /></Link>
                <a href="#how-it-works" className="lp-btn lp-btn--line">How Relay works</a>
              </div>
            </div>
            <ProductPreview />
          </div>
        </section>

        <section className="lp-wrap lp-audience">
          <article className="lp-panel">
            <Facade />
            <p className="lp-eyebrow">For students</p>
            <h2>Find what’s happening around campus.</h2>
            <ul className="lp-checks">{forStudents.map((t) => <li key={t}>{t}</li>)}</ul>
            <Link to="/events" className="lp-btn lp-btn--solid lp-btn--sm">Explore campus <Icon name="chevronRight" size={12} /></Link>
          </article>
          <article className="lp-panel lp-panel--dark">
            <Facade />
            <p className="lp-eyebrow">For club teams</p>
            <h2>Give your club a place to get things done.</h2>
            <ul className="lp-checks">{forClubs.map((t) => <li key={t}>{t}</li>)}</ul>
            <Link to="/signup" className="lp-btn lp-btn--light lp-btn--sm">Get started <Icon name="chevronRight" size={12} /></Link>
          </article>
        </section>

        <section className="lp-wrap lp-features">
          <div className="lp-features__intro">
            <p className="lp-eyebrow">What Relay brings together</p>
            <h2>Everything you need, for your club’s success.</h2>
          </div>
          <ul className="lp-features__grid">
            {features.map(([icon, name, text]) => (
              <li key={name}>
                <span><Icon name={icon} size={20} /></span>
                <div><h3>{name}</h3><p>{text}</p></div>
              </li>
            ))}
          </ul>
        </section>

        <section className="lp-wrap">
          <div className="lp-split">
            <div>
              <p className="lp-eyebrow">Built around how college clubs work</p>
              <h2>Keep the conversations where they belong. Keep the work organised.</h2>
              <p className="lp-split__lead">Chat stays in WhatsApp, where people already are. Relay is where the information that has to last is kept, so the next core team starts with the full picture.</p>
            </div>
            <div className="lp-flow" aria-label="Conversation stays in chat, organisation lives in Relay">
              <div><strong>Conversations</strong><small>Your group chats</small></div>
              <span aria-hidden="true">+</span>
              <div><strong>Organisation</strong><small>Relay</small></div>
              <span aria-hidden="true">→</span>
              <ul><li>Events</li><li>Tasks</li><li>Membership</li><li>Resources</li></ul>
            </div>
          </div>
        </section>

        <section className="lp-wrap lp-roles">
          <div className="lp-features__intro">
            <p className="lp-eyebrow">Privacy and roles</p>
            <h2>Everyone gets the space their role needs.</h2>
            <p className="lp-roles__lead">Your role is set per club. Being a lead in one club gives you nothing in another, and a club’s private work stays inside that club.</p>
          </div>
          <dl className="lp-roles__grid">
            {roles.map(([term, text]) => <div key={term}><dt>{term}</dt><dd>{text}</dd></div>)}
          </dl>
        </section>

        <section id="how-it-works" className="lp-wrap lp-how">
          <div className="lp-features__intro">
            <p className="lp-eyebrow">How it works</p>
            <h2>Get started in three simple steps.</h2>
          </div>
          <ol className="lp-steps">
            {steps.map(([t, d], i) => <li key={t}><b>{i + 1}</b><h3>{t}</h3><p>{d}</p></li>)}
          </ol>
        </section>

        <section className="lp-wrap">
          <div className="lp-cta">
            <div>
              <h2>A better-organised way to run campus clubs.</h2>
              <p>Whether you’re discovering what’s on or managing a student organisation, start with Relay.</p>
            </div>
            <Link to="/signup" className="lp-btn lp-btn--light">Get started <Icon name="chevronRight" size={14} /></Link>
          </div>
        </section>
      </main>
      <footer className="lp-footer">
        <div className="lp-wrap lp-footer__inner">
          <Logo size={24} />
          <p>Built at JSPM RSCOE Tathawade. Early development build.</p>
          <nav aria-label="Footer"><Link to="/events">Events</Link><Link to="/clubs">Discover Clubs</Link><Link to="/login">Log in</Link></nav>
        </div>
      </footer>
    </div>
  )
}
