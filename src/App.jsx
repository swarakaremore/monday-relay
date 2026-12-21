import { Routes, Route, Navigate } from 'react-router-dom'
import { RequireAuth, ClubGate, RequirePlatformAdmin } from './auth/guards.jsx'
import DevPreviewBar from './components/DevPreviewBar.jsx'
import { AuthLayout } from './pages/AuthShell.jsx'
import AppShell from './layouts/AppShell.jsx'
import AdminLayout from './layouts/AdminLayout.jsx'
import MeetingsPage from './pages/MeetingsPage.jsx'
import MeetingDetailPage from './pages/MeetingDetailPage.jsx'
import ContentBrandingPage from './pages/ContentBrandingPage.jsx'
import CheckInPage from './pages/CheckInPage.jsx'
import LandingPage from './pages/LandingPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import SignupPage from './pages/SignupPage.jsx'
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import DiscoverEventsPage from './pages/DiscoverEventsPage.jsx'
import EventDetailPage from './pages/EventDetailPage.jsx'
import DiscoverClubsPage from './pages/DiscoverClubsPage.jsx'
import ClubPublicPage from './pages/ClubPublicPage.jsx'
import RegistrationsPage from './pages/RegistrationsPage.jsx'
import NotificationsPage from './pages/NotificationsPage.jsx'
import ProfilePage from './pages/ProfilePage.jsx'
import SettingsPage from './pages/SettingsPage.jsx'
import MyClubsPage from './pages/MyClubsPage.jsx'
import { ClubHomeRoute, ClubAttendanceRoute } from './pages/ClubRoleRoutes.jsx'
import TasksPage from './pages/TasksPage.jsx'
import ResourcesPage from './pages/ResourcesPage.jsx'
import { CalendarPage, ClubEventsPage } from './pages/CalendarPage.jsx'
import CollegeCalendarPage from './pages/CollegeCalendarPage.jsx'
import LeadMembersPage from './pages/LeadMembersPage.jsx'
import LeadMemberProfilePage from './pages/LeadMemberProfilePage.jsx'
import LeadDepartmentsPage from './pages/LeadDepartmentsPage.jsx'
import LeadSettingsPage from './pages/LeadSettingsPage.jsx'
import AdminClubsPage from './pages/AdminClubsPage.jsx'

// Route map. Guards only shape what the screen shows; real protection is the database's job.
export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        </Route>

        {/* One shell for everything signed in. Public pages work without an account; the rest need one. */}
        <Route element={<AppShell />}>
          <Route path="/events" element={<DiscoverEventsPage />} />
          <Route path="/events/:eventId" element={<EventDetailPage />} />
          <Route path="/calendar" element={<CollegeCalendarPage />} />
          <Route path="/clubs" element={<DiscoverClubsPage />} />
          <Route path="/clubs/:clubId" element={<ClubPublicPage />} />
          <Route element={<RequireAuth />}>
            <Route path="/registrations" element={<RegistrationsPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/my-clubs" element={<MyClubsPage />} />
            <Route path="/checkin/:clubId/:meetingId/:token" element={<CheckInPage />} />
            {/* Club workspaces: separate environments, open only to that club's members and leads. */}
            <Route path="/club/:clubId" element={<ClubGate />}>
              <Route index element={<ClubHomeRoute />} />
              <Route path="tasks" element={<TasksPage />} />
              <Route path="calendar" element={<CalendarPage />} />
              <Route path="events" element={<ClubEventsPage />} />
              <Route path="resources" element={<ResourcesPage />} />
              <Route path="meetings" element={<MeetingsPage />} />
              <Route path="meetings/:meetingId" element={<MeetingDetailPage />} />
              <Route path="content" element={<ContentBrandingPage />} />
              <Route path="attendance" element={<ClubAttendanceRoute />} />
              <Route element={<ClubGate leadOnly />}>
                <Route path="members" element={<LeadMembersPage />} />
                <Route path="members/:memberId" element={<LeadMemberProfilePage />} />
                <Route path="departments" element={<LeadDepartmentsPage />} />
                <Route path="settings" element={<LeadSettingsPage />} />
              </Route>
              <Route path="manage-events" element={<Navigate to="../events" replace />} />
              <Route path="manage-attendance" element={<Navigate to="../attendance" replace />} />
            </Route>
          </Route>
        </Route>
        <Route element={<RequireAuth />}>
          <Route path="/admin" element={<RequirePlatformAdmin><AdminLayout /></RequirePlatformAdmin>}>
            <Route index element={<AdminClubsPage />} />
          </Route>
        </Route>

        {/* Old addresses from earlier versions */}
        <Route path="/app/*" element={<Navigate to="/events" replace />} />
        <Route path="/lead/*" element={<Navigate to="/my-clubs" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <DevPreviewBar />
    </>
  )
}
