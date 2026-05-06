import { SettingsPage } from '@/components/phases/settings/SettingsPage'

export default function Settings({ params }: { params: Promise<{ id: string }> }) {
  return <SettingsPage params={params} />
}
