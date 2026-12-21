import PageTabs from './PageTabs.jsx'
import { useClub } from '../features/clubs/ClubStore.jsx'

// Calendar | Events, shown on both pages so they read as one place.
export default function ClubTabs() {
  const { base } = useClub()
  return <PageTabs label="Calendar sections" items={[{ to: `${base}/calendar`, label: 'Calendar' }, { to: `${base}/events`, label: 'Events' }]} />
}
