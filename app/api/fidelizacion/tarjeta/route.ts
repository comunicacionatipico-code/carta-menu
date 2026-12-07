import { NextRequest, NextResponse } from 'next/server'
import { getSupabase } from '@/lib/supabase'

// GET /api/fidelizacion/tarjeta?id=UUID — get a customer card
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id requerido' }, { status: 400 })

  const supabase = getSupabase()
  if (!supabase) return NextResponse.json({ error: 'Error de servidor' }, { status: 500 })

  const { data: tarjeta } = await supabase
    .from('tarjetas_cliente')
    .select('*, config:tarjetas_config(*)')
    .eq('id', id)
    .single()

  if (!tarjeta) return NextResponse.json({ error: 'Tarjeta no encontrada' }, { status: 404 })

  return NextResponse.json({ tarjeta })
}

// POST /api/fidelizacion/tarjeta — customer creates their card
export async function POST(req: NextRequest) {
  const { config_id, nombre, apellido, telefono, email, direccion, acepta_notificaciones } = await req.json()

  if (!config_id) return NextResponse.json({ error: 'config_id requerido' }, { status: 400 })
  if (!nombre || !apellido || !telefono) {
    return NextResponse.json({ error: 'Nombre, apellido y teléfono son obligatorios' }, { status: 400 })
  }

  const supabase = getSupabase()
  if (!supabase) return NextResponse.json({ error: 'Error de servidor' }, { status: 500 })

  // Verify config exists and is active
  const { data: config } = await supabase
    .from('tarjetas_config')
    .select('id, negocio_slug, activa')
    .eq('id', config_id)
    .single()

  if (!config || !config.activa) {
    return NextResponse.json({ error: 'Programa de fidelización no disponible' }, { status: 404 })
  }

  // If phone provided, check for existing card for this business
  const { data: existing } = await supabase
    .from('tarjetas_cliente')
    .select('id')
    .eq('config_id', config_id)
    .eq('telefono', telefono.trim())
    .single()

  if (existing) {
    return NextResponse.json({ tarjeta_id: existing.id, existing: true })
  }

  const { data: tarjeta, error } = await supabase
    .from('tarjetas_cliente')
    .insert({
      config_id,
      negocio_slug: config.negocio_slug,
      nombre: nombre.trim(),
      apellido: apellido.trim(),
      telefono: telefono.trim(),
      email: email ? email.toLowerCase().trim() : null,
      direccion: direccion?.trim() || null,
      acepta_notificaciones: acepta_notificaciones ?? false,
    })
    .select('id')
    .single()

  if (error || !tarjeta) {
    return NextResponse.json({ error: 'Error al crear tarjeta' }, { status: 500 })
  }

  return NextResponse.json({ tarjeta_id: tarjeta.id, existing: false })
}
