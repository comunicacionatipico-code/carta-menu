'use client'

import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

type Config = {
  id: string
  nombre: string
  total_sellos: number
  recompensa: string
  tipo_recompensa: string
  recompensa_por_sello: string | null
  cada_n_sellos: number | null
  color_primario: string
  color_acento: string
  emoji_sello: string
  negocio_nombre: string | null
  logo_url: string | null
}

type Tarjeta = {
  id: string
  nombre: string | null
  apellido: string | null
  sellos_actuales: number
  tarjetas_completadas: number
  acepta_notificaciones: boolean
  config: Config
}

export default function TarjetaCliente({ tarjeta }: { tarjeta: Tarjeta }) {
  const { config } = tarjeta
  const [qrUrl, setQrUrl] = useState('')
  const [copiado, setCopiado] = useState(false)
  const [walletDisponible, setWalletDisponible] = useState<boolean | null>(null)

  const cardUrl = typeof window !== 'undefined'
    ? window.location.href
    : `https://fielo.app/c/${tarjeta.id}`

  useEffect(() => {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
    setWalletDisponible(isIOS)

    QRCode.toDataURL(cardUrl, {
      width: 200,
      margin: 2,
      color: { dark: config.color_primario, light: '#ffffff' },
    }).then(setQrUrl)
  }, [cardUrl, config.color_primario])

  const copiarEnlace = async () => {
    await navigator.clipboard.writeText(cardUrl)
    setCopiado(true)
    setTimeout(() => setCopiado(false), 2000)
  }

  const descargarWallet = () => {
    window.location.href = `/api/fidelizacion/pkpass/${tarjeta.id}`
  }

  const sellos = tarjeta.sellos_actuales
  const total = config.total_sellos
  const progreso = Math.round((sellos / total) * 100)
  const nombreCompleto = [tarjeta.nombre, tarjeta.apellido].filter(Boolean).join(' ')
  const cols = Math.min(total, 5)

  // Luminance check for text color
  const r = parseInt(config.color_primario.slice(1, 3), 16)
  const g = parseInt(config.color_primario.slice(3, 5), 16)
  const b = parseInt(config.color_primario.slice(5, 7), 16)
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  const textColor = lum > 0.5 ? 'rgba(0,0,0,0.9)' : 'rgba(255,255,255,0.9)'
  const textMuted = lum > 0.5 ? 'rgba(0,0,0,0.4)' : 'rgba(255,255,255,0.4)'
  const cardBg = lum > 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.1)'
  const cardBorder = lum > 0.5 ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.15)'

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-start py-10 px-4"
      style={{ backgroundColor: config.color_primario }}
    >
      {/* Header con logo */}
      <div className="text-center mb-6 w-full max-w-sm">
        {config.logo_url ? (
          <div className="flex justify-center mb-3">
            <div className="w-20 h-20 rounded-2xl overflow-hidden bg-white/10 flex items-center justify-center p-1.5 shadow-lg">
              <img src={config.logo_url} alt={config.negocio_nombre ?? config.nombre} className="w-full h-full object-contain" />
            </div>
          </div>
        ) : (
          <p className="text-5xl mb-3">{config.emoji_sello}</p>
        )}
        {config.negocio_nombre && (
          <h1 className="text-xl font-bold mb-0.5" style={{ color: textColor }}>{config.negocio_nombre}</h1>
        )}
        <p className="text-sm font-medium" style={{ color: textMuted }}>{config.nombre}</p>
        {nombreCompleto && (
          <p className="text-sm mt-1.5 font-semibold" style={{ color: textColor }}>{nombreCompleto}</p>
        )}
      </div>

      {/* Tarjeta física */}
      <div
        className="w-full max-w-sm rounded-3xl p-6 mb-5 shadow-2xl"
        style={{ backgroundColor: cardBg, border: `1px solid ${cardBorder}`, backdropFilter: 'blur(10px)' }}
      >
        {/* Contador y progreso */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-baseline gap-1.5">
            <span className="font-bold text-4xl" style={{ color: textColor }}>{sellos}</span>
            <span className="text-sm" style={{ color: textMuted }}>/ {total} sellos</span>
          </div>
          <span className="text-xs font-semibold px-3 py-1.5 rounded-full" style={{ backgroundColor: config.color_acento, color: config.color_primario }}>
            {total - sellos === 0 ? '¡Completa!' : `Faltan ${total - sellos}`}
          </span>
        </div>

        {/* Barra de progreso */}
        <div className="h-1.5 rounded-full mb-5" style={{ backgroundColor: lum > 0.5 ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.12)' }}>
          <div
            className="h-1.5 rounded-full transition-all duration-700"
            style={{ width: `${progreso}%`, backgroundColor: config.color_acento }}
          />
        </div>

        {/* Cuadrícula de sellos - estilo referencia Pinterest */}
        <div
          className="grid gap-2.5 mb-5"
          style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
        >
          {Array.from({ length: total }).map((_, i) => {
            const filled = i < sellos
            return (
              <div
                key={i}
                className="aspect-square rounded-xl flex items-center justify-center transition-all duration-300"
                style={{
                  backgroundColor: filled ? config.color_acento : (lum > 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.1)'),
                  minHeight: 56,
                  transform: filled ? 'scale(1.04)' : 'scale(1)',
                }}
              >
                <span
                  className="text-2xl leading-none select-none"
                  style={{ opacity: filled ? 1 : 0.2 }}
                >
                  {config.emoji_sello}
                </span>
              </div>
            )
          })}
        </div>

        {/* Recompensa */}
        <div
          className="rounded-2xl p-4 text-center"
          style={{ backgroundColor: lum > 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(0,0,0,0.2)' }}
        >
          <p className="text-xs uppercase tracking-widest mb-1" style={{ color: `${config.color_acento}99` }}>
            Recompensa
          </p>
          <p className="font-semibold text-sm" style={{ color: textColor }}>{config.recompensa}</p>
          {config.tipo_recompensa !== 'tarjeta_completa' && config.recompensa_por_sello && (
            <p className="text-xs mt-1" style={{ color: textMuted }}>
              Cada {config.cada_n_sellos} sellos: {config.recompensa_por_sello}
            </p>
          )}
        </div>

        {tarjeta.tarjetas_completadas > 0 && (
          <p className="text-center text-xs mt-3 font-medium" style={{ color: config.color_acento }}>
            🎉 {tarjeta.tarjetas_completadas} tarjeta{tarjeta.tarjetas_completadas !== 1 ? 's' : ''} completada{tarjeta.tarjetas_completadas !== 1 ? 's' : ''}
          </p>
        )}
      </div>

      {/* Apple Wallet */}
      {walletDisponible && (
        <button
          onClick={descargarWallet}
          className="w-full max-w-sm mb-4 flex items-center justify-center gap-2.5 py-3.5 rounded-2xl font-semibold text-sm transition-opacity hover:opacity-90"
          style={{ backgroundColor: '#000000', color: '#ffffff', border: '1px solid rgba(255,255,255,0.15)' }}
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M15.5 2H4.5C3.4 2 2.5 2.9 2.5 4V16C2.5 17.1 3.4 18 4.5 18H15.5C16.6 18 17.5 17.1 17.5 16V4C17.5 2.9 16.6 2 15.5 2Z" fill="white" fillOpacity="0.15"/>
            <path d="M7 9.5H13M7 12.5H10.5" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
            <circle cx="10" cy="6.5" r="1.5" fill="white" fillOpacity="0.7"/>
          </svg>
          Añadir a Apple Wallet
        </button>
      )}

      {/* QR para sellar */}
      <div
        className="w-full max-w-sm rounded-3xl p-6 text-center"
        style={{ backgroundColor: cardBg, border: `1px solid ${cardBorder}` }}
      >
        <p className="text-xs uppercase tracking-widest mb-4" style={{ color: textMuted }}>
          Muéstrale este QR al negocio para sellar
        </p>
        {qrUrl && (
          <div className="flex justify-center mb-4">
            <div className="rounded-2xl overflow-hidden bg-white p-3 shadow-lg">
              <img src={qrUrl} alt="QR de tu tarjeta" width={160} height={160} />
            </div>
          </div>
        )}
        <div className="flex gap-2 justify-center">
          <button
            onClick={copiarEnlace}
            className="text-xs px-4 py-2 rounded-full transition-all"
            style={{
              backgroundColor: copiado ? config.color_acento : (lum > 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.1)'),
              color: copiado ? config.color_primario : textColor,
            }}
          >
            {copiado ? '✓ Copiado' : 'Copiar enlace'}
          </button>
          <button
            onClick={() => {
              if (navigator.share) navigator.share({ title: config.nombre, url: cardUrl })
            }}
            className="text-xs px-4 py-2 rounded-full"
            style={{ backgroundColor: lum > 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.1)', color: textColor }}
          >
            Compartir
          </button>
        </div>
      </div>

      <p className="text-xs mt-8" style={{ color: textMuted, opacity: 0.4 }}>fielo.app</p>
    </div>
  )
}
