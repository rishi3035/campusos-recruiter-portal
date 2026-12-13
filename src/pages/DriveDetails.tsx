import { PageHead } from '../components/ui'

export function DriveDetails({ id }: { id: string }) {
  return <PageHead title={`Drive ${id}`} sub="Being built" />
}
