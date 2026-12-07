import { unstable_noStore as noStore } from 'next/cache'
import { notFound } from 'next/navigation'
import { getSupabase } from '@/lib/supabase'
import FidelizacionPanel from '@/components/FidelizacionPanel'

export const dynamic = 'force-dynamic'

export default async function FidelizacionPage({ params }: { params: { slug: string } }) {
  noStore()
  const supabase = getSupabase()
  if (!supabase) notFound()

  // Verify business exists
  const { data: negocio } = await supabase
    .from('restaurantes')
    .select('slug, data')
    .eq('slug', params.slug)
    .single()

  if (!negocio) notFound()

  const { data: configs } = await supabase
    .from('tarjetas_config')
    .select('*')
    .eq('negocio_slug', params.slug)
    .order('created_at', { ascending: false })

  const { data: tarjetas } = await supabase
    .from('tarjetas_cliente')
    .select('*')
    .eq('negocio_slug', params.slug)
    .order('created_at', { ascending: false })
    .limit(50)

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
          <a href={`/admin/${params.slug}`} className="text-gray-400 hover:text-gray-700 text-lg">←</a>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Tarjetas de fidelización</h1>
            <p className="text-sm text-gray-500 mt-0.5">{params.slug}</p>
          </div>
        </div>
        <FidelizacionPanel
          slug={params.slug}
          configsIniciales={configs ?? []}
          tarjetasIniciales={tarjetas ?? []}
        />
      </div>
    </div>
  )
}
