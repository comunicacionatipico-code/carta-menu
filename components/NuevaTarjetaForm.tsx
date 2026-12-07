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
  negocio_nombre: string | null
}

export default function NuevaTarjetaForm({ config }: { config: Config }) {
  const [form, setForm] = useState({
    nombre: '',
    apellido: '',
    telefono: '',
    direccion: '',
    email: '',
    acepta_notificaciones: false,
  })
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  const set = (k: keyof typeof form, v: string | boolean) =>
    setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.nombre || !form.apellido || !form.telefono) {
      setError('Nombre, apellido y teléfono son obligatorios')
      return
    }
    setCargando(true)
    setError('')

    const res = await fetch('/api/fidelizacion/tarjeta', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ config_id: config.id, ...form }),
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
      className="min-h-screen flex flex-col items-center justify-start px-4 py-10"
      style={{ backgroundColor: config.color_primario }}
    >
      {/* Header */}
      <div className="text-center mb-7 w-full max-w-sm">
        <p className="text-5xl mb-3">{config.emoji_sello}</p>
        <h1 className="text-2xl font-bold text-white mb-1">{config.nombre}</h1>
        {config.negocio_nombre && (
          <p className="text-sm" style={{ color: 'rgba(255,255,255,0.5)' }}>{config.negocio_nombre}</p>
        )}
      </div>

      {/* Preview tarjeta */}
      <div
        className="w-full max-w-sm rounded-2xl p-5 mb-7 text-center"
        style={{ backgroundColor: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)' }}
      >
        <p className="text-white font-semibold mb-1">{config.recompensa}</p>
        <p className="text-sm mb-3" style={{ color: 'rgba(255,255,255,0.5)' }}>
          con {config.total_sellos} sellos
        </p>
        <div className="flex justify-center gap-1.5 flex-wrap">
          {Array.from({ length: Math.min(config.total_sellos, 10) }).map((_, i) => (
            <div
              key={i}
              className="w-7 h-7 rounded-full flex items-center justify-center text-sm"
              style={{ backgroundColor: 'rgba(255,255,255,0.12)' }}
            />
          ))}
          {config.total_sellos > 10 && (
            <span className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>+{config.total_sellos - 10} más</span>
          )}
        </div>
      </div>

      {/* Formulario */}
      <div
        className="w-full max-w-sm rounded-2xl px-6 py-7"
        style={{ backgroundColor: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.1)' }}
      >
        <h2 className="text-white font-semibold mb-5">Crear mi tarjeta</h2>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs uppercase tracking-widest mb-1.5 block" style={{ color: 'rgba(255,255,255,0.4)' }}>
                Nombre *
              </label>
              <input
                type="text"
                value={form.nombre}
                onChange={e => set('nombre', e.target.value)}
                required
                placeholder="María"
                className="w-full rounded-xl px-3 py-2.5 text-sm outline-none border"
                style={{ backgroundColor: 'rgba(255,255,255,0.08)', color: 'white', borderColor: 'rgba(255,255,255,0.1)' }}
              />
            </div>
            <div>
              <label className="text-xs uppercase tracking-widest mb-1.5 block" style={{ color: 'rgba(255,255,255,0.4)' }}>
                Apellido *
              </label>
              <input
                type="text"
                value={form.apellido}
                onChange={e => set('apellido', e.target.value)}
                required
                placeholder="García"
                className="w-full rounded-xl px-3 py-2.5 text-sm outline-none border"
                style={{ backgroundColor: 'rgba(255,255,255,0.08)', color: 'white', borderColor: 'rgba(255,255,255,0.1)' }}
              />
            </div>
          </div>

          <div>
            <label className="text-xs uppercase tracking-widest mb-1.5 block" style={{ color: 'rgba(255,255,255,0.4)' }}>
              Teléfono *
            </label>
            <input
              type="tel"
              value={form.telefono}
              onChange={e => set('telefono', e.target.value)}
              required
              placeholder="+34 600 000 000"
              autoComplete="tel"
              className="w-full rounded-xl px-4 py-2.5 text-sm outline-none border"
              style={{ backgroundColor: 'rgba(255,255,255,0.08)', color: 'white', borderColor: 'rgba(255,255,255,0.1)' }}
            />
          </div>

          <div>
            <label className="text-xs uppercase tracking-widest mb-1.5 block" style={{ color: 'rgba(255,255,255,0.4)' }}>
              Email <span style={{ color: 'rgba(255,255,255,0.3)' }}>(para recuperar la tarjeta)</span>
            </label>
            <input
              type="email"
              value={form.email}
              onChange={e => set('email', e.target.value)}
              placeholder="hola@ejemplo.com"
              autoComplete="email"
              className="w-full rounded-xl px-4 py-2.5 text-sm outline-none border"
              style={{ backgroundColor: 'rgba(255,255,255,0.08)', color: 'white', borderColor: 'rgba(255,255,255,0.1)' }}
            />
          </div>

          <div>
            <label className="text-xs uppercase tracking-widest mb-1.5 block" style={{ color: 'rgba(255,255,255,0.4)' }}>
              Dirección <span style={{ color: 'rgba(255,255,255,0.3)' }}>(opcional)</span>
            </label>
            <input
              type="text"
              value={form.direccion}
              onChange={e => set('direccion', e.target.value)}
              placeholder="Calle Mayor 1, Madrid"
              autoComplete="street-address"
              className="w-full rounded-xl px-4 py-2.5 text-sm outline-none border"
              style={{ backgroundColor: 'rgba(255,255,255,0.08)', color: 'white', borderColor: 'rgba(255,255,255,0.1)' }}
            />
          </div>

          {/* Consentimiento notificaciones */}
          <label
            className="flex items-start gap-3 cursor-pointer p-3 rounded-xl transition-colors"
            style={{ backgroundColor: form.acepta_notificaciones ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}
          >
            <div className="mt-0.5 flex-shrink-0">
              <div
                className="w-5 h-5 rounded flex items-center justify-center transition-colors"
                style={{ backgroundColor: form.acepta_notificaciones ? config.color_acento : 'rgba(255,255,255,0.1)' }}
              >
                {form.acepta_notificaciones && (
                  <svg width="12" height="9" viewBox="0 0 12 9" fill="none">
                    <path d="M1 4L4.5 7.5L11 1" stroke={config.color_primario} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </div>
            </div>
            <input
              type="checkbox"
              className="hidden"
              checked={form.acepta_notificaciones}
              onChange={e => set('acepta_notificaciones', e.target.checked)}
            />
            <div>
              <p className="text-white text-sm font-medium leading-tight">
                Quiero recibir notificaciones
              </p>
              <p className="text-xs mt-0.5 leading-relaxed" style={{ color: 'rgba(255,255,255,0.4)' }}>
                Recibirás alertas cuando estés cerca del negocio y sobre promociones exclusivas. Puedes cancelarlas en cualquier momento.
              </p>
            </div>
          </label>

          {error && <p className="text-red-400 text-sm text-center">{error}</p>}

          <button
            type="submit"
            disabled={cargando}
            className="w-full font-bold py-3.5 rounded-xl text-sm mt-1 transition-opacity disabled:opacity-50"
            style={{ backgroundColor: config.color_acento, color: config.color_primario }}
          >
            {cargando ? 'Creando...' : `Obtener mi tarjeta ${config.emoji_sello}`}
          </button>

          <p className="text-center text-xs" style={{ color: 'rgba(255,255,255,0.25)' }}>
            Tus datos se usan únicamente para tu tarjeta de fidelización y comunicaciones del negocio. No se comparten con terceros.
          </p>
        </form>
      </div>

      <p className="text-xs mt-6" style={{ color: 'rgba(255,255,255,0.2)' }}>fielo.app</p>
    </div>
  )
}
