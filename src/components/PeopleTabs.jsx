import PageTabs from './PageTabs.jsx'
import { useClub } from '../features/clubs/ClubStore.jsx'

export default function PeopleTabs() {
  const { base } = useClub()
  return <PageTabs label="People sections" items={[{ to: `${base}/members`, label: 'Members', end: false }, { to: `${base}/departments`, label: 'Departments' }]} />
}
