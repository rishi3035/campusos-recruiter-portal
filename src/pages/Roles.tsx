import { PageHead } from '../components/ui'

export function Roles() {
  return <PageHead title="Roles & College Discovery" sub="Being built" />
}
export function RoleDetail({ id }: { id: string }) {
  return <PageHead title={`Role ${id}`} sub="Being built" />
}
