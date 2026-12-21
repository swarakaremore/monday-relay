import { useClub } from '../features/clubs/ClubStore.jsx'
import { LeadHome, MemberHome } from './ClubHomePages.jsx'
import LeadAttendancePage from './LeadAttendancePage.jsx'
import MyAttendancePage from './MyAttendancePage.jsx'

// Same address and same menu for everyone in the club. What a page shows depends on the role in THIS club.
export const ClubHomeRoute = () => (useClub().isLead ? <LeadHome /> : <MemberHome />)
export const ClubAttendanceRoute = () => (useClub().isLead ? <LeadAttendancePage /> : <MyAttendancePage />)
