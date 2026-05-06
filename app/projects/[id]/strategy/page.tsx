import { StrategyPage } from '@/components/phases/strategy/StrategyPage'

export default function Strategy({ params }: { params: Promise<{ id: string }> }) {
  return <StrategyPage params={params} />
}
