import { unstable_noStore as noStore } from 'next/cache'
import { headers } from 'next/headers'
import { getSupabase } from '@/lib/supabase'
import { getAllSlugs, getRestaurante } from '@/lib/restaurante'
import { Restaurante } from '@/types/restaurante'
import Link from 'next/link'
import LogoutButton from '@/components/LogoutButton'
import NuevoRestauranteBtn from '@/components/NuevoRestauranteBtn'

export const dynamic = 'force-dynamic'

type Item = { slug: string } & Restaurante

async function getRestaurantes(): Promise<Item[]> {
  const supabase = getSupabase()
  if (supabase) {
    const { data, error } = await supabase.from('restaurantes').select('slug, data').order('slug')
    if (!error && data) return data.map(row => ({ slug: row.slug, ...(row.data as Restaurante) }))
  }
  return getAllSlugs().map(slug => ({ slug, ...getRestaurante(slug)! })).filter(r => r.nombre)
}

export default async function AdminIndex() {
  noStore()
  const hdrs = headers()
  const isSuperAdmin = hdrs.get('x-session-super') === '1'
  const usuario = hdrs.get('x-session-usuario') ?? ''
  const restaurantesAsignados: string[] = JSON.parse(hdrs.get('x-session-restaurantes') ?? '[]')

  const todosLosRestaurantes = await getRestaurantes()
  const lista = isSuperAdmin
    ? todosLosRestaurantes
    : todosLosRestaurantes.filter(r => restaurantesAsignados.includes(r.slug))

  return (
    <div className="min-h-screen bg-[#f7f7f8] p-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <svg width="32" height="32" viewBox="0 0 72 72" fill="none" xmlns="http://www.w3.org/2000/svg">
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
            <div>
              <span className="text-[#0c0c0c] text-lg font-medium tracking-[-0.03em]">fielo</span>
              <p className="text-xs text-gray-400 leading-none mt-0.5">
                {isSuperAdmin ? 'Super administrador' : `Usuario: ${usuario}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isSuperAdmin && <NuevoRestauranteBtn />}
            {isSuperAdmin && (
              <Link
                href="/admin/usuarios"
                className="text-sm px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-white hover:border-gray-300 transition-colors"
              >
                Usuarios
              </Link>
            )}
            <LogoutButton />
          </div>
        </div>

        <div className="space-y-2">
          {lista.length === 0 && (
            <div className="text-center py-12 text-gray-400">
              <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-gray-100 flex items-center justify-center text-2xl">🏪</div>
              <p className="text-sm">No tienes negocios asignados</p>
            </div>
          )}
          {lista.map((r) => {
            const totalPlatos = r.categorias?.reduce((acc, c) => acc + c.platos.length, 0) ?? 0
            return (
              <Link
                key={r.slug}
                href={`/admin/${r.slug}`}
                className="flex items-center justify-between p-4 bg-white rounded-xl border border-gray-100 hover:border-[#5C47FF]/30 hover:shadow-sm transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg flex-shrink-0" style={{ backgroundColor: r.color_primario }} />
                  <div>
                    <p className="font-medium text-gray-900">{r.nombre}</p>
                    <p className="text-xs text-gray-400">{r.subtitulo}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-xs text-gray-400">{r.categorias?.length ?? 0} cat. · {totalPlatos} platos</span>
                  <span className="text-gray-300 group-hover:text-[#5C47FF] transition-colors">→</span>
                </div>
              </Link>
            )
          })}
        </div>
      </div>
    </div>
  )
}
