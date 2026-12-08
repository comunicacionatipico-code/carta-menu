import { NextRequest, NextResponse } from 'next/server'
import { getSupabase } from '@/lib/supabase'
import { verifySession } from '@/lib/session'

export async function POST(req: NextRequest) {
  const cookie = req.cookies.get('admin_session')?.value
  const session = cookie ? await verifySession(cookie) : null
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const { tarjeta_id } = await req.json()
  if (!tarjeta_id) return NextResponse.json({ error: 'tarjeta_id requerido' }, { status: 400 })

  const supabase = getSupabase()
  if (!supabase) return NextResponse.json({ error: 'Error de servidor' }, { status: 500 })

  // Load card + config
  const { data: tarjeta } = await supabase
    .from('tarjetas_cliente')
    .select('*, config:tarjetas_config(*)')
    .eq('id', tarjeta_id)
    .single()

  if (!tarjeta) return NextResponse.json({ error: 'Tarjeta no encontrada' }, { status: 404 })

  if (!session.superAdmin && !session.restaurantes.includes(tarjeta.negocio_slug)) {
    return NextResponse.json({ error: 'Sin acceso a este negocio' }, { status: 403 })
  }

  const config = tarjeta.config
  const totalSellos = config.total_sellos as number
  const sellosActuales = tarjeta.sellos_actuales as number

  // Add sello record
  await supabase.from('sellos').insert({
    tarjeta_id,
    sellado_por: session.usuario,
  })

  let nuevosSelos = sellosActuales + 1
  let tarjetasCompletadas = tarjeta.tarjetas_completadas as number
  let recompensa: string | null = null

  // Check if card completed
  if (nuevosSelos >= totalSellos) {
    tarjetasCompletadas += 1
    nuevosSelos = 0
    recompensa = config.recompensa

    // For 'por_sello' or 'ambos', also check per-stamp reward before reset
  }

  // Check per-stamp reward (specific per position first, then every-n fallback)
  if (!recompensa && (config.tipo_recompensa === 'por_sello' || config.tipo_recompensa === 'ambos')) {
    const stampsAfterSello = sellosActuales + 1  // position that was just stamped before possible reset
    const recompensasJson = config.recompensas_por_sello_json as Record<string, string> | null
    if (recompensasJson && recompensasJson[String(stampsAfterSello)]) {
      recompensa = recompensasJson[String(stampsAfterSello)]
    } else {
      const cadaN = config.cada_n_sellos as number
      if (cadaN && nuevosSelos > 0 && nuevosSelos % cadaN === 0) {
        recompensa = config.recompensa_por_sello
      }
    }
  }

  // Update card
  await supabase
    .from('tarjetas_cliente')
    .update({ sellos_actuales: nuevosSelos, tarjetas_completadas: tarjetasCompletadas })
    .eq('id', tarjeta_id)

  return NextResponse.json({
    ok: true,
    sellos_actuales: nuevosSelos,
    tarjetas_completadas: tarjetasCompletadas,
    total_sellos: totalSellos,
    recompensa,
  })
}
