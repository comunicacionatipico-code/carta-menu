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
    // Check if on iOS (Apple Wallet available)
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

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-start py-10 px-4"
      style={{ backgroundColor: config.color_primario }}
    >
      {/* Header */}
      <div className="text-center mb-8">
        <p className="text-xs uppercase tracking-widest mb-2" style={{ color: `${config.color_acento}99` }}>
          Tarjeta de fidelización
        </p>
        <h1 className="text-2xl font-bold text-white">{config.nombre}</h1>
        {config.negocio_nombre && (
          <p className="text-sm mt-0.5" style={{ color: 'rgba(255,255,255,0.4)' }}>{config.negocio_nombre}</p>
        )}
        {nombreCompleto && (
          <p className="text-sm mt-1 font-medium" style={{ color: 'rgba(255,255,255,0.7)' }}>
            {nombreCompleto}
          </p>
        )}
      </div>

      {/* Card visual */}
      <div
        className="w-full max-w-sm rounded-3xl p-6 mb-5 shadow-2xl"
        style={{ backgroundColor: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)' }}
      >
        {/* Progress numbers */}
        <div className="flex items-baseline justify-between mb-4">
          <div>
            <span className="text-white font-bold text-4xl">{sellos}</span>
            <span className="text-sm ml-1" style={{ color: 'rgba(255,255,255,0.4)' }}>sellos</span>
          </div>
          <span className="text-sm font-medium" style={{ color: config.color_acento }}>
            {total - sellos} para la recompensa
          </span>
        </div>

        {/* Progress bar */}
        <div className="h-1.5 rounded-full mb-5" style={{ backgroundColor: 'rgba(255,255,255,0.12)' }}>
          <div
            className="h-1.5 rounded-full transition-all duration-700"
            style={{ width: `${progreso}%`, backgroundColor: config.color_acento }}
          />
        </div>

        {/* Stamp grid */}
        <div
          className="grid gap-2"
          style={{ gridTemplateColumns: `repeat(${Math.min(total, 5)}, 1fr)` }}
        >
          {Array.from({ length: total }).map((_, i) => {
            const filled = i < sellos
            return (
              <div
                key={i}
                className="aspect-square rounded-xl flex items-center justify-center text-xl transition-all duration-300"
                style={{
                  backgroundColor: filled ? config.color_acento : 'rgba(255,255,255,0.08)',
                  transform: filled ? 'scale(1.04)' : 'scale(1)',
                }}
              >
                {filled ? config.emoji_sello : ''}
              </div>
            )
          })}
        </div>

        {/* Reward */}
        <div className="mt-5 rounded-2xl p-4" style={{ backgroundColor: 'rgba(0,0,0,0.2)' }}>
          <p className="text-xs uppercase tracking-widest mb-1 text-center" style={{ color: `${config.color_acento}80` }}>
            Recompensa
          </p>
          <p className="text-white font-semibold text-sm text-center">{config.recompensa}</p>
          {config.tipo_recompensa !== 'tarjeta_completa' && config.recompensa_por_sello && (
            <p className="text-xs mt-1 text-center" style={{ color: 'rgba(255,255,255,0.35)' }}>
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

      {/* Apple Wallet button */}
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

      {/* QR para que el negocio lo selle */}
      <div
        className="w-full max-w-sm rounded-3xl p-6 text-center"
        style={{ backgroundColor: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)' }}
      >
        <p className="text-xs uppercase tracking-widest mb-4" style={{ color: 'rgba(255,255,255,0.35)' }}>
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
              backgroundColor: copiado ? config.color_acento : 'rgba(255,255,255,0.1)',
              color: copiado ? config.color_primario : 'rgba(255,255,255,0.6)',
            }}
          >
            {copiado ? '✓ Copiado' : 'Copiar enlace'}
          </button>
          <button
            onClick={() => {
              if (navigator.share) {
                navigator.share({ title: config.nombre, url: cardUrl })
              }
            }}
            className="text-xs px-4 py-2 rounded-full"
            style={{ backgroundColor: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.6)' }}
          >
            Compartir
          </button>
        </div>
      </div>

      <p className="text-xs mt-8" style={{ color: 'rgba(255,255,255,0.15)' }}>fielo.app</p>
    </div>
  )
}
