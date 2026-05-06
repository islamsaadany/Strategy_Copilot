import { FoundationPage } from '@/components/phases/foundation/FoundationPage'

export default function Foundation({ params }: { params: Promise<{ id: string }> }) {
  return <FoundationPage params={params} />
}
