import { Layout } from './components/Layout'
import { useRoute, useStore } from './store'
import { me } from './logic/engine'
import { Dashboard } from './pages/Dashboard'
import { CampusDrives } from './pages/CampusDrives'
import { CollegePage } from './pages/CollegePage'
import { DriveDetails } from './pages/DriveDetails'
import { TalentPool } from './pages/TalentPool'
import { Batches } from './pages/Batches'
import { Roles, RoleDetail } from './pages/Roles'
import { Ats } from './pages/Ats'
import { Users } from './pages/Users'
import { Org } from './pages/Org'
import { MyInterviews } from './pages/MyInterviews'
import { SignIn } from './pages/SignIn'

export function App() {
  const [route, arg] = useRoute()
  const { s } = useStore()
  if (s.signedOut) return <SignIn />
  // A panelist only ever sees My interviews, even if they type an HR address.
  const page = me(s).role === 'panelist' ? 'my' : route
  const view = (() => {
    switch (page) {
      case 'drives': return <CampusDrives />
      case 'college': return <CollegePage id={arg!} />
      case 'drive': return <DriveDetails id={arg!} />
      case 'pool': return <TalentPool />
      case 'batches': return <Batches />
      case 'roles': return <Roles />
      case 'role': return <RoleDetail id={arg!} />
      case 'ats': return <Ats />
      case 'users': return <Users />
      case 'org': return <Org />
      case 'my': return <MyInterviews />
      default: return <Dashboard />
    }
  })()
  return <Layout page={page}>{view}</Layout>
}
