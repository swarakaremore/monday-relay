import { useClub } from '../clubs/ClubStore.jsx'
// The defaulter threshold belongs to each club.
export function useThreshold() {
  const { threshold, setThreshold } = useClub()
  return { threshold, setThreshold }
}
