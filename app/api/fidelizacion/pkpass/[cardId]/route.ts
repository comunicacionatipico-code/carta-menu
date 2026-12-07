import { NextRequest, NextResponse } from 'next/server'
import { getSupabase } from '@/lib/supabase'

// Apple Wallet .pkpass generation
// Requires env vars: APPLE_PASS_CERT_P12 (base64), APPLE_PASS_CERT_PASSWORD, APPLE_TEAM_ID, APPLE_PASS_TYPE_ID
export async function GET(
  _req: NextRequest,
  { params }: { params: { cardId: string } }
) {
  // Check if Apple Wallet is configured
  const certBase64 = process.env.APPLE_PASS_CERT_P12
  const teamId = process.env.APPLE_TEAM_ID
  const passTypeId = process.env.APPLE_PASS_TYPE_ID

  if (!certBase64 || !teamId || !passTypeId) {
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

    const certPassword = process.env.APPLE_PASS_CERT_PASSWORD ?? ''
    const certBuffer = Buffer.from(certBase64, 'base64')

    // Hex color helper
    const hexToRgb = (hex: string) => {
      const r = parseInt(hex.slice(1, 3), 16)
      const g = parseInt(hex.slice(3, 5), 16)
      const b = parseInt(hex.slice(5, 7), 16)
      return `rgb(${r}, ${g}, ${b})`
    }

    const sellosTexto = `${tarjeta.sellos_actuales} / ${config.total_sellos}`
    const progreso = Array.from({ length: config.total_sellos as number })
      .map((_, i) => i < (tarjeta.sellos_actuales as number) ? config.emoji_sello : '○')
      .join(' ')

    const passJson = {
      formatVersion: 1 as const,
      passTypeIdentifier: passTypeId,
      serialNumber: tarjeta.id,
      teamIdentifier: teamId,
      organizationName: 'Fielo',
      description: config.nombre,
      logoText: config.nombre,
      foregroundColor: 'rgb(255,255,255)',
      backgroundColor: hexToRgb(config.color_primario),
      labelColor: hexToRgb(config.color_acento),
      storeCard: {
        primaryFields: [
          { key: 'stamps', label: 'SELLOS', value: sellosTexto },
        ],
        secondaryFields: [
          { key: 'reward', label: 'RECOMPENSA', value: config.recompensa },
          { key: 'name', label: 'CLIENTE', value: `${tarjeta.nombre} ${tarjeta.apellido ?? ''}`.trim() },
        ],
        auxiliaryFields: [
          { key: 'progress', label: 'PROGRESO', value: progreso },
        ],
        backFields: [
          { key: 'info', label: 'Información', value: `Tarjeta de fidelización ${config.nombre}. Muestra este pase para sellar tu tarjeta.` },
          { key: 'terms', label: 'Condiciones', value: 'Programa de fidelización gestionado por Fielo (fielo.app). Los sellos no son transferibles ni canjeables por dinero.' },
          ...(tarjeta.email ? [{ key: 'email', label: 'Email', value: tarjeta.email }] : []),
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

    const pass = new PKPass(
      {
        'pass.json': Buffer.from(JSON.stringify(passJson)),
      },
      {
        signerCert: certBuffer,
        signerKey: certBuffer,
        signerKeyPassphrase: certPassword,
        wwdr: Buffer.from(process.env.APPLE_WWDR_CERT ?? '', 'base64'),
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
