'use client'

import { useState } from 'react'
import QRCode from 'qrcode'
import { useEffect } from 'react'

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
  activa: boolean
}

type Tarjeta = {
  id: string
  nombre: string | null
  email: string | null
  sellos_actuales: number
  tarjetas_completadas: number
  config_id: string
  created_at: string
}

type Props = {
  slug: string
  configsIniciales: Config[]
  tarjetasIniciales: Tarjeta[]
}

const EMOJIS = ['⭐', '☕', '🍕', '✂️', '🛍️', '🏋️', '💅', '🍺', '🎯', '❤️']

export default function FidelizacionPanel({ slug, configsIniciales, tarjetasIniciales }: Props) {
  const [configs, setConfigs] = useState<Config[]>(configsIniciales)
  const [tarjetas] = useState<Tarjeta[]>(tarjetasIniciales)
  const [vista, setVista] = useState<'lista' | 'nueva' | 'sellar'>('lista')
  const [configActiva, setConfigActiva] = useState<Config | null>(configs[0] ?? null)
  const [qrNegocio, setQrNegocio] = useState('')
  const [sellando, setSellando] = useState(false)
  const [resultadoSello, setResultadoSello] = useState<{ recompensa: string | null; sellos: number; total: number } | null>(null)
  const [tarjetaIdInput, setTarjetaIdInput] = useState('')
  const [errorSello, setErrorSello] = useState('')

  // Form state
  const [form, setForm] = useState({
    nombre: '',
    total_sellos: 10,
    recompensa: '',
    tipo_recompensa: 'tarjeta_completa',
    recompensa_por_sello: '',
    cada_n_sellos: 5,
    color_primario: '#1a1a1a',
    color_acento: '#c9a96e',
    emoji_sello: '⭐',
  })
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    if (!configActiva) return
    const url = `${window.location.origin}/c/nueva?config=${configActiva.id}`
    QRCode.toDataURL(url, { width: 220, margin: 2, color: { dark: configActiva.color_primario, light: '#ffffff' } })
      .then(setQrNegocio)
  }, [configActiva])

  const crearConfig = async (e: React.FormEvent) => {
    e.preventDefault()
    setGuardando(true)
    const res = await fetch('/api/fidelizacion/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ negocio_slug: slug, ...form }),
    })
    const data = await res.json()
    if (res.ok) {
      setConfigs(c => [data.config, ...c])
      setConfigActiva(data.config)
      setVista('lista')
    }
    setGuardando(false)
  }

  const sellarTarjeta = async () => {
    if (!tarjetaIdInput.trim()) return
    setSellando(true)
    setErrorSello('')
    setResultadoSello(null)

    // Extract UUID from URL if pasted
    const match = tarjetaIdInput.match(/\/c\/([0-9a-f-]{36})/)
    const tarjetaId = match ? match[1] : tarjetaIdInput.trim()

    const res = await fetch('/api/fidelizacion/sellar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tarjeta_id: tarjetaId }),
    })
    const data = await res.json()

    if (res.ok) {
      setResultadoSello({ recompensa: data.recompensa, sellos: data.sellos_actuales, total: data.total_sellos })
      setTarjetaIdInput('')
    } else {
      setErrorSello(data.error ?? 'Error al sellar')
    }
    setSellando(false)
  }

  const qrNuevaTarjeta = configActiva
    ? `${typeof window !== 'undefined' ? window.location.origin : ''}/c/nueva?config=${configActiva.id}`
    : ''

  return (
    <div>
      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        {(['lista', 'nueva', 'sellar'] as const).map(v => (
          <button
            key={v}
            onClick={() => setVista(v)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
              vista === v ? 'bg-gray-900 text-white' : 'bg-white text-gray-500 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            {v === 'lista' ? '🎫 Tarjetas activas' : v === 'nueva' ? '+ Nueva config' : '✅ Sellar'}
          </button>
        ))}
      </div>

      {/* LISTA */}
      {vista === 'lista' && (
        <div className="space-y-4">
          {configs.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <p className="text-5xl mb-4">🎫</p>
              <p className="font-medium">Aún no hay programas de fidelización</p>
              <p className="text-sm mt-1">Crea el primero con el botón "Nueva config"</p>
            </div>
          ) : (
            configs.map(config => {
              const tarjetasDeEsta = tarjetas.filter(t => t.config_id === config.id)
              const urlNueva = `${typeof window !== 'undefined' ? window.location.origin : ''}/c/nueva?config=${config.id}`
              return (
                <div key={config.id} className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                  {/* Config header */}
                  <div className="flex items-center justify-between p-5"
                    style={{ background: `linear-gradient(135deg, ${config.color_primario}15, ${config.color_acento}10)` }}>
                    <div className="flex items-center gap-3">
                      <div
                        className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
                        style={{ backgroundColor: config.color_primario }}
                      >
                        {config.emoji_sello}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">{config.nombre}</p>
                        <p className="text-xs text-gray-500">{config.total_sellos} sellos → {config.recompensa}</p>
                      </div>
                    </div>
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${config.activa ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {config.activa ? 'Activa' : 'Inactiva'}
                    </span>
                  </div>

                  {/* Stats + QR */}
                  <div className="p-5 grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-gray-500 mb-3">Clientes con tarjeta</p>
                      <p className="text-3xl font-bold text-gray-900">{tarjetasDeEsta.length}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        {tarjetasDeEsta.filter(t => t.tarjetas_completadas > 0).length} completadas
                      </p>

                      <div className="mt-4">
                        <p className="text-xs text-gray-500 mb-2">Enlace para clientes</p>
                        <div className="flex items-center gap-2">
                          <input
                            readOnly
                            value={urlNueva}
                            className="text-xs text-gray-500 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 w-full truncate"
                          />
                          <button
                            onClick={() => { navigator.clipboard.writeText(urlNueva) }}
                            className="text-xs px-3 py-2 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors whitespace-nowrap"
                          >
                            Copiar
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-center">
                      <p className="text-xs text-gray-500 mb-2">QR para imprimir</p>
                      <QrCodeDisplay configId={config.id} colorPrimario={config.color_primario} />
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}

      {/* NUEVA CONFIG */}
      {vista === 'nueva' && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-5">Nueva tarjeta de fidelización</h2>
          <form onSubmit={crearConfig} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">Nombre del programa</label>
                <input
                  type="text"
                  required
                  value={form.nombre}
                  onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))}
                  placeholder="Ej: Tarjeta Café"
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-gray-400"
                />
              </div>

              <div>
                <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">Número de sellos</label>
                <input
                  type="number"
                  min={2}
                  max={20}
                  required
                  value={form.total_sellos}
                  onChange={e => setForm(f => ({ ...f, total_sellos: Number(e.target.value) }))}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-gray-400"
                />
              </div>

              <div>
                <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">Emoji del sello</label>
                <div className="flex flex-wrap gap-2">
                  {EMOJIS.map(e => (
                    <button
                      key={e}
                      type="button"
                      onClick={() => setForm(f => ({ ...f, emoji_sello: e }))}
                      className={`w-9 h-9 rounded-lg text-xl transition-all ${form.emoji_sello === e ? 'ring-2 ring-offset-1' : 'bg-gray-50 hover:bg-gray-100'}`}
                      style={form.emoji_sello === e ? { ringColor: form.color_acento } : {}}
                    >
                      {e}
                    </button>
                  ))}
                </div>
              </div>

              <div className="col-span-2">
                <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">Recompensa al completar</label>
                <input
                  type="text"
                  required
                  value={form.recompensa}
                  onChange={e => setForm(f => ({ ...f, recompensa: e.target.value }))}
                  placeholder="Ej: Café gratis, 10% descuento..."
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-gray-400"
                />
              </div>

              <div className="col-span-2">
                <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">Tipo de recompensa</label>
                <select
                  value={form.tipo_recompensa}
                  onChange={e => setForm(f => ({ ...f, tipo_recompensa: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-gray-400"
                >
                  <option value="tarjeta_completa">Solo al completar la tarjeta</option>
                  <option value="por_sello">También recompensa por sello</option>
                  <option value="ambos">Ambas (por sello + al completar)</option>
                </select>
              </div>

              {form.tipo_recompensa !== 'tarjeta_completa' && (
                <>
                  <div>
                    <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">Recompensa por sello</label>
                    <input
                      type="text"
                      value={form.recompensa_por_sello}
                      onChange={e => setForm(f => ({ ...f, recompensa_por_sello: e.target.value }))}
                      placeholder="Ej: Bebida gratis"
                      className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-gray-400"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">Cada cuántos sellos</label>
                    <input
                      type="number"
                      min={1}
                      value={form.cada_n_sellos}
                      onChange={e => setForm(f => ({ ...f, cada_n_sellos: Number(e.target.value) }))}
                      className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-gray-400"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">Color de fondo</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={form.color_primario}
                    onChange={e => setForm(f => ({ ...f, color_primario: e.target.value }))}
                    className="w-10 h-10 rounded-lg border border-gray-200 cursor-pointer"
                  />
                  <span className="text-sm text-gray-500">{form.color_primario}</span>
                </div>
              </div>

              <div>
                <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">Color de acento</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={form.color_acento}
                    onChange={e => setForm(f => ({ ...f, color_acento: e.target.value }))}
                    className="w-10 h-10 rounded-lg border border-gray-200 cursor-pointer"
                  />
                  <span className="text-sm text-gray-500">{form.color_acento}</span>
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setVista('lista')} className="flex-1 py-3 rounded-xl border border-gray-200 text-sm text-gray-500 hover:bg-gray-50 transition-colors">
                Cancelar
              </button>
              <button
                type="submit"
                disabled={guardando}
                className="flex-1 py-3 rounded-xl text-sm font-semibold text-white transition-opacity disabled:opacity-50"
                style={{ backgroundColor: '#1a1a1a' }}
              >
                {guardando ? 'Guardando...' : 'Crear programa'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SELLAR */}
      {vista === 'sellar' && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 max-w-md">
          <h2 className="text-lg font-bold text-gray-900 mb-2">Sellar tarjeta</h2>
          <p className="text-sm text-gray-500 mb-6">
            Pega el enlace de la tarjeta del cliente o escribe su ID.
          </p>

          <div className="flex gap-2 mb-4">
            <input
              type="text"
              value={tarjetaIdInput}
              onChange={e => setTarjetaIdInput(e.target.value)}
              placeholder="https://fielo.app/c/xxxx o UUID"
              className="flex-1 border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-gray-400"
              onKeyDown={e => e.key === 'Enter' && sellarTarjeta()}
            />
            <button
              onClick={sellarTarjeta}
              disabled={sellando || !tarjetaIdInput.trim()}
              className="px-5 py-3 rounded-xl text-sm font-semibold text-white transition-opacity disabled:opacity-50"
              style={{ backgroundColor: '#1a1a1a' }}
            >
              {sellando ? '...' : '✅ Sellar'}
            </button>
          </div>

          {errorSello && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">
              {errorSello}
            </div>
          )}

          {resultadoSello && (
            <div
              className="rounded-xl p-5 text-center"
              style={{ backgroundColor: resultadoSello.recompensa ? '#fef9c3' : '#f0fdf4', border: resultadoSello.recompensa ? '1px solid #fde68a' : '1px solid #bbf7d0' }}
            >
              {resultadoSello.recompensa ? (
                <>
                  <p className="text-3xl mb-2">🎉</p>
                  <p className="font-bold text-gray-900 text-lg">¡Recompensa desbloqueada!</p>
                  <p className="text-gray-700 mt-1">{resultadoSello.recompensa}</p>
                </>
              ) : (
                <>
                  <p className="text-3xl mb-2">✅</p>
                  <p className="font-bold text-gray-900">Sello añadido</p>
                  <p className="text-gray-500 text-sm mt-1">
                    {resultadoSello.sellos} de {resultadoSello.total} sellos
                  </p>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function QrCodeDisplay({ configId, colorPrimario }: { configId: string; colorPrimario: string }) {
  const [qr, setQr] = useState('')

  useEffect(() => {
    const url = `${window.location.origin}/c/nueva?config=${configId}`
    QRCode.toDataURL(url, { width: 160, margin: 2, color: { dark: colorPrimario, light: '#ffffff' } })
      .then(setQr)
  }, [configId, colorPrimario])

  if (!qr) return <div className="w-24 h-24 bg-gray-100 rounded-xl" />
  return (
    <div className="rounded-xl overflow-hidden bg-white p-2 shadow-sm border border-gray-100">
      <img src={qr} alt="QR" width={120} height={120} />
    </div>
  )
}
