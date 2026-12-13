import { PageHead } from '../components/ui'
import { useStore } from '../store'
import { collegeOf } from '../logic/engine'

export function CollegePage({ id }: { id: string }) {
  const { s } = useStore()
  return <PageHead title={collegeOf(s, id.split('~')[0])?.name ?? 'College'} sub="Being built" />
}
