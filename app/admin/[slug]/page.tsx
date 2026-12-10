import { notFound } from 'next/navigation'
import { unstable_noStore as noStore } from 'next/cache'
import { headers } from 'next/headers'
import { getRestauranteAsync } from '@/lib/restaurante'
import { getSupabase } from '@/lib/supabase'
import Link from 'next/link'
import LogoutButton from '@/components/LogoutButton'

export const dynamic = 'force-dynamic'
export const revalidate = 0

interface Props { params: { slug: string } }

async function getStats(slug: string) {
  const supabase = getSupabase()
  if (!supabase) return { clientes: 0, sellosTotal: 0, tarjetasCompletas: 0, sellosEstaSemana: 0 }

  try {
    const { data: tarjetas } = await supabase
      .from('tarjetas_cliente')
      .select('sellos_actuales, tarjetas_completadas, updated_at')
      .eq('negocio_slug', slug)

    if (!tarjetas) return { clientes: 0, sellosTotal: 0, tarjetasCompletas: 0, sellosEstaSemana: 0 }

    const ahora = new Date()
    const inicioSemana = new Date(ahora)
    inicioSemana.setDate(ahora.getDate() - 7)

    const sellosEstaSemana = tarjetas.filter(t => new Date(t.updated_at) > inicioSemana).length

    return {
      clientes: tarjetas.length,
      sellosTotal: tarjetas.reduce((a, t) => a + (t.sellos_actuales ?? 0), 0),
      tarjetasCompletas: tarjetas.reduce((a, t) => a + (t.tarjetas_completadas ?? 0), 0),
      sellosEstaSemana,
    }
  } catch {
    return { clientes: 0, sellosTotal: 0, tarjetasCompletas: 0, sellosEstaSemana: 0 }
  }
}

