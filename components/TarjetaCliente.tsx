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
}

type Tarjeta = {
  id: string
  nombre: string | null
  sellos_actuales: number
  tarjetas_completadas: number
  config: Config
}

export default function TarjetaCliente({ tarjeta }: { tarjeta: Tarjeta }) {
  const { config } = tarjeta
  const [qrUrl, setQrUrl] = useState('')
  const [copiado, setCopiado] = useState(false)

  const cardUrl = typeof window !== 'undefined'
    ? window.location.href
    : `https://fielo.app/c/${tarjeta.id}`

  useEffect(() => {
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

  const sellos = tarjeta.sellos_actuales
  const total = config.total_sellos
  const progreso = Math.round((sellos / total) * 100)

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
        {tarjeta.nombre && (
          <p className="text-sm mt-1" style={{ color: 'rgba(255,255,255,0.6)' }}>
            {tarjeta.nombre}
          </p>
        )}
      </div>

      {/* Card visual */}
      <div
        className="w-full max-w-sm rounded-3xl p-6 mb-6 shadow-2xl"
        style={{ backgroundColor: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)' }}
      >
        {/* Progress */}
        <div className="flex items-baseline justify-between mb-4">
          <span className="text-white font-bold text-3xl">{sellos}</span>
          <span className="text-sm" style={{ color: 'rgba(255,255,255,0.5)' }}>
            de {total} sellos
          </span>
        </div>

        {/* Progress bar */}
        <div className="h-2 rounded-full mb-6" style={{ backgroundColor: 'rgba(255,255,255,0.15)' }}>
          <div
            className="h-2 rounded-full transition-all duration-500"
            style={{ width: `${progreso}%`, backgroundColor: config.color_acento }}
          />
        </div>

        {/* Stamp grid */}
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(total, 5)}, 1fr)` }}>
          {Array.from({ length: total }).map((_, i) => {
            const filled = i < sellos
            return (
              <div
                key={i}
                className="aspect-square rounded-xl flex items-center justify-center text-xl transition-all duration-300"
                style={{
                  backgroundColor: filled ? config.color_acento : 'rgba(255,255,255,0.08)',
                  transform: filled ? 'scale(1.05)' : 'scale(1)',
                }}
              >
                {filled ? config.emoji_sello : ''}
              </div>
            )
          })}
        </div>

        {/* Reward */}
        <div
          className="mt-5 rounded-2xl p-4 text-center"
          style={{ backgroundColor: 'rgba(0,0,0,0.2)' }}
        >
          <p className="text-xs uppercase tracking-widest mb-1" style={{ color: `${config.color_acento}99` }}>
            Recompensa
          </p>
          <p className="text-white font-semibold text-sm">{config.recompensa}</p>
          {config.tipo_recompensa !== 'tarjeta_completa' && config.recompensa_por_sello && (
            <p className="text-xs mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>
              Cada {config.cada_n_sellos} sellos: {config.recompensa_por_sello}
            </p>
          )}
        </div>

        {tarjeta.tarjetas_completadas > 0 && (
          <p className="text-center text-xs mt-3" style={{ color: `${config.color_acento}` }}>
            🎉 {tarjeta.tarjetas_completadas} tarjeta{tarjeta.tarjetas_completadas !== 1 ? 's' : ''} completada{tarjeta.tarjetas_completadas !== 1 ? 's' : ''}
          </p>
        )}
      </div>

      {/* QR para que el negocio lo selle */}
      <div
        className="w-full max-w-sm rounded-3xl p-6 text-center"
        style={{ backgroundColor: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)' }}
      >
        <p className="text-xs uppercase tracking-widest mb-4" style={{ color: 'rgba(255,255,255,0.4)' }}>
          Muéstrale este QR al negocio
        </p>
        {qrUrl && (
          <div className="flex justify-center mb-4">
            <div className="rounded-2xl overflow-hidden bg-white p-3">
              <img src={qrUrl} alt="QR de tu tarjeta" width={160} height={160} />
            </div>
          </div>
        )}
        <button
          onClick={copiarEnlace}
          className="text-xs px-4 py-2 rounded-full transition-colors"
          style={{
            backgroundColor: copiado ? config.color_acento : 'rgba(255,255,255,0.1)',
            color: copiado ? config.color_primario : 'rgba(255,255,255,0.6)',
          }}
        >
          {copiado ? '✓ Enlace copiado' : 'Copiar enlace'}
        </button>
      </div>

      <p className="text-xs mt-8" style={{ color: 'rgba(255,255,255,0.2)' }}>
        fielo.app
      </p>
    </div>
  )
}
