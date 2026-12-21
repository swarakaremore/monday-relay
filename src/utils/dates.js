export const sameDay = (a, b) => a.toDateString() === b.toDateString()
export const monthShort = (d) => d.toLocaleString('en-IN', { month: 'short' })
export const formatTime = (d) => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
export const formatLongDate = (d) => d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })

// "Due in 3 days", "Overdue by 1 day" and so on, counted in whole calendar days.
export function dueLabel(date) {
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const due = new Date(date); due.setHours(0, 0, 0, 0)
  const diff = Math.round((due - today) / 86400000)
  if (diff < 0) return `Overdue by ${-diff} day${diff === -1 ? '' : 's'}`
  if (diff === 0) return 'Due today'
  if (diff === 1) return 'Due tomorrow'
  return `Due in ${diff} days`
}

// "5 minutes ago", "3 hours ago", "2 days ago"
export function timeAgo(date) {
  const minutes = Math.round((Date.now() - date.getTime()) / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.round(hours / 24)
  return `${days} day${days === 1 ? '' : 's'} ago`
}
