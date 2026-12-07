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
  logo_url: string | null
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

  // Luminance check
  const r = parseInt(config.color_primario.slice(1, 3), 16)
  const g = parseInt(config.color_primario.slice(3, 5), 16)
  const b = parseInt(config.color_primario.slice(5, 7), 16)
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  const textColor = lum > 0.5 ? 'rgba(0,0,0,0.9)' : 'rgba(255,255,255,0.9)'
  const textMuted = lum > 0.5 ? 'rgba(0,0,0,0.4)' : 'rgba(255,255,255,0.4)'
  const inputBg = lum > 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.08)'
  const inputBorder = lum > 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.1)'
  const cols = Math.min(config.total_sellos, 5)

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-start px-4 py-10"
      style={{ backgroundColor: config.color_primario }}
    >
      {/* Header */}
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
        <p className="text-sm" style={{ color: textMuted }}>{config.nombre}</p>
      </div>

      {/* Preview tarjeta */}
      <div
        className="w-full max-w-sm rounded-3xl p-5 mb-6 shadow-xl"
        style={{
          backgroundColor: lum > 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.1)',
          border: `1px solid ${lum > 0.5 ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.15)'}`,
        }}
      >
        <p className="font-semibold mb-0.5" style={{ color: textColor }}>{config.recompensa}</p>
        <p className="text-xs mb-4" style={{ color: textMuted }}>con {config.total_sellos} sellos</p>

        {/* Stamp grid preview */}
        <div
          className="grid gap-2"
          style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
        >
          {Array.from({ length: config.total_sellos }).map((_, i) => (
            <div
              key={i}
              className="aspect-square rounded-xl flex items-center justify-center"
              style={{
                backgroundColor: lum > 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.1)',
                minHeight: 48,
              }}
            >
              <span className="text-xl leading-none select-none" style={{ opacity: 0.2 }}>
                {config.emoji_sello}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Formulario */}
      <div
        className="w-full max-w-sm rounded-3xl px-6 py-7"
        style={{ backgroundColor: lum > 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(0,0,0,0.3)', border: `1px solid ${inputBorder}` }}
      >
        <h2 className="font-semibold mb-5" style={{ color: textColor }}>Crear mi tarjeta</h2>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs uppercase tracking-widest mb-1.5 block" style={{ color: textMuted }}>
                Nombre *
              </label>
              <input
                type="text"
                value={form.nombre}
                onChange={e => set('nombre', e.target.value)}
                required
                placeholder="María"
                className="w-full rounded-xl px-3 py-2.5 text-sm outline-none border"
                style={{ backgroundColor: inputBg, color: textColor, borderColor: inputBorder }}
              />
            </div>
            <div>
              <label className="text-xs uppercase tracking-widest mb-1.5 block" style={{ color: textMuted }}>
                Apellido *
              </label>
              <input
                type="text"
                value={form.apellido}
                onChange={e => set('apellido', e.target.value)}
                required
                placeholder="García"
                className="w-full rounded-xl px-3 py-2.5 text-sm outline-none border"
                style={{ backgroundColor: inputBg, color: textColor, borderColor: inputBorder }}
              />
            </div>
          </div>

          <div>
            <label className="text-xs uppercase tracking-widest mb-1.5 block" style={{ color: textMuted }}>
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
              style={{ backgroundColor: inputBg, color: textColor, borderColor: inputBorder }}
            />
          </div>

          <div>
            <label className="text-xs uppercase tracking-widest mb-1.5 block" style={{ color: textMuted }}>
              Email <span style={{ opacity: 0.6 }}>(para recuperar la tarjeta)</span>
            </label>
            <input
              type="email"
              value={form.email}
              onChange={e => set('email', e.target.value)}
              placeholder="hola@ejemplo.com"
              autoComplete="email"
              className="w-full rounded-xl px-4 py-2.5 text-sm outline-none border"
              style={{ backgroundColor: inputBg, color: textColor, borderColor: inputBorder }}
            />
          </div>

          <div>
            <label className="text-xs uppercase tracking-widest mb-1.5 block" style={{ color: textMuted }}>
              Dirección <span style={{ opacity: 0.6 }}>(opcional)</span>
            </label>
            <input
              type="text"
              value={form.direccion}
              onChange={e => set('direccion', e.target.value)}
              placeholder="Calle Mayor 1, Madrid"
              autoComplete="street-address"
              className="w-full rounded-xl px-4 py-2.5 text-sm outline-none border"
              style={{ backgroundColor: inputBg, color: textColor, borderColor: inputBorder }}
            />
          </div>

          {/* Notificaciones */}
          <label
            className="flex items-start gap-3 cursor-pointer p-3 rounded-xl transition-colors"
            style={{
              backgroundColor: form.acepta_notificaciones ? (lum > 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)') : 'transparent',
              border: `1px solid ${inputBorder}`,
            }}
          >
            <div className="mt-0.5 flex-shrink-0">
              <div
                className="w-5 h-5 rounded flex items-center justify-center transition-colors"
                style={{ backgroundColor: form.acepta_notificaciones ? config.color_acento : inputBg }}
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
              <p className="text-sm font-medium leading-tight" style={{ color: textColor }}>
                Quiero recibir notificaciones
              </p>
              <p className="text-xs mt-0.5 leading-relaxed" style={{ color: textMuted }}>
                Alertas cuando estés cerca y promociones exclusivas.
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

          <p className="text-center text-xs" style={{ color: textMuted, opacity: 0.6 }}>
            Tus datos se usan únicamente para tu tarjeta de fidelización y comunicaciones del negocio.
          </p>
        </form>
      </div>

      <p className="text-xs mt-6" style={{ color: textMuted, opacity: 0.4 }}>fielo.app</p>
    </div>
  )
}
