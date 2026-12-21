// Only allow redirects to paths inside Relay (never to another website).
export const safeNext = (value) =>
  typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') && !value.includes('\\') ? value : null
export const loginPath = (next) => (next ? `/login?next=${encodeURIComponent(next)}` : '/login')
export const withNext = (path, next) => (next ? `${path}?next=${encodeURIComponent(next)}` : path)
export const clubPath = (clubId, sub = '') => `/club/${clubId}${sub ? `/${sub}` : ''}`
