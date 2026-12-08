import { NextRequest, NextResponse } from 'next/server'
import { getSupabase } from '@/lib/supabase'
import { verifySession } from '@/lib/session'

export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get('slug')
  if (!slug) return NextResponse.json({ error: 'slug requerido' }, { status: 400 })

  const supabase = getSupabase()
  if (!supabase) return NextResponse.json({ error: 'Error de servidor' }, { status: 500 })

  const { data } = await supabase
    .from('tarjetas_config')
    .select('*')
    .eq('negocio_slug', slug)
    .order('created_at', { ascending: false })

  return NextResponse.json({ configs: data ?? [] })
}

export async function POST(req: NextRequest) {
  const cookie = req.cookies.get('admin_session')?.value
  const session = cookie ? await verifySession(cookie) : null
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const body = await req.json()
  const { negocio_slug, nombre, total_sellos, recompensa, tipo_recompensa, recompensa_por_sello, cada_n_sellos, color_primario, color_acento, emoji_sello, logo_url, recompensas_por_sello_json, notif_radio_km, notificaciones } = body

  if (!negocio_slug || !nombre || !recompensa) {
    return NextResponse.json({ error: 'Faltan campos' }, { status: 400 })
  }

  if (!session.superAdmin && !session.restaurantes.includes(negocio_slug)) {
    return NextResponse.json({ error: 'Sin acceso a este negocio' }, { status: 403 })
  }

  const supabase = getSupabase()
  if (!supabase) return NextResponse.json({ error: 'Error de servidor' }, { status: 500 })

  const { data, error } = await supabase
    .from('tarjetas_config')
    .insert({ negocio_slug, nombre, total_sellos, recompensa, tipo_recompensa, recompensa_por_sello, cada_n_sellos, color_primario, color_acento, emoji_sello, logo_url: logo_url || null, recompensas_por_sello_json: recompensas_por_sello_json || {}, notif_radio_km: notif_radio_km ?? 0.5, notificaciones: notificaciones || [] })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ config: data })
}

export async function PATCH(req: NextRequest) {
  const cookie = req.cookies.get('admin_session')?.value
  const session = cookie ? await verifySession(cookie) : null
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const { id, ...updates } = await req.json()
  if (!id) return NextResponse.json({ error: 'id requerido' }, { status: 400 })

  const supabase = getSupabase()
  if (!supabase) return NextResponse.json({ error: 'Error de servidor' }, { status: 500 })

  // Verify ownership
  const { data: existing } = await supabase.from('tarjetas_config').select('negocio_slug').eq('id', id).single()
  if (!existing) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
  if (!session.superAdmin && !session.restaurantes.includes(existing.negocio_slug)) {
    return NextResponse.json({ error: 'Sin acceso' }, { status: 403 })
  }

  const { data, error } = await supabase.from('tarjetas_config').update(updates).eq('id', id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ config: data })
}
