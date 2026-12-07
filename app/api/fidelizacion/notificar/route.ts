import { NextRequest, NextResponse } from 'next/server'
import { getSupabase } from '@/lib/supabase'
import { verifySession } from '@/lib/session'

export async function POST(req: NextRequest) {
  const cookie = req.cookies.get('admin_session')?.value
  const session = cookie ? await verifySession(cookie) : null
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const { config_id, negocio_slug, mensaje } = await req.json()

  if (!negocio_slug || !mensaje) {
    return NextResponse.json({ error: 'Faltan campos' }, { status: 400 })
  }

  if (!session.superAdmin && !session.restaurantes.includes(negocio_slug)) {
    return NextResponse.json({ error: 'Sin acceso' }, { status: 403 })
  }

  const supabase = getSupabase()
  if (!supabase) return NextResponse.json({ error: 'Error de servidor' }, { status: 500 })

  // Get all customers who accepted notifications for this business
  const query = supabase
    .from('tarjetas_cliente')
    .select('id, nombre, apellido, push_token, telefono')
    .eq('negocio_slug', negocio_slug)
    .eq('acepta_notificaciones', true)

  if (config_id) query.eq('config_id', config_id)

  const { data: clientes } = await query

  const destinatarios = clientes?.length ?? 0

  // Log notification
  await supabase.from('notificaciones_enviadas').insert({
    negocio_slug,
    config_id: config_id ?? null,
    mensaje,
    tipo: 'promo',
    destinatarios,
    enviada_por: session.usuario,
  })

  // Apple Wallet pass update notifications
  // When APPLE_PASS_CERT_P12 is configured, we can push updates to passes
  // For now we log the notification — APNs integration requires the cert
  const appleConfigured = !!process.env.APPLE_PASS_CERT_P12

  if (appleConfigured && clientes) {
    const tokensConPush = clientes.filter(c => c.push_token)
    // TODO: send APNs push to each token (requires implementing APNs HTTP/2 client)
    // This would update the pass on the customer's Apple Wallet with the new message
    console.log(`[notificar] APNs push to ${tokensConPush.length} devices`)
  }

  return NextResponse.json({
    ok: true,
    destinatarios,
    apple_wallet: appleConfigured,
    mensaje: `Notificación registrada para ${destinatarios} cliente${destinatarios !== 1 ? 's' : ''}`,
  })
}

export async function GET(req: NextRequest) {
  const cookie = req.cookies.get('admin_session')?.value
  const session = cookie ? await verifySession(cookie) : null
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const slug = req.nextUrl.searchParams.get('slug')
  if (!slug) return NextResponse.json({ error: 'slug requerido' }, { status: 400 })

  if (!session.superAdmin && !session.restaurantes.includes(slug)) {
    return NextResponse.json({ error: 'Sin acceso' }, { status: 403 })
  }

  const supabase = getSupabase()
  if (!supabase) return NextResponse.json({ error: 'Error de servidor' }, { status: 500 })

  const { data } = await supabase
    .from('notificaciones_enviadas')
    .select('*')
    .eq('negocio_slug', slug)
    .order('enviada_en', { ascending: false })
    .limit(20)

  return NextResponse.json({ notificaciones: data ?? [] })
}
