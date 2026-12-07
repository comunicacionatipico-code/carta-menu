import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { getSupabase } from '@/lib/supabase'
import { signSession } from '@/lib/session'

const SESSION_TTL = 7 * 24 * 60 * 60 * 1000

export async function POST(req: NextRequest) {
  const { email, password, nombre, tipo_negocio } = await req.json()

  if (!email || !password || !nombre) {
    return NextResponse.json({ error: 'Faltan campos obligatorios' }, { status: 400 })
  }

  if (password.length < 8) {
    return NextResponse.json({ error: 'La contraseña debe tener al menos 8 caracteres' }, { status: 400 })
  }

  const supabase = getSupabase()
  if (!supabase) return NextResponse.json({ error: 'Error de servidor' }, { status: 500 })

  // Check email not already used
  const { data: existing } = await supabase
    .from('usuarios')
    .select('id')
    .eq('email', email.toLowerCase().trim())
    .single()

  if (existing) {
    return NextResponse.json({ error: 'Ya existe una cuenta con ese email' }, { status: 409 })
  }

  const password_hash = await bcrypt.hash(password, 12)

  // username derived from email (before @)
  const baseUsuario = email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '')
  const usuario = `${baseUsuario}_${Date.now().toString(36)}`

  const { data: user, error } = await supabase
    .from('usuarios')
    .insert({
      usuario,
      email: email.toLowerCase().trim(),
      nombre,
      password_hash,
      restaurantes: [],
      plan: 'trial',
      tipo_negocio: tipo_negocio ?? 'restaurante',
      trial_ends_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    })
    .select('id, usuario, restaurantes')
    .single()

  if (error || !user) {
    console.error('[registro] insert error:', error)
    return NextResponse.json({ error: 'Error al crear la cuenta' }, { status: 500 })
  }

  const token = await signSession({
    id: user.id,
    usuario: user.usuario,
    superAdmin: false,
    restaurantes: [],
    exp: Date.now() + SESSION_TTL,
  })

  const res = NextResponse.json({ ok: true })
  res.cookies.set('admin_session', token, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7,
    path: '/',
  })
  return res
}
