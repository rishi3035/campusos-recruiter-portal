import { Layout } from './components/Layout'
import { useRoute } from './store'
import { Dashboard } from './pages/Dashboard'
import { Funnel } from './pages/Funnel'
import { Plan } from './pages/Plan'
import { Roles, RoleDetail } from './pages/Roles'
import { Discovery } from './pages/Discovery'
import { Drives, DriveDetail } from './pages/Drives'
import { Workbench } from './pages/Workbench'
import { Assessments } from './pages/Assessments'
import { Interviews } from './pages/Interviews'
import { Offers } from './pages/Offers'
import { PreJoin } from './pages/PreJoin'
import { Analytics } from './pages/Analytics'
import { History } from './pages/History'
import { Automations } from './pages/Automations'
import { Integrations } from './pages/Integrations'
import { Team } from './pages/Team'
import { Org } from './pages/Org'

export function App() {
  const [page, arg] = useRoute()
  const view = (() => {
    switch (page) {
      case 'funnel': return <Funnel />
      case 'plan': return <Plan />
      case 'roles': return <Roles />
      case 'role': return <RoleDetail id={arg!} />
      case 'discovery': return <Discovery />
      case 'drives': return <Drives />
      case 'drive': return <DriveDetail id={arg!} />
      case 'workbench': return <Workbench driveId={arg} />
      case 'assessments': return <Assessments />
      case 'interviews': return <Interviews />
      case 'offers': return <Offers />
      case 'prejoin': return <PreJoin />
      case 'analytics': return <Analytics />
      case 'history': return <History />
      case 'automations': return <Automations />
      case 'integrations': return <Integrations />
      case 'team': return <Team />
      case 'org': return <Org />
      default: return <Dashboard />
    }
  })()
  return <Layout page={page}>{view}</Layout>
}
