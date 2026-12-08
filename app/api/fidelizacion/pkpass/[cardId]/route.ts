import { NextRequest, NextResponse } from 'next/server'
import { getSupabase } from '@/lib/supabase'

// Minimal 1x1 white PNG for required icon files
const ICON_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwADhQGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
)

async function fetchLogoBuffer(url: string): Promise<Buffer | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) })
    if (!res.ok) return null
    const ab = await res.arrayBuffer()
    return Buffer.from(ab)
  } catch {
    return null
  }
}

async function generateStripPng(config: {
  color_primario: string
  color_acento: string
  total_sellos: number
}, actuales: number): Promise<Buffer | null> {
  try {
    const width = 750
    const height = 246
    const cols = Math.min(config.total_sellos, 5)
    const rows = Math.ceil(config.total_sellos / cols)
    const cellSize = Math.min(70, Math.floor((height * 0.7) / rows))
    const gap = 10

    const totalW = cols * cellSize + (cols - 1) * gap
    const totalH = rows * cellSize + (rows - 1) * gap
    const startX = (width - totalW) / 2
    const startY = (height - totalH) / 2

    // Parse hex to rgb for opacity support
    const hexToComponents = (hex: string) => ({
      r: parseInt(hex.slice(1, 3), 16),
      g: parseInt(hex.slice(3, 5), 16),
      b: parseInt(hex.slice(5, 7), 16),
    })
    const accent = hexToComponents(config.color_acento)

    const circles = Array.from({ length: config.total_sellos }).map((_, i) => {
      const col = i % cols
      const row = Math.floor(i / cols)
      const cx = startX + col * (cellSize + gap) + cellSize / 2
      const cy = startY + row * (cellSize + gap) + cellSize / 2
      const filled = i < actuales
      const fill = filled
        ? `rgb(${accent.r},${accent.g},${accent.b})`
        : `rgba(255,255,255,0.18)`
      const innerR = cellSize * 0.25
      return `
        <circle cx="${cx}" cy="${cy}" r="${cellSize / 2}" fill="${fill}" />
        ${filled ? `<circle cx="${cx}" cy="${cy}" r="${innerR}" fill="rgba(0,0,0,0.15)" />` : ''}
      `
    }).join('')

    const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${width}" height="${height}" fill="${config.color_primario}"/>
      ${circles}
    </svg>`

    const sharpMod = (await import('sharp')).default
    return await sharpMod(Buffer.from(svg)).png().toBuffer()
  } catch {
    return null
  }
}

export async function GET(
  _req: NextRequest,
  { params }: { params: { cardId: string } }
) {
  const certPem = process.env.APPLE_PASS_CERT_PEM
  const keyPem = process.env.APPLE_PASS_KEY_PEM
  const teamId = process.env.APPLE_TEAM_ID
  const passTypeId = process.env.APPLE_PASS_TYPE_ID

  if (!certPem || !keyPem || !teamId || !passTypeId) {
    return NextResponse.json(
      { error: 'Apple Wallet no configurado. Contacta con el soporte de Fielo.' },
      { status: 503 }
    )
  }

  const supabase = getSupabase()
  if (!supabase) return NextResponse.json({ error: 'Error de servidor' }, { status: 500 })

  const { data: tarjeta } = await supabase
    .from('tarjetas_cliente')
    .select('*, config:tarjetas_config(*)')
    .eq('id', params.cardId)
    .single()

  if (!tarjeta) return NextResponse.json({ error: 'Tarjeta no encontrada' }, { status: 404 })

  const config = tarjeta.config

  try {
    const { PKPass } = await import('passkit-generator')

    const hexToRgb = (hex: string) => {
      const r = parseInt(hex.slice(1, 3), 16)
      const g = parseInt(hex.slice(3, 5), 16)
      const b = parseInt(hex.slice(5, 7), 16)
      return `rgb(${r}, ${g}, ${b})`
    }

    // Build visual stamp progress: filled emoji + empty circles
    const total = config.total_sellos as number
    const actuales = tarjeta.sellos_actuales as number
    const emoji = config.emoji_sello as string

    // Split into rows of 5 for readability
    const stampsPerRow = 5
    const rows: string[] = []
    for (let row = 0; row < Math.ceil(total / stampsPerRow); row++) {
      const rowStart = row * stampsPerRow
      const rowEnd = Math.min(rowStart + stampsPerRow, total)
      const rowStr = Array.from({ length: rowEnd - rowStart })
        .map((_, i) => rowStart + i < actuales ? emoji : '○')
        .join(' ')
      rows.push(rowStr)
    }
    const progresoVisual = rows.join('\n')
    const sellosTexto = `${actuales} / ${total}`

    // Fetch logo if available
    const logoBuffer = config.logo_url ? await fetchLogoBuffer(config.logo_url as string) : null

    // Generate stamp grid strip image (best-effort, skip if fails)
    const stripBuffer = await generateStripPng(
      {
        color_primario: config.color_primario as string,
        color_acento: config.color_acento as string,
        total_sellos: total,
      },
      actuales
    )

    // Determine text color (white vs black) based on background lightness
    const bgColor = config.color_primario as string
    const r = parseInt(bgColor.slice(1, 3), 16)
    const g = parseInt(bgColor.slice(3, 5), 16)
    const b = parseInt(bgColor.slice(5, 7), 16)
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
    const fgColor = luminance > 0.5 ? 'rgb(0,0,0)' : 'rgb(255,255,255)'

    const passJson = {
      formatVersion: 1,
      passTypeIdentifier: passTypeId,
      serialNumber: tarjeta.id,
      teamIdentifier: teamId,
      organizationName: config.negocio_nombre ?? 'Fielo',
      description: config.nombre,
      logoText: config.negocio_nombre ?? config.nombre,
      foregroundColor: fgColor,
      backgroundColor: hexToRgb(config.color_primario),
      labelColor: hexToRgb(config.color_acento),
      storeCard: {
        primaryFields: [
          { key: 'stamps', label: 'SELLOS', value: sellosTexto },
        ],
        secondaryFields: [
          { key: 'reward', label: 'RECOMPENSA', value: config.recompensa },
          { key: 'name', label: 'CLIENTE', value: `${tarjeta.nombre ?? ''} ${tarjeta.apellido ?? ''}`.trim() || '—' },
        ],
        auxiliaryFields: [
          { key: 'progress', label: 'PROGRESO', value: progresoVisual },
        ],
        backFields: [
          { key: 'info', label: 'Programa', value: `${config.nombre} — Muestra este pase para sellar tu tarjeta.` },
          { key: 'reward_back', label: 'Recompensa', value: `${total} sellos = ${config.recompensa}` },
          { key: 'terms', label: 'Condiciones', value: 'Los sellos no son transferibles ni canjeables por dinero.' },
          ...(tarjeta.email ? [{ key: 'email', label: 'Email', value: tarjeta.email }] : []),
          ...(tarjeta.telefono ? [{ key: 'tel', label: 'Teléfono', value: tarjeta.telefono }] : []),
        ],
      },
      barcode: {
        message: `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://fielo.app'}/c/${tarjeta.id}`,
        format: 'PKBarcodeFormatQR',
        messageEncoding: 'iso-8859-1',
        altText: tarjeta.id.slice(0, 8).toUpperCase(),
      },
      ...(config.negocio_lat && config.negocio_lng ? {
        locations: [
          {
            latitude: config.negocio_lat,
            longitude: config.negocio_lng,
            relevantText: config.notif_cercania ?? '¡Estás cerca! Visítanos hoy 👋',
          },
        ],
      } : {}),
    }

    // Normalize PEM: handle both raw PEM and base64-encoded PEM, fix escaped newlines
    const normalizePem = (val: string) => {
      const trimmed = val.trim()
      const decoded = trimmed.startsWith('-----')
        ? trimmed
        : Buffer.from(trimmed, 'base64').toString('utf-8')
      return decoded.replace(/\\n/g, '\n').replace(/\r\n/g, '\n')
    }

    const certStr = normalizePem(certPem)
    const keyStr = normalizePem(keyPem)
    const wwdrRaw = process.env.APPLE_WWDR_CERT ?? ''
    const wwdrStr = normalizePem(wwdrRaw)

    console.log('[pkpass] cert line1:', certStr.split('\n')[0])
    console.log('[pkpass] key line1:', keyStr.split('\n')[0])
    console.log('[pkpass] wwdr line1:', wwdrStr.split('\n')[0])

    const passFiles: Record<string, Buffer> = {
      'pass.json': Buffer.from(JSON.stringify(passJson)),
      'icon.png': logoBuffer ?? ICON_PNG,
      'icon@2x.png': logoBuffer ?? ICON_PNG,
    }
    if (stripBuffer) {
      passFiles['strip.png'] = stripBuffer
      passFiles['strip@2x.png'] = stripBuffer
    }
    if (logoBuffer) {
      passFiles['logo.png'] = logoBuffer
      passFiles['logo@2x.png'] = logoBuffer
    }

    const pass = new PKPass(
      passFiles,
      {
        signerCert: certStr,
        signerKey: keyStr,
        wwdr: wwdrStr,
      }
    )

    const buffer = await pass.getAsBuffer()

    return new NextResponse(buffer as unknown as BodyInit, {
      headers: {
        'Content-Type': 'application/vnd.apple.pkpass',
        'Content-Disposition': `attachment; filename="fielo-${tarjeta.id.slice(0, 8)}.pkpass"`,
      },
    })
  } catch (err) {
    console.error('[pkpass] generation error:', err)
    return NextResponse.json({ error: 'Error al generar el pase' }, { status: 500 })
  }
}
