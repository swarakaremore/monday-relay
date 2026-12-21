import { useState } from 'react'
import { useClub, taskStatuses } from '../features/clubs/ClubStore.jsx'
import { isOverdue, isVisibleToMember } from '../features/tasks/tasks.jsx'
import { dueLabel, formatLongDate } from '../utils/dates.js'

const filters = [
  ['open', 'Open', (t) => !t.done],
  ['overdue', 'Overdue', isOverdue],
  ['done', 'Done', (t) => t.done],
  ['all', 'All', () => true],
]

function TaskForm({ onSave, onCancel }) {
  const { members, departments } = useClub()
  const [title, setTitle] = useState('')
  const [assignTo, setAssignTo] = useState(`member:${members[0].id}`)
  const [due, setDue] = useState('')
  const [priority, setPriority] = useState('Medium')
  const [error, setError] = useState('')
  const submit = (e) => {
    e.preventDefault()
    if (!title.trim() || !due) return setError('Add a title and a due date.')
    const [kind, value] = assignTo.split(':')
    const member = kind === 'member' ? members.find((m) => m.id === value) : null
    onSave({ title: title.trim(), department: member ? member.department : value, assigneeId: member ? member.id : null, due: new Date(`${due}T12:00:00`), priority })
  }
  return (
    <form className="panel form-grid" onSubmit={submit}>
      <h2>New task</h2>
      <label className="field field--wide"><span>Title</span><input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
      <label className="field"><span>Owner</span>
        <select value={assignTo} onChange={(e) => setAssignTo(e.target.value)}>
          <optgroup label="Person">{members.filter((m) => m.status === 'Active').map((m) => <option key={m.id} value={`member:${m.id}`}>{m.name} ({m.department})</option>)}</optgroup>
          <optgroup label="Whole department">{departments.map((d) => <option key={d} value={`dept:${d}`}>{d} department</option>)}</optgroup>
        </select></label>
      <label className="field"><span>Due date</span><input type="date" value={due} onChange={(e) => setDue(e.target.value)} /></label>
      <label className="field"><span>Priority</span>
        <select value={priority} onChange={(e) => setPriority(e.target.value)}><option>High</option><option>Medium</option><option>Low</option></select></label>
      {error && <p className="notice notice--error field--wide" role="alert">{error}</p>}
      <div className="form-actions field--wide">
        <button type="submit" className="btn btn--primary">Create task</button>
        <button type="button" className="btn btn--ghost" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

// Group a list of tasks: by due date for members, by person for leads.
function groupTasks(tasks, isLead, memberName) {
  if (isLead) {
    const map = new Map()
    tasks.forEach((t) => {
      const key = t.assigneeId ? memberName(t.assigneeId) : `${t.department} (whole department)`
      map.set(key, [...(map.get(key) || []), t])
    })
    return [...map.entries()].sort((a, b) => b[1].filter(isOverdue).length - a[1].filter(isOverdue).length || a[0].localeCompare(b[0]))
  }
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const weekEnd = new Date(today.getTime() + 7 * 86400000)
  const buckets = [['Overdue', (t) => isOverdue(t)], ['Due this week', (t) => !t.done && !isOverdue(t) && new Date(t.due) < weekEnd], ['Later', (t) => !t.done && new Date(t.due) >= weekEnd], ['Done', (t) => t.done]]
  return buckets.map(([name, test]) => [name, tasks.filter(test)]).filter(([, l]) => l.length)
}

export default function TasksPage() {
  const { tasks, members, departments, myMember, isLead, addTask, setTaskStatus, clubProfile } = useClub()
  const [creating, setCreating] = useState(false)
  const [filter, setFilter] = useState('open')
  const [view, setView] = useState('list')
  const [dept, setDept] = useState('all')
  const [scope, setScope] = useState('all')
  const memberName = (id) => members.find((m) => m.id === id)?.name

  // Members see their own tasks and their department's. Leads see everything, or only their own.
  const scoped = tasks.filter((t) => (isLead
    ? (scope === 'all' || t.assigneeId === myMember?.id) && (dept === 'all' || t.department === dept)
    : isVisibleToMember(t, myMember?.id, myMember?.department)))
  const test = filters.find((f) => f[0] === filter)[2]
  const visible = scoped.filter(test).sort((a, b) => a.due - b.due)
  const canChange = (t) => isLead || t.assigneeId === myMember?.id

  const statusSelect = (t) => (
    <select className="status" value={t.status} disabled={!canChange(t)} data-status={t.status}
      title={canChange(t) ? undefined : 'Department tasks are updated by your lead'} aria-label={`Status of ${t.title}`}
      onChange={(e) => setTaskStatus(t.id, e.target.value)}>
      {taskStatuses.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  )
  const meta = (t, withName = false) => (
    <small>{withName && t.assigneeId ? `${memberName(t.assigneeId)} · ` : ''}{t.assigneeId ? t.department : `${t.department} department`} · {t.done ? 'Done' : dueLabel(t.due)} · {formatLongDate(t.due)}</small>
  )
  const groups = groupTasks(visible, isLead, memberName)

  return (
    <div className="page">
      <header className="page__head page__head--row">
        <div>
          <h1 className="page__title">Tasks</h1>
          <p className="muted">{isLead ? `Assign work and see who is behind in ${clubProfile.name}.` : `Your work in ${clubProfile.name}.`}</p>
        </div>
        {isLead && !creating && <button className="btn btn--primary" onClick={() => setCreating(true)}>New task</button>}
      </header>
      {creating && <TaskForm onSave={(t) => { addTask(t); setCreating(false) }} onCancel={() => setCreating(false)} />}

      <div className="filters">
        <div className="chips chips--inline" role="group" aria-label="Task filter">
          {filters.map(([id, label, f]) => (
            <button key={id} className={`chip ${filter === id ? 'is-active' : ''}`} aria-pressed={filter === id} onClick={() => setFilter(id)}>{label} ({scoped.filter(f).length})</button>
          ))}
        </div>
        <div className="filters__right">
          {isLead && (
            <>
              <select value={scope} onChange={(e) => setScope(e.target.value)} aria-label="Whose tasks">
                <option value="all">Everyone’s tasks</option><option value="own">Assigned to me</option>
              </select>
              <select value={dept} onChange={(e) => setDept(e.target.value)} aria-label="Department">
                <option value="all">All departments</option>{departments.map((d) => <option key={d}>{d}</option>)}
              </select>
            </>
          )}
          <div className="seg" role="group" aria-label="View">
            <button className={view === 'list' ? 'is-active' : ''} aria-pressed={view === 'list'} onClick={() => setView('list')}>List</button>
            <button className={view === 'board' ? 'is-active' : ''} aria-pressed={view === 'board'} onClick={() => setView('board')}>Board</button>
          </div>
        </div>
      </div>

      {visible.length === 0 ? <div className="empty"><p>{isLead ? 'No tasks match.' : 'Nothing here. You’re all caught up.'}</p></div>
        : view === 'list' ? groups.map(([name, list]) => (
          <section key={name} className="grid-group">
            <h2 className="group-head">{name} <span>{list.length} task{list.length === 1 ? '' : 's'}{isLead && list.some(isOverdue) ? ` · ${list.filter(isOverdue).length} overdue` : ''}</span></h2>
            <ul className="rows">
              {list.map((t) => (
                <li key={t.id} className={`row ${t.done ? 'is-done' : ''}`}>
                  <div className="row__main"><strong>{t.title}</strong>{meta(t)}</div>
                  {isOverdue(t) && <span className="pill pill--danger">Overdue</span>}
                  {t.priority === 'High' && !t.done && <span className="pill pill--warn">High</span>}
                  {statusSelect(t)}
                </li>
              ))}
            </ul>
          </section>
        )) : (
          <div className="board">
            {taskStatuses.map(([status, label]) => {
              const col = visible.filter((t) => t.status === status)
              return (
                <section key={status} className="board__col" aria-label={label}>
                  <h2 className="group-head">{label} <span>{col.length}</span></h2>
                  {col.map((t) => (
                    <article key={t.id} className={`board__card ${isOverdue(t) ? 'is-overdue' : ''}`}>
                      <strong>{t.title}</strong>{meta(t, isLead)}
                      {statusSelect(t)}
                    </article>
                  ))}
                </section>
              )
            })}
          </div>
        )}
    </div>
  )
}
