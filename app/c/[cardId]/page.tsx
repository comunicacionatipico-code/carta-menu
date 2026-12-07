import { notFound } from 'next/navigation'
import { getSupabase } from '@/lib/supabase'
import TarjetaCliente from '@/components/TarjetaCliente'

export const dynamic = 'force-dynamic'

export default async function TarjetaPage({ params }: { params: { cardId: string } }) {
  const supabase = getSupabase()
  if (!supabase) notFound()

  const { data: tarjeta } = await supabase
    .from('tarjetas_cliente')
    .select('*, config:tarjetas_config(*)')
    .eq('id', params.cardId)
    .single()

  if (!tarjeta) notFound()

  return <TarjetaCliente tarjeta={tarjeta} />
}
