import { ThemeProvider } from './features/theme/ThemeContext.jsx'
import { AuthProvider } from './auth/AuthContext.jsx'
import { ClubStoreProvider } from './features/clubs/ClubStore.jsx'
import { RegistrationsProvider } from './features/events/registrations.jsx'
import { NotificationsProvider } from './features/notifications/notifications.jsx'

// All app-wide state in one place (used by main.jsx and by the tests).
export default function AppProviders({ children, initialScenario }) {
  return (
    <ThemeProvider>
    <AuthProvider initialScenario={initialScenario}>
      <ClubStoreProvider>
        <RegistrationsProvider>
          <NotificationsProvider>{children}</NotificationsProvider>
        </RegistrationsProvider>
      </ClubStoreProvider>
    </AuthProvider>
    </ThemeProvider>
  )
}
