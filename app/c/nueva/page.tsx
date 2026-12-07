import { notFound } from 'next/navigation'
import { getSupabase } from '@/lib/supabase'
import NuevaTarjetaForm from '@/components/NuevaTarjetaForm'

export const dynamic = 'force-dynamic'

export default async function NuevaTarjetaPage({
  searchParams,
}: {
  searchParams: { config?: string }
}) {
  const configId = searchParams.config
  if (!configId) notFound()

  const supabase = getSupabase()
  if (!supabase) notFound()

  const { data: config } = await supabase
    .from('tarjetas_config')
    .select('*')
    .eq('id', configId)
    .eq('activa', true)
    .single()

  if (!config) notFound()

  return <NuevaTarjetaForm config={config} />
}