export default async function DashboardPage({ params }: Props) {
  noStore()
  const data = await getRestauranteAsync(params.slug)
  if (!data) notFound()

  const hdrs = headers()
  const isSuperAdmin = hdrs.get('x-session-super') === '1'

  const stats = await getStats(params.slug)

  const totalPlatos = data.categorias?.reduce((a, c) => a + c.platos.length, 0) ?? 0
  const totalCategorias = data.categorias?.length ?? 0

  return (
    <div className="min-h-screen bg-[#f7f7f8]">
      {/* Topbar */}
      <div className="bg-white border-b border-gray-100 px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/admin" className="text-gray-300 hover:text-[#5C47FF] transition-colors text-lg leading-none mr-1">←</Link>
            <svg width="28" height="28" viewBox="0 0 72 72" fill="none" xmlns="http://www.w3.org/2000/svg" className="flex-shrink-0">
              <rect width="72" height="72" rx="16" fill="#5C47FF"/>
              <circle cx="18" cy="14" r="5" fill="white"/>
              <circle cx="18" cy="26" r="5" fill="white"/>
              <circle cx="18" cy="38" r="5" fill="white"/>
              <circle cx="18" cy="50" r="5" fill="white"/>
              <circle cx="18" cy="62" r="5" fill="white"/>
              <circle cx="30" cy="14" r="5" fill="white"/>
              <circle cx="42" cy="14" r="5" fill="white"/>
              <circle cx="54" cy="14" r="5" fill="white"/>
              <circle cx="30" cy="38" r="5" fill="white"/>
              <circle cx="42" cy="38" r="5" fill="white"/>
              <circle cx="30" cy="26" r="5" fill="white" opacity="0.2"/>
              <circle cx="42" cy="26" r="5" fill="white" opacity="0.2"/>
              <circle cx="54" cy="26" r="5" fill="white" opacity="0.2"/>
              <circle cx="54" cy="38" r="5" fill="white" opacity="0.2"/>
              <circle cx="30" cy="50" r="5" fill="white" opacity="0.2"/>
              <circle cx="42" cy="50" r="5" fill="white" opacity="0.2"/>
              <circle cx="54" cy="50" r="5" fill="white" opacity="0.2"/>
              <circle cx="30" cy="62" r="5" fill="white" opacity="0.2"/>
              <circle cx="42" cy="62" r="5" fill="white" opacity="0.2"/>
              <circle cx="54" cy="62" r="5" fill="white" opacity="0.2"/>
            </svg>
            <span className="text-sm font-medium text-gray-900 tracking-[-0.02em]">fielo</span>
          </div>
          <LogoutButton />
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">

        {/* Business header */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {data.logo_url ? (
              <img src={data.logo_url} alt={data.nombre} className="w-14 h-14 rounded-xl object-cover border border-gray-100 flex-shrink-0" />
            ) : (
              <div className="w-14 h-14 rounded-xl flex-shrink-0 flex items-center justify-center text-white text-xl font-bold"
                style={{ backgroundColor: data.color_primario || '#1a1a1a' }}>
                {data.nombre.charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <h1 className="text-xl font-medium text-gray-900 tracking-[-0.02em]">{data.nombre}</h1>
              {data.subtitulo && <p className="text-sm text-gray-400 mt-0.5">{data.subtitulo}</p>}
              <div className="flex items-center gap-2 mt-1.5">
                <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-green-50 text-green-600 border border-green-100">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />
                  Trial activo
                </span>
                <Link href={`/${params.slug}`} target="_blank"
                  className="text-xs text-gray-400 hover:text-[#5C47FF] transition-colors">
                  Ver carta →
                </Link>
              </div>
            </div>
          </div>
          {isSuperAdmin && (
            <Link href={`/admin/${params.slug}/menu`}
              className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 text-gray-500 hover:border-[#5C47FF]/40 hover:text-[#5C47FF] transition-colors flex-shrink-0">
              Ajustes avanzados
            </Link>
          )}
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Clientes con tarjeta', value: stats.clientes, icon: '👥', color: '#5C47FF' },
            { label: 'Sellos esta semana', value: stats.sellosEstaSemana, icon: '🎯', color: '#10b981' },
            { label: 'Tarjetas completadas', value: stats.tarjetasCompletas, icon: '🏆', color: '#f59e0b' },
            { label: 'Platos en carta', value: totalPlatos, icon: '🍽️', color: '#6366f1' },
          ].map(s => (
            <div key={s.label} className="bg-white rounded-xl border border-gray-100 p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-lg">{s.icon}</span>
                <span className="text-2xl font-semibold text-gray-900">{s.value}</span>
              </div>
              <p className="text-xs text-gray-400 leading-tight">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Module cards */}
        <div>
          <h2 className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-3">Módulos</h2>
          <div className="grid sm:grid-cols-2 gap-3">

            {/* Carta digital */}
            <Link href={`/admin/${params.slug}/menu`}
              className="group bg-white rounded-2xl border border-gray-100 p-6 hover:border-[#5C47FF]/30 hover:shadow-sm transition-all">
              <div className="flex items-start justify-between mb-4">
                <div className="w-11 h-11 rounded-xl flex items-center justify-center text-xl"
                  style={{ backgroundColor: 'rgba(92,71,255,0.08)' }}>
                  📱
                </div>
                <span className="text-xs text-gray-300 group-hover:text-[#5C47FF] transition-colors font-medium">Gestionar →</span>
              </div>
              <h3 className="font-medium text-gray-900 mb-1">Carta digital</h3>
              <p className="text-xs text-gray-400 leading-relaxed mb-4">
                Edita tu menú, sube fotos y gestiona las secciones. Los clientes acceden con el QR.
              </p>
              <div className="flex items-center gap-3">
                <div className="text-center">
                  <p className="text-lg font-semibold text-gray-900">{totalCategorias}</p>
                  <p className="text-xs text-gray-400">secciones</p>
                </div>
                <div className="w-px h-8 bg-gray-100" />
                <div className="text-center">
                  <p className="text-lg font-semibold text-gray-900">{totalPlatos}</p>
                  <p className="text-xs text-gray-400">platos</p>
                </div>
                <div className="w-px h-8 bg-gray-100" />
                <div className="text-center">
                  <p className="text-lg font-semibold text-gray-900">{data.idiomas?.length ?? 1}</p>
                  <p className="text-xs text-gray-400">idiomas</p>
                </div>
              </div>
            </Link>

            {/* Fidelización */}
            <Link href={`/admin/${params.slug}/fidelizacion`}
              className="group bg-white rounded-2xl border border-gray-100 p-6 hover:border-[#5C47FF]/30 hover:shadow-sm transition-all">
              <div className="flex items-start justify-between mb-4">
                <div className="w-11 h-11 rounded-xl flex items-center justify-center text-xl"
                  style={{ backgroundColor: 'rgba(16,185,129,0.08)' }}>
                  🎫
                </div>
                <span className="text-xs text-gray-300 group-hover:text-[#5C47FF] transition-colors font-medium">Gestionar →</span>
              </div>
              <h3 className="font-medium text-gray-900 mb-1">Tarjetas de fidelización</h3>
              <p className="text-xs text-gray-400 leading-relaxed mb-4">
                Gestiona los sellos digitales en Apple Wallet y Google Wallet de tus clientes.
              </p>
              <div className="flex items-center gap-3">
                <div className="text-center">
                  <p className="text-lg font-semibold text-gray-900">{stats.clientes}</p>
                  <p className="text-xs text-gray-400">clientes</p>
                </div>
                <div className="w-px h-8 bg-gray-100" />
                <div className="text-center">
                  <p className="text-lg font-semibold text-gray-900">{stats.sellosTotal}</p>
                  <p className="text-xs text-gray-400">sellos totales</p>
                </div>
                <div className="w-px h-8 bg-gray-100" />
                <div className="text-center">
                  <p className="text-lg font-semibold text-gray-900">{stats.tarjetasCompletas}</p>
                  <p className="text-xs text-gray-400">completadas</p>
                </div>
              </div>
            </Link>
          </div>
        </div>

        {/* Quick links */}
        <div>
          <h2 className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-3">Accesos rápidos</h2>
          <div className="flex flex-wrap gap-2">
            <Link href={`/${params.slug}`} target="_blank"
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-gray-100 text-xs text-gray-600 hover:border-[#5C47FF]/30 hover:text-[#5C47FF] transition-colors">
              🔗 Ver carta pública
            </Link>
            <Link href={`/admin/${params.slug}/galeria`}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-gray-100 text-xs text-gray-600 hover:border-[#5C47FF]/30 hover:text-[#5C47FF] transition-colors">
              📸 Galería de fotos
            </Link>
            <Link href={`/admin/${params.slug}/menu`}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-gray-100 text-xs text-gray-600 hover:border-[#5C47FF]/30 hover:text-[#5C47FF] transition-colors">
              ✏️ Editar carta
            </Link>
          </div>
        </div>

      </div>
    </div>
  )
}
