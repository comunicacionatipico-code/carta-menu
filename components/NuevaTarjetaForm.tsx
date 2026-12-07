'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

type Config = {
  id: string
  nombre: string
  total_sellos: number
  recompensa: string
  color_primario: string
  color_acento: string
  emoji_sello: string
}

export default function NuevaTarjetaForm({ config }: { config: Config }) {
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setCargando(true)
    setError('')

    const res = await fetch('/api/fidelizacion/tarjeta', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ config_id: config.id, nombre, email }),
    })

    const data = await res.json()

    if (res.ok) {
      router.push(`/c/${data.tarjeta_id}`)
    } else {
      setError(data.error ?? 'Error al crear la tarjeta')
      setCargando(false)
    }
  }

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-12"
      style={{ backgroundColor: config.color_primario }}
    >
      <div className="text-center mb-8">
        <p className="text-5xl mb-4">{config.emoji_sello}</p>
        <h1 className="text-2xl font-bold text-white mb-1">{config.nombre}</h1>
        <p className="text-sm" style={{ color: 'rgba(255,255,255,0.5)' }}>
          Consigue tu tarjeta de fidelización
        </p>
      </div>

      {/* Preview */}
      <div
        className="w-full max-w-xs rounded-2xl p-5 mb-8 text-center"
        style={{ backgroundColor: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)' }}
      >
        <p className="text-white font-semibold mb-1">{config.recompensa}</p>
        <p className="text-sm" style={{ color: 'rgba(255,255,255,0.5)' }}>
          con {config.total_sellos} sellos
        </p>
        <div className="flex justify-center gap-1.5 mt-3">
          {Array.from({ length: Math.min(config.total_sellos, 10) }).map((_, i) => (
            <div
              key={i}
              className="w-6 h-6 rounded-full"
              style={{ backgroundColor: 'rgba(255,255,255,0.15)' }}
            />
          ))}
        </div>
      </div>

      <div
        className="w-full max-w-xs rounded-2xl px-6 py-7"
        style={{ backgroundColor: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)' }}
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="text-xs uppercase tracking-widest mb-1.5 block" style={{ color: 'rgba(255,255,255,0.4)' }}>
              Tu nombre <span style={{ color: 'rgba(255,255,255,0.3)' }}>(opcional)</span>
            </label>
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej: María"
              className="w-full rounded-xl px-4 py-3 text-sm outline-none border"
              style={{
                backgroundColor: 'rgba(0,0,0,0.3)',
                color: 'white',
                borderColor: 'rgba(255,255,255,0.1)',
              }}
            />
          </div>

          <div>
            <label className="text-xs uppercase tracking-widest mb-1.5 block" style={{ color: 'rgba(255,255,255,0.4)' }}>
              Email <span style={{ color: 'rgba(255,255,255,0.3)' }}>(para recuperar tu tarjeta)</span>
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="hola@ejemplo.com"
              autoComplete="email"
              className="w-full rounded-xl px-4 py-3 text-sm outline-none border"
              style={{
                backgroundColor: 'rgba(0,0,0,0.3)',
                color: 'white',
                borderColor: 'rgba(255,255,255,0.1)',
              }}
            />
          </div>

          {error && <p className="text-red-400 text-sm text-center">{error}</p>}

          <button
            type="submit"
            disabled={cargando}
            className="w-full font-bold py-3.5 rounded-xl text-sm mt-1 transition-opacity disabled:opacity-50"
            style={{ backgroundColor: config.color_acento, color: config.color_primario }}
          >
            {cargando ? 'Creando...' : `Crear mi tarjeta ${config.emoji_sello}`}
          </button>
        </form>
      </div>

      <p className="text-xs mt-6" style={{ color: 'rgba(255,255,255,0.2)' }}>
        fielo.app
      </p>
    </div>
  )
}
