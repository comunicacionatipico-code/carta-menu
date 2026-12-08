import { NextRequest, NextResponse } from 'next/server'
import { getSupabase } from '@/lib/supabase'
import { deflateSync } from 'zlib'

export const runtime = 'nodejs'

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

function hexToRgbArr(hex: string): [number, number, number] {
  return [parseInt(hex.slice(1,3),16), parseInt(hex.slice(3,5),16), parseInt(hex.slice(5,7),16)]
}

function makePngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0)
  const typeB = Buffer.from(type, 'ascii')
  const crcBuf = Buffer.concat([typeB, data])
  let crc = 0xffffffff
  for (let i = 0; i < crcBuf.length; i++) {
    crc ^= crcBuf[i]
    for (let j = 0; j < 8; j++) crc = (crc & 1) ? (0xedb88320 ^ (crc >>> 1)) : (crc >>> 1)
  }
  crc ^= 0xffffffff
  const crcOut = Buffer.alloc(4); crcOut.writeUInt32BE(crc >>> 0, 0)
  return Buffer.concat([len, typeB, data, crcOut])
}

function encodePng(rgba: Buffer, width: number, height: number): Buffer {
  const stride = width * 4
  const raw = Buffer.alloc((stride + 1) * height)
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride)
  }
  const compressed = deflateSync(raw, { level: 6 })
  const ihdrData = Buffer.alloc(13)
  ihdrData.writeUInt32BE(width, 0); ihdrData.writeUInt32BE(height, 4)
  ihdrData[8] = 8; ihdrData[9] = 6
  return Buffer.concat([
    Buffer.from([137,80,78,71,13,10,26,10]),
    makePngChunk('IHDR', ihdrData),
    makePngChunk('IDAT', compressed),
    makePngChunk('IEND', Buffer.alloc(0)),
  ])
}

function drawCircle(rgba: Buffer, width: number, height: number, cx: number, cy: number, r: number, cr: number, cg: number, cb: number, ca: number) {
  const r2 = r * r
  for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(height - 1, Math.ceil(cy + r)); y++) {
    for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(width - 1, Math.ceil(cx + r)); x++) {
      const dist2 = (x - cx) ** 2 + (y - cy) ** 2
      if (dist2 <= r2) {
        const aa = Math.max(0, Math.min(1, (r - Math.sqrt(dist2)) * 2))
        const idx = (y * width + x) * 4
        const a = (ca / 255) * aa
        rgba[idx]   = Math.round(rgba[idx]   * (1 - a) + cr * a)
        rgba[idx+1] = Math.round(rgba[idx+1] * (1 - a) + cg * a)
        rgba[idx+2] = Math.round(rgba[idx+2] * (1 - a) + cb * a)
        rgba[idx+3] = 255
      }
    }
  }
}

function generateStripPng(config: {
  color_primario: string
  color_acento: string
  total_sellos: number
}, actuales: number): Buffer {
  const W = 750, H = 246
  const [bgR, bgG, bgB] = hexToRgbArr(config.color_primario)
  const [acR, acG, acB] = hexToRgbArr(config.color_acento)

  const rgba = Buffer.alloc(W * H * 4)
  for (let i = 0; i < W * H; i++) {
    rgba[i*4] = bgR; rgba[i*4+1] = bgG; rgba[i*4+2] = bgB; rgba[i*4+3] = 255
  }

  // Circles grid with safe padding to prevent edge clipping
  const cols = Math.min(config.total_sellos, 5)
  const rows = Math.ceil(config.total_sellos / cols)
  const padX = 100  // wide margin so circles don't touch card edges
  const padY = 30
  const availW = W - padX * 2
  const availH = H - padY * 2
  const maxR = Math.floor(Math.min(availW / cols, availH / rows) / 2) - 8
  const r = Math.min(44, Math.max(16, maxR))
  const gapX = cols > 1 ? Math.floor((availW - cols * r * 2) / (cols - 1)) : 0
  const gapY = rows > 1 ? Math.floor((availH - rows * r * 2) / (rows - 1)) : 0
  const totalW = cols * r * 2 + Math.max(cols - 1, 0) * gapX
  const totalH = rows * r * 2 + Math.max(rows - 1, 0) * gapY
  const sx = (W - totalW) / 2 + r
  const sy = (H - totalH) / 2 + r

  for (let i = 0; i < config.total_sellos; i++) {
    const col = i % cols, row = Math.floor(i / cols)
    const cx = Math.round(sx + col * (r * 2 + gapX))
    const cy = Math.round(sy + row * (r * 2 + gapY))
    if (i < actuales) {
      drawCircle(rgba, W, H, cx, cy, r, acR, acG, acB, 255)
      drawCircle(rgba, W, H, cx, cy, Math.round(r * 0.3), Math.max(0,acR-50), Math.max(0,acG-50), Math.max(0,acB-50), 100)
    } else {
      drawCircle(rgba, W, H, cx, cy, r, 255, 255, 255, 40)
    }
  }

  return encodePng(rgba, W, H)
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

    // Generate stamp grid strip image (pure JS PNG, no native deps)
    const stripBuffer = generateStripPng(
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
        headerFields: [
          { key: 'stamps', label: 'SELLOS', value: sellosTexto },
        ],
        secondaryFields: [
          { key: 'reward', label: 'RECOMPENSA', value: config.recompensa },
          { key: 'name', label: 'CLIENTE', value: `${tarjeta.nombre ?? ''} ${tarjeta.apellido ?? ''}`.trim() || '—' },
        ],
        backFields: [
          { key: 'info', label: 'Programa', value: `${config.nombre} — Muestra este pase para sellar tu tarjeta.` },
          { key: 'reward_back', label: 'Recompensa', value: `${total} sellos = ${config.recompensa}` },
          { key: 'terms', label: 'Condiciones', value: 'Los sellos no son transferibles ni canjeables por dinero.' },
          ...(tarjeta.email ? [{ key: 'email', label: 'Email', value: tarjeta.email }] : []),
          ...(tarjeta.telefono ? [{ key: 'tel', label: 'Teléfono', value: tarjeta.telefono }] : []),
        ],
      },
      barcodes: [{
        message: `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://fielo.app'}/c/${tarjeta.id}`,
        format: 'PKBarcodeFormatQR',
        messageEncoding: 'iso-8859-1',
        altText: tarjeta.id.slice(0, 8).toUpperCase(),
      }],
      ...((() => {
        const locs: Array<{ latitude: number; longitude: number; relevantText: string; relevantDistance?: number }> = []
        if (config.negocio_lat && config.negocio_lng) {
          locs.push({
            latitude: config.negocio_lat as number,
            longitude: config.negocio_lng as number,
            relevantText: config.notif_cercania ?? '¡Estás cerca! Visítanos hoy 👋',
            relevantDistance: ((config.notif_radio_km as number | null) ?? 0.5) * 1000,
          })
        }
        const notifs = config.notificaciones as Array<{ lat: number; lng: number; radio_km: number; mensaje: string }> | null
        if (Array.isArray(notifs)) {
          for (let ni = 0; ni < notifs.length; ni++) {
            const n = notifs[ni]
            if (n.lat && n.lng) {
              locs.push({
                latitude: n.lat,
                longitude: n.lng,
                relevantText: n.mensaje ?? '¡Estás cerca! Visítanos hoy 👋',
                relevantDistance: (n.radio_km ?? 0.5) * 1000,
              })
            }
          }
        }
        return locs.length > 0 ? { locations: locs.slice(0, 10) } : {}
      })()),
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
    passFiles['strip.png'] = stripBuffer
    passFiles['strip@2x.png'] = stripBuffer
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
