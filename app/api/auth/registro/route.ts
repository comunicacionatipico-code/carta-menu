import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { getSupabase } from '@/lib/supabase'
import { signSession } from '@/lib/session'
import { Restaurante } from '@/types/restaurante'

const SESSION_TTL = 7 * 24 * 60 * 60 * 1000

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60)
}

async function uniqueSlug(supabase: ReturnType<typeof getSupabase>, base: string): Promise<string> {
  if (!supabase) return `${base}-${Date.now().toString(36)}`
  let candidate = base
  let attempt = 0
  while (true) {
    const { data } = await supabase.from('restaurantes').select('slug').eq('slug', candidate).single()
    if (!data) return candidate
    attempt++
    candidate = `${base}-${attempt}`
  }
}

async function uploadLogoFromBase64(
  supabase: ReturnType<typeof getSupabase>,
  base64: string,
  mime: string,
  slug: string,
): Promise<string | null> {
  if (!supabase) return null
  try {
    const buffer = Buffer.from(base64, 'base64')
    const ext = mime.split('/')[1]?.replace('jpeg', 'jpg') ?? 'jpg'
    const path = `logos/${slug}/logo.${ext}`
    const { error } = await supabase.storage
      .from('media')
      .upload(path, buffer, { contentType: mime, upsert: true })
    if (error) return null
    const { data } = supabase.storage.from('media').getPublicUrl(path)
    return data.publicUrl
  } catch {
    return null
  }
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const {
    email,
    password,
    nombre,
    tipo_negocio,
    // Wizard extras
    servicios,
    nombre_negocio,
    descripcion,
    wifi,
    logo_base64,
    logo_mime,
    pdf_base64,
    pdf_nombre,
    telefono,
  } = body

  if (!email || !password || !nombre) {
    return NextResponse.json({ error: 'Faltan campos obligatorios' }, { status: 400 })
  }

  if (password.length < 8) {
    return NextResponse.json({ error: 'La contraseña debe tener al menos 8 caracteres' }, { status: 400 })
  }

  const supabase = getSupabase()
  if (!supabase) return NextResponse.json({ error: 'Error de servidor' }, { status: 500 })

  const { data: existing } = await supabase
    .from('usuarios')
    .select('id')
    .eq('email', email.toLowerCase().trim())
    .single()

  if (existing) {
    return NextResponse.json({ error: 'Ya existe una cuenta con ese email' }, { status: 409 })
  }

  const password_hash = await bcrypt.hash(password, 12)
  const baseUsuario = email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '')
  const usuario = `${baseUsuario}_${Date.now().toString(36)}`

  // Create the restaurante if negocio data provided
  let slug: string | null = null
  if (nombre_negocio?.trim()) {
    slug = await uniqueSlug(supabase, slugify(nombre_negocio.trim()))

    // Try to upload logo
    let logo_url: string | null = null
    if (logo_base64 && logo_mime) {
      logo_url = await uploadLogoFromBase64(supabase, logo_base64, logo_mime, slug)
    }

    const restauranteData: Restaurante = {
      nombre: nombre_negocio.trim(),
      subtitulo: descripcion?.trim() || '',
      color_primario: '#1a1a1a',
      color_acento: '#5C47FF',
      logo_url,
      wifi: wifi?.trim() || '',
      menus_ocultos: [],
      idiomas: ['es', 'en'],
      categorias: [],
    }

    await supabase.from('restaurantes').insert({ slug, data: restauranteData })

    // Store PDF reference if provided
    if (pdf_base64 && pdf_nombre) {
      try {
        const buffer = Buffer.from(pdf_base64, 'base64')
        const pdfPath = `pdfs/${slug}/carta.pdf`
        await supabase.storage.from('media').upload(pdfPath, buffer, { contentType: 'application/pdf', upsert: true })
      } catch {
        // non-fatal
      }
    }
  }

  const baseInsert = {
    usuario,
    email: email.toLowerCase().trim(),
    nombre,
    password_hash,
    restaurantes: slug ? [slug] : [],
    plan: 'trial',
    tipo_negocio: tipo_negocio ?? 'restaurante',
    trial_ends_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  }

  // Try insert with optional columns first, fall back without them if column missing
  let { data: user, error } = await supabase
    .from('usuarios')
    .insert({ ...baseInsert, telefono: telefono?.trim() || null, servicios: servicios ?? [] })
    .select('id, usuario, restaurantes')
    .single()

  if (error && (error.code === '42703' || error.message?.includes('column') || error.message?.includes('telefono') || error.message?.includes('servicios'))) {
    const result = await supabase
      .from('usuarios')
      .insert(baseInsert)
      .select('id, usuario, restaurantes')
      .single()
    user = result.data
    error = result.error
  }

  if (error || !user) {
    console.error('[registro] insert error:', JSON.stringify(error))
    return NextResponse.json({ error: `Error al crear la cuenta: ${error?.message ?? 'unknown'}` }, { status: 500 })
  }

  const token = await signSession({
    id: user.id,
    usuario: user.usuario,
    superAdmin: false,
    restaurantes: user.restaurantes ?? [],
    exp: Date.now() + SESSION_TTL,
  })

  const res = NextResponse.json({ ok: true, slug })
  res.cookies.set('admin_session', token, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7,
    path: '/',
  })
  return res
}
