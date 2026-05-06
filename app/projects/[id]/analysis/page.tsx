import { AnalysisPage } from '@/components/phases/analysis/AnalysisPage'

export default function Analysis({ params }: { params: Promise<{ id: string }> }) {
  return <AnalysisPage params={params} />
}
