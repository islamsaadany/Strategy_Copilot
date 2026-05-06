import { PlansPage } from '@/components/phases/plans/PlansPage'

export default function Plans({ params }: { params: Promise<{ id: string }> }) {
  return <PlansPage params={params} />
}
