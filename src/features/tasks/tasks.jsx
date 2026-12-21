// A task is overdue when its due DATE is before today and it isn't done.
export function isOverdue(task) {
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const due = new Date(task.due); due.setHours(0, 0, 0, 0)
  return !task.done && due < today
}
// A member sees tasks assigned to them, plus department-wide tasks for their own department.
export const isVisibleToMember = (task, memberId, department) =>
  task.assigneeId === memberId || (task.assigneeId == null && task.department === department)
