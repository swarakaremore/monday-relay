import { Link } from 'react-router-dom'
import AuthShell from './AuthShell.jsx'

export default function NotFoundPage() {
  return (
    <AuthShell title="Page not found" footer={<Link to="/">Back to the home page</Link>}>
      <p className="notice">That address doesn't exist in Relay.</p>
    </AuthShell>
  )
}
