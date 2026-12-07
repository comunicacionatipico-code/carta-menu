import { NextRequest, NextResponse } from 'next/server'
import { getSupabase } from '@/lib/supabase'
import { verifySession } from '@/lib/session'

export async function POST(req: NextRequest) {
  const cookie = req.cookies.get('admin_session')?.value
  const session = cookie ? await verifySession(cookie) : null
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const formData = await req.formData()
  const file = formData.get('file') as File | null
  const slug = formData.get('slug') as string | null

  if (!file || !slug) return NextResponse.json({ error: 'Faltan datos' }, { status: 400 })
  if (!session.superAdmin && !session.restaurantes.includes(slug)) {
    return NextResponse.json({ error: 'Sin acceso' }, { status: 403 })
  }

  const supabase = getSupabase()
  if (!supabase) return NextResponse.json({ error: 'Error de servidor' }, { status: 500 })

  const ext = file.name.split('.').pop() ?? 'png'
  const path = `${slug}/${Date.now()}.${ext}`
  const bytes = await file.arrayBuffer()

  const { error } = await supabase.storage
    .from('logos')
    .upload(path, bytes, { contentType: file.type, upsert: true })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const { data: { publicUrl } } = supabase.storage.from('logos').getPublicUrl(path)
  return NextResponse.json({ url: publicUrl })
}
