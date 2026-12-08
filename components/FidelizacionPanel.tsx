'use client'

import { useState, useEffect } from 'react'
import QRCode from 'qrcode'

type NotificacionUbicacion = {
  lat: string
  lng: string
  radio_km: number
  mensaje: string
  nombre_lugar?: string
}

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
  negocio_lat: number | null
  negocio_lng: number | null
  notif_cercania: string | null
  notif_radio_km: number | null
  notificaciones: NotificacionUbicacion[] | null
  recompensas_por_sello_json: Record<string, string> | null
  logo_url: string | null
  negocio_nombre: string | null
}

type Tarjeta = {
  id: string
  nombre: string | null
  apellido: string | null
  email: string | null
  telefono: string | null
  direccion: string | null
  sellos_actuales: number
  tarjetas_completadas: number
  acepta_notificaciones: boolean
  config_id: string
  created_at: string
  ultimo_sello: string | null
}

type Props = {
  slug: string
  configsIniciales: Config[]
  tarjetasIniciales: Tarjeta[]
}

const EMOJIS = ['⭐', '☕', '🍕', '✂️', '🛍️', '🏋️', '💅', '🍺', '🎯', '❤️', '🥐', '🍜']

export default function FidelizacionPanel({ slug, configsIniciales, tarjetasIniciales }: Props) {
  const [configs, setConfigs] = useState<Config[]>(configsIniciales)
  const [tarjetas] = useState<Tarjeta[]>(tarjetasIniciales)
  const [vista, setVista] = useState<'programas' | 'clientes' | 'nueva' | 'sellar' | 'notificar'>('programas')
  const [editandoConfig, setEditandoConfig] = useState<Config | null>(null)
  const [previsualizando, setPrevisualizando] = useState<Config | null>(null)
  const [guardandoEdicion, setGuardandoEdicion] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [sellando, setSellando] = useState(false)
  const [tarjetaIdInput, setTarjetaIdInput] = useState('')
  const [resultadoSello, setResultadoSello] = useState<{ recompensa: string | null; sellos: number; total: number; nombre?: string } | null>(null)
  const [errorSello, setErrorSello] = useState('')
  const [filtroBusqueda, setFiltroBusqueda] = useState('')
  const [mensajeNotif, setMensajeNotif] = useState('')
  const [enviadoNotif, setEnviadoNotif] = useState<{ destinatarios: number; mensaje: string } | null>(null)
  const [enviandoNotif, setEnviandoNotif] = useState(false)
  const [configSeleccionada, setConfigSeleccionada] = useState<string>('')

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
    notif_cercania: '¡Estás cerca! Visítanos hoy 👋',
    logo_url: '',
    recompensas_por_sello_json: {} as Record<string, string>,
    notificaciones: [] as NotificacionUbicacion[],
  })
  const [busquedaUbicacion, setBusquedaUbicacion] = useState<string[]>([''])
  const [buscandoUbicacion, setBuscandoUbicacion] = useState<boolean[]>([false])
  const [subiendoLogo, setSubiendoLogo] = useState(false)

  const subirLogo = async (file: File) => {
    setSubiendoLogo(true)
    const fd = new FormData()
    fd.append('file', file)
    fd.append('slug', slug)
    const res = await fetch('/api/fidelizacion/upload-logo', { method: 'POST', body: fd })
    const data = await res.json()
    if (res.ok) setForm(f => ({ ...f, logo_url: data.url }))
    setSubiendoLogo(false)
  }

  const guardarEdicion = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editandoConfig) return
    setGuardandoEdicion(true)
    const { id, ...rest } = editandoConfig
    const res = await fetch('/api/fidelizacion/config', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...rest }),
    })
    const data = await res.json()
    if (res.ok) {
      setConfigs(cs => cs.map(c => c.id === id ? data.config : c))
      setEditandoConfig(null)
    }
    setGuardandoEdicion(false)
  }

  const buscarUbicacion = async (query: string, index: number) => {
    if (!query.trim()) return
    setBuscandoUbicacion(prev => { const a = [...prev]; a[index] = true; return a })
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1`,
        { headers: { 'User-Agent': 'Fielo/1.0' } }
      )
      const data = await res.json()
      if (data && data[0]) {
        const { lat, lon, display_name } = data[0]
        setForm(f => {
          const notifs = [...f.notificaciones]
          if (!notifs[index]) notifs[index] = { lat: '', lng: '', radio_km: 0.5, mensaje: '¡Estás cerca! Visítanos hoy 👋' }
          notifs[index] = { ...notifs[index], lat, lng: lon, nombre_lugar: display_name.split(',').slice(0, 2).join(',') }
          return { ...f, notificaciones: notifs }
        })
      }
    } catch {}
    setBuscandoUbicacion(prev => { const a = [...prev]; a[index] = false; return a })
  }

  const agregarUbicacion = () => {
    if (form.notificaciones.length >= 10) return
    setForm(f => ({ ...f, notificaciones: [...f.notificaciones, { lat: '', lng: '', radio_km: 0.5, mensaje: '¡Estás cerca! Visítanos hoy 👋' }] }))
    setBusquedaUbicacion(prev => [...prev, ''])
    setBuscandoUbicacion(prev => [...prev, false])
  }

  const eliminarUbicacion = (index: number) => {
    setForm(f => ({ ...f, notificaciones: f.notificaciones.filter((_, i) => i !== index) }))
    setBusquedaUbicacion(prev => prev.filter((_, i) => i !== index))
    setBuscandoUbicacion(prev => prev.filter((_, i) => i !== index))
  }

  const crearConfig = async (e: React.FormEvent) => {
    e.preventDefault()
    setGuardando(true)
    const payload = {
      negocio_slug: slug,
      ...form,
      negocio_lat: null,
      negocio_lng: null,
      notif_radio_km: 0.5,
      logo_url: form.logo_url || null,
      recompensas_por_sello_json: form.recompensas_por_sello_json,
      notificaciones: form.notificaciones.filter(n => n.lat && n.lng).map(n => ({
        lat: parseFloat(n.lat),
        lng: parseFloat(n.lng),
        radio_km: n.radio_km,
        mensaje: n.mensaje,
      })),
    }
    const res = await fetch('/api/fidelizacion/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const data = await res.json()
    if (res.ok) {
      setConfigs(c => [data.config, ...c])
      setVista('programas')
    }
    setGuardando(false)
  }

  const sellarTarjeta = async () => {
    if (!tarjetaIdInput.trim()) return
    setSellando(true)
    setErrorSello('')
    setResultadoSello(null)

    const match = tarjetaIdInput.match(/\/c\/([0-9a-f-]{36})/)
    const tarjetaId = match ? match[1] : tarjetaIdInput.trim()

    const res = await fetch('/api/fidelizacion/sellar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tarjeta_id: tarjetaId }),
    })
    const data = await res.json()

    if (res.ok) {
      // Find customer name
      const t = tarjetas.find(t => t.id === tarjetaId)
      setResultadoSello({
        recompensa: data.recompensa,
        sellos: data.sellos_actuales,
        total: data.total_sellos,
        nombre: t ? `${t.nombre ?? ''} ${t.apellido ?? ''}`.trim() : undefined,
      })
      setTarjetaIdInput('')
    } else {
      setErrorSello(data.error ?? 'Error al sellar')
    }
    setSellando(false)
  }

  const enviarNotificacion = async () => {
    if (!mensajeNotif.trim()) return
    setEnviandoNotif(true)
    const res = await fetch('/api/fidelizacion/notificar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        negocio_slug: slug,
        config_id: configSeleccionada || undefined,
        mensaje: mensajeNotif,
      }),
    })
    const data = await res.json()
    if (res.ok) {
      setEnviadoNotif({ destinatarios: data.destinatarios, mensaje: mensajeNotif })
      setMensajeNotif('')
    }
    setEnviandoNotif(false)
  }

  // CRM filter
  const tarjetasFiltradas = tarjetas.filter(t => {
    if (!filtroBusqueda) return true
    const q = filtroBusqueda.toLowerCase()
    return (
      t.nombre?.toLowerCase().includes(q) ||
      t.apellido?.toLowerCase().includes(q) ||
      t.email?.toLowerCase().includes(q) ||
      t.telefono?.includes(q)
    )
  })

  const totalClientes = tarjetas.length
  const clientesConNotif = tarjetas.filter(t => t.acepta_notificaciones).length
  const totalSellos = tarjetas.reduce((acc, t) => acc + t.sellos_actuales, 0)
  const tarjetasCompletadas = tarjetas.reduce((acc, t) => acc + t.tarjetas_completadas, 0)

  const exportarCSV = () => {
    const header = 'Nombre,Apellido,Email,Teléfono,Dirección,Sellos,Completadas,Acepta Notif,Fecha Alta'
    const rows = tarjetas.map(t =>
      [t.nombre, t.apellido, t.email, t.telefono, t.direccion, t.sellos_actuales, t.tarjetas_completadas, t.acepta_notificaciones ? 'Sí' : 'No', new Date(t.created_at).toLocaleDateString('es-ES')]
        .map(v => `"${v ?? ''}"`)
        .join(',')
    )
    const csv = [header, ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `clientes-${slug}-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
  }

  const TABS = [
    { id: 'programas', label: '🎫 Programas' },
    { id: 'clientes', label: `👥 Clientes (${totalClientes})` },
    { id: 'sellar', label: '✅ Sellar' },
    { id: 'notificar', label: '🔔 Notificar' },
    { id: 'nueva', label: '+ Nuevo' },
  ] as const

  return (
    <div>
      {/* Stats strip */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Clientes', value: totalClientes },
          { label: 'Con notif.', value: clientesConNotif },
          { label: 'Sellos dados', value: totalSellos },
          { label: 'Tarjetas completadas', value: tarjetasCompletadas },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-gray-200 p-4 text-center">
            <p className="text-2xl font-bold text-gray-900">{s.value}</p>
            <p className="text-xs text-gray-400 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setVista(t.id)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
              vista === t.id ? 'bg-gray-900 text-white' : 'bg-white text-gray-500 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* PROGRAMAS */}
      {vista === 'programas' && (
        <div className="space-y-4">
          {configs.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <p className="text-5xl mb-4">🎫</p>
              <p className="font-medium">Sin programas aún</p>
              <p className="text-sm mt-1">Crea el primero con "+ Nuevo"</p>
            </div>
          ) : (
            configs.map(config => {
              const tarjetasDeEsta = tarjetas.filter(t => t.config_id === config.id)
              const urlNueva = `${typeof window !== 'undefined' ? window.location.origin : ''}/c/nueva?config=${config.id}`
              return (
                <div key={config.id} className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                  <div className="flex items-center justify-between p-5"
                    style={{ background: `linear-gradient(135deg, ${config.color_primario}12, ${config.color_acento}08)` }}>
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl flex items-center justify-center overflow-hidden flex-shrink-0"
                        style={{ backgroundColor: config.color_primario }}>
                        {config.logo_url
                          ? <img src={config.logo_url} alt="" className="w-full h-full object-contain p-1" />
                          : <span className="text-2xl">{config.emoji_sello}</span>
                        }
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">{config.nombre}</p>
                        <p className="text-xs text-gray-500">{config.total_sellos} sellos → {config.recompensa}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setPrevisualizando(config)}
                        className="text-xs px-3 py-1.5 rounded-full border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors"
                      >
                        👁 Ver
                      </button>
                      <button
                        onClick={() => setEditandoConfig(config)}
                        className="text-xs px-3 py-1.5 rounded-full border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors"
                      >
                        ✏️ Editar
                      </button>
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${config.activa ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                        {config.activa ? 'Activa' : 'Inactiva'}
                      </span>
                    </div>
                  </div>
                  <div className="p-5 grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Clientes con tarjeta</p>
                      <p className="text-3xl font-bold text-gray-900">{tarjetasDeEsta.length}</p>
                      <div className="mt-4">
                        <p className="text-xs text-gray-500 mb-2">Enlace para clientes</p>
                        <div className="flex gap-2">
                          <input readOnly value={urlNueva}
                            className="text-xs text-gray-500 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 flex-1 truncate" />
                          <button onClick={() => navigator.clipboard.writeText(urlNueva)}
                            className="text-xs px-3 py-2 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors whitespace-nowrap">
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

      {/* CLIENTES CRM */}
      {vista === 'clientes' && (
        <div>
          <div className="flex items-center justify-between mb-4 gap-3">
            <input
              type="search"
              value={filtroBusqueda}
              onChange={e => setFiltroBusqueda(e.target.value)}
              placeholder="Buscar por nombre, email o teléfono..."
              className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-gray-400"
            />
            <button
              onClick={exportarCSV}
              className="text-sm px-4 py-2.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors whitespace-nowrap"
            >
              ↓ CSV
            </button>
          </div>

          {tarjetasFiltradas.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <p className="text-4xl mb-3">👥</p>
              <p>No hay clientes aún</p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100">
                      <th className="text-left px-5 py-3 text-xs text-gray-400 font-medium uppercase tracking-wider">Cliente</th>
                      <th className="text-left px-5 py-3 text-xs text-gray-400 font-medium uppercase tracking-wider">Contacto</th>
                      <th className="text-center px-4 py-3 text-xs text-gray-400 font-medium uppercase tracking-wider">Sellos</th>
                      <th className="text-center px-4 py-3 text-xs text-gray-400 font-medium uppercase tracking-wider">Completadas</th>
                      <th className="text-center px-4 py-3 text-xs text-gray-400 font-medium uppercase tracking-wider">Notif.</th>
                      <th className="text-left px-5 py-3 text-xs text-gray-400 font-medium uppercase tracking-wider">Alta</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tarjetasFiltradas.map((t, i) => {
                      const config = configs.find(c => c.id === t.config_id)
                      return (
                        <tr key={t.id} className={`border-b border-gray-50 hover:bg-gray-50/50 ${i % 2 === 0 ? '' : 'bg-gray-50/30'}`}>
                          <td className="px-5 py-3.5">
                            <p className="font-medium text-gray-900">{[t.nombre, t.apellido].filter(Boolean).join(' ')}</p>
                            {t.direccion && <p className="text-xs text-gray-400 mt-0.5">{t.direccion}</p>}
                          </td>
                          <td className="px-5 py-3.5">
                            {t.telefono && <p className="text-gray-700">{t.telefono}</p>}
                            {t.email && <p className="text-xs text-gray-400">{t.email}</p>}
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <span className="inline-flex items-center gap-1">
                              <span className="font-semibold text-gray-900">{t.sellos_actuales}</span>
                              <span className="text-gray-400 text-xs">/ {config?.total_sellos ?? '?'}</span>
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            {t.tarjetas_completadas > 0 ? (
                              <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full text-xs font-medium">
                                🎉 {t.tarjetas_completadas}
                              </span>
                            ) : (
                              <span className="text-gray-300">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            {t.acepta_notificaciones
                              ? <span className="text-green-500 text-lg">●</span>
                              : <span className="text-gray-200 text-lg">●</span>
                            }
                          </td>
                          <td className="px-5 py-3.5 text-xs text-gray-400">
                            {new Date(t.created_at).toLocaleDateString('es-ES')}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SELLAR */}
      {vista === 'sellar' && (
        <div className="max-w-md space-y-4">
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-2">Sellar tarjeta</h2>
            <p className="text-sm text-gray-500 mb-5">
              Pega el enlace de la tarjeta del cliente (desde su móvil o QR escaneado).
            </p>
            <div className="flex gap-2">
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
          </div>

          {errorSello && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">{errorSello}</div>
          )}

          {resultadoSello && (
            <div
              className="rounded-2xl p-6 text-center"
              style={{
                backgroundColor: resultadoSello.recompensa ? '#fffbeb' : '#f0fdf4',
                border: `1px solid ${resultadoSello.recompensa ? '#fde68a' : '#bbf7d0'}`,
              }}
            >
              {resultadoSello.recompensa ? (
                <>
                  <p className="text-4xl mb-2">🎉</p>
                  <p className="font-bold text-gray-900 text-xl">¡Recompensa desbloqueada!</p>
                  {resultadoSello.nombre && <p className="text-gray-600 mt-1">{resultadoSello.nombre}</p>}
                  <p className="text-gray-700 mt-2 font-medium">{resultadoSello.recompensa}</p>
                </>
              ) : (
                <>
                  <p className="text-4xl mb-2">✅</p>
                  <p className="font-bold text-gray-900 text-lg">Sello añadido</p>
                  {resultadoSello.nombre && <p className="text-gray-600 mt-1">{resultadoSello.nombre}</p>}
                  <p className="text-gray-500 text-sm mt-1">
                    {resultadoSello.sellos} de {resultadoSello.total} sellos
                  </p>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* NOTIFICAR */}
      {vista === 'notificar' && (
        <div className="max-w-md space-y-4">
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-1">Enviar notificación</h2>
            <p className="text-sm text-gray-500 mb-5">
              {clientesConNotif} cliente{clientesConNotif !== 1 ? 's' : ''} han aceptado recibir notificaciones.
            </p>

            {configs.length > 1 && (
              <div className="mb-4">
                <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">Programa (opcional)</label>
                <select
                  value={configSeleccionada}
                  onChange={e => setConfigSeleccionada(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none"
                >
                  <option value="">Todos los clientes</option>
                  {configs.map(c => (
                    <option key={c.id} value={c.id}>{c.nombre}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="mb-4">
              <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">Mensaje</label>
              <textarea
                value={mensajeNotif}
                onChange={e => setMensajeNotif(e.target.value)}
                rows={3}
                maxLength={150}
                placeholder="Ej: ¡Hoy 2x1 en café! Visítanos antes de las 12h 🎉"
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-gray-400 resize-none"
              />
              <p className="text-xs text-gray-400 text-right mt-1">{mensajeNotif.length}/150</p>
            </div>

            <button
              onClick={enviarNotificacion}
              disabled={enviandoNotif || !mensajeNotif.trim() || clientesConNotif === 0}
              className="w-full py-3 rounded-xl text-sm font-semibold text-white transition-opacity disabled:opacity-50"
              style={{ backgroundColor: '#1a1a1a' }}
            >
              {enviandoNotif ? 'Enviando...' : `Enviar a ${configSeleccionada ? tarjetas.filter(t => t.config_id === configSeleccionada && t.acepta_notificaciones).length : clientesConNotif} clientes`}
            </button>
          </div>

          {enviadoNotif && (
            <div className="bg-green-50 border border-green-200 rounded-xl p-4">
              <p className="font-semibold text-green-800">✅ Notificación registrada</p>
              <p className="text-sm text-green-700 mt-1">
                "{enviadoNotif.mensaje}" — {enviadoNotif.destinatarios} destinatario{enviadoNotif.destinatarios !== 1 ? 's' : ''}
              </p>
              <p className="text-xs text-green-600 mt-2">
                Las notificaciones push a Apple Wallet se activan al configurar el certificado APNs.
              </p>
            </div>
          )}

          {/* Apple Wallet setup info */}
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-5">
            <p className="font-semibold text-gray-700 text-sm mb-2">🍎 Notificaciones push en Apple Wallet</p>
            <p className="text-xs text-gray-500 leading-relaxed">
              Para que las notificaciones lleguen directamente al Wallet del cliente (cercanía al negocio, promociones), necesitas configurar el certificado de Apple Developer. Contacta con soporte de Fielo para activarlo.
            </p>
          </div>
        </div>
      )}

      {/* NUEVA CONFIG */}
      {vista === 'nueva' && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-5">Nuevo programa de fidelización</h2>
          <form onSubmit={crearConfig} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {/* Logo del negocio */}
              <div className="col-span-2">
                <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">Logo del negocio (opcional)</label>
                <div className="flex items-center gap-4">
                  {form.logo_url ? (
                    <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-gray-200 bg-gray-50 flex-shrink-0">
                      <img src={form.logo_url} alt="Logo" className="w-full h-full object-contain p-1" />
                      <button type="button" onClick={() => setForm(f => ({ ...f, logo_url: '' }))}
                        className="absolute top-0.5 right-0.5 w-5 h-5 bg-white rounded-full text-gray-500 text-xs flex items-center justify-center shadow-sm border border-gray-200">×</button>
                    </div>
                  ) : (
                    <div className="w-16 h-16 rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 flex items-center justify-center text-2xl flex-shrink-0">
                      🏪
                    </div>
                  )}
                  <label className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 border border-gray-200 rounded-xl text-sm cursor-pointer transition-colors ${subiendoLogo ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-50'}`}>
                    <span>{subiendoLogo ? 'Subiendo...' : '↑ Subir imagen'}</span>
                    <input type="file" accept="image/*" className="hidden" disabled={subiendoLogo}
                      onChange={e => { const f = e.target.files?.[0]; if (f) subirLogo(f) }} />
                  </label>
                </div>
                <p className="text-xs text-gray-400 mt-1.5">Aparecerá en la tarjeta Apple Wallet. PNG/JPG con fondo transparente recomendado.</p>
              </div>

              <div className="col-span-2">
                <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">Nombre del programa</label>
                <input type="text" required value={form.nombre}
                  onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))}
                  placeholder="Ej: Tarjeta Café"
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-gray-400" />
              </div>

              <div>
                <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">Número de sellos</label>
                <input type="number" min={2} max={20} required value={form.total_sellos}
                  onChange={e => setForm(f => ({ ...f, total_sellos: Number(e.target.value) }))}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-gray-400" />
              </div>

              <div>
                <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">Emoji del sello</label>
                <div className="flex flex-wrap gap-2">
                  {EMOJIS.map(e => (
                    <button key={e} type="button" onClick={() => setForm(f => ({ ...f, emoji_sello: e }))}
                      className={`w-9 h-9 rounded-lg text-xl transition-all ${form.emoji_sello === e ? 'bg-gray-900 scale-110' : 'bg-gray-50 hover:bg-gray-100'}`}>
                      {e}
                    </button>
                  ))}
                </div>
              </div>

              <div className="col-span-2">
                <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">Recompensa al completar</label>
                <input type="text" required value={form.recompensa}
                  onChange={e => setForm(f => ({ ...f, recompensa: e.target.value }))}
                  placeholder="Ej: Café gratis, 10% descuento..."
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-gray-400" />
              </div>

              <div className="col-span-2">
                <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">Tipo de recompensa</label>
                <select value={form.tipo_recompensa}
                  onChange={e => setForm(f => ({ ...f, tipo_recompensa: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-gray-400">
                  <option value="tarjeta_completa">Solo al completar la tarjeta</option>
                  <option value="por_sello">También recompensa por sello</option>
                  <option value="ambos">Ambas (por sello + al completar)</option>
                </select>
              </div>

              {form.tipo_recompensa !== 'tarjeta_completa' && (
                <>
                  <div className="col-span-2">
                    <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">Recompensa genérica cada N sellos</label>
                    <div className="grid grid-cols-2 gap-3">
                      <input type="text" value={form.recompensa_por_sello}
                        onChange={e => setForm(f => ({ ...f, recompensa_por_sello: e.target.value }))}
                        placeholder="Ej: Bebida gratis"
                        className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-gray-400" />
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-400 whitespace-nowrap">cada</span>
                        <input type="number" min={1} value={form.cada_n_sellos}
                          onChange={e => setForm(f => ({ ...f, cada_n_sellos: Number(e.target.value) }))}
                          className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-gray-400" />
                        <span className="text-xs text-gray-400">sellos</span>
                      </div>
                    </div>
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">Recompensa específica por posición de sello <span className="normal-case font-normal text-gray-400">(opcional)</span></label>
                    <div className="grid grid-cols-5 gap-2">
                      {Array.from({ length: form.total_sellos }).map((_, i) => (
                        <div key={i} className="flex flex-col items-center gap-1">
                          <span className="text-xs text-gray-400 font-medium">{i + 1}</span>
                          <input
                            type="text"
                            value={form.recompensas_por_sello_json[String(i + 1)] ?? ''}
                            onChange={e => {
                              const val = e.target.value
                              setForm(f => {
                                const json = { ...f.recompensas_por_sello_json }
                                if (val) json[String(i + 1)] = val; else delete json[String(i + 1)]
                                return { ...f, recompensas_por_sello_json: json }
                              })
                            }}
                            placeholder="—"
                            className="w-full border border-gray-200 rounded-lg px-1.5 py-1.5 text-xs outline-none focus:border-gray-400 text-center"
                          />
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-gray-400 mt-1.5">Si un sello tiene recompensa específica, tiene prioridad sobre la genérica cada N sellos.</p>
                  </div>
                </>
              )}

              <div>
                <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">Color de fondo</label>
                <div className="flex items-center gap-2">
                  <input type="color" value={form.color_primario}
                    onChange={e => setForm(f => ({ ...f, color_primario: e.target.value }))}
                    className="w-10 h-10 rounded-lg border border-gray-200 cursor-pointer" />
                  <span className="text-sm text-gray-500">{form.color_primario}</span>
                </div>
              </div>

              <div>
                <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">Color de acento</label>
                <div className="flex items-center gap-2">
                  <input type="color" value={form.color_acento}
                    onChange={e => setForm(f => ({ ...f, color_acento: e.target.value }))}
                    className="w-10 h-10 rounded-lg border border-gray-200 cursor-pointer" />
                  <span className="text-sm text-gray-500">{form.color_acento}</span>
                </div>
              </div>

              {/* Location notifications */}
              <div className="col-span-2 pt-2 border-t border-gray-100">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs text-gray-500 uppercase tracking-widest">Notificaciones de cercanía (Apple Wallet)</p>
                  {form.notificaciones.length < 10 && (
                    <button type="button" onClick={agregarUbicacion}
                      className="text-xs px-3 py-1.5 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors">
                      + Añadir ubicación
                    </button>
                  )}
                </div>
                {form.notificaciones.length === 0 ? (
                  <button type="button" onClick={agregarUbicacion}
                    className="w-full py-4 border-2 border-dashed border-gray-200 rounded-xl text-sm text-gray-400 hover:border-gray-300 transition-colors">
                    + Añadir ubicación para notificar cuando el cliente esté cerca
                  </button>
                ) : (
                  <div className="space-y-3">
                    {form.notificaciones.map((notif, idx) => (
                      <div key={idx} className="border border-gray-200 rounded-xl p-4 space-y-3 relative">
                        <button type="button" onClick={() => eliminarUbicacion(idx)}
                          className="absolute top-2 right-2 w-6 h-6 rounded-full bg-gray-100 hover:bg-red-100 text-gray-400 hover:text-red-500 text-xs flex items-center justify-center transition-colors">×</button>
                        <div>
                          <label className="text-xs text-gray-400 mb-1 block">Buscar dirección</label>
                          <div className="flex gap-2">
                            <input type="text"
                              value={busquedaUbicacion[idx] ?? ''}
                              onChange={e => setBusquedaUbicacion(prev => { const a = [...prev]; a[idx] = e.target.value; return a })}
                              onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), buscarUbicacion(busquedaUbicacion[idx] ?? '', idx))}
                              placeholder="Ej: Calle Mayor 1, Madrid"
                              className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-gray-400" />
                            <button type="button"
                              onClick={() => buscarUbicacion(busquedaUbicacion[idx] ?? '', idx)}
                              disabled={buscandoUbicacion[idx]}
                              className="px-4 py-2 rounded-xl bg-gray-900 text-white text-xs font-medium disabled:opacity-50">
                              {buscandoUbicacion[idx] ? '...' : 'Buscar'}
                            </button>
                          </div>
                          {notif.nombre_lugar && (
                            <p className="text-xs text-green-600 mt-1">📍 {notif.nombre_lugar}</p>
                          )}
                          {notif.lat && !notif.nombre_lugar && (
                            <p className="text-xs text-gray-400 mt-1">📍 {notif.lat}, {notif.lng}</p>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-xs text-gray-400 mb-1 block">Radio de activación</label>
                            <div className="flex items-center gap-2">
                              <input type="range" min={0.1} max={5} step={0.1} value={notif.radio_km}
                                onChange={e => setForm(f => {
                                  const n = [...f.notificaciones]; n[idx] = { ...n[idx], radio_km: parseFloat(e.target.value) }; return { ...f, notificaciones: n }
                                })}
                                className="flex-1" />
                              <span className="text-xs text-gray-600 w-12 text-right">{notif.radio_km.toFixed(1)} km</span>
                            </div>
                          </div>
                        </div>
                        <div>
                          <label className="text-xs text-gray-400 mb-1 block">Mensaje de notificación</label>
                          <input type="text" value={notif.mensaje}
                            onChange={e => setForm(f => {
                              const n = [...f.notificaciones]; n[idx] = { ...n[idx], mensaje: e.target.value }; return { ...f, notificaciones: n }
                            })}
                            placeholder="¡Estás cerca! Visítanos hoy 👋"
                            className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-gray-400" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <p className="text-xs text-gray-400 mt-2">Apple Wallet mostrará una notificación cuando el cliente esté dentro del radio configurado. Máx. 10 ubicaciones.</p>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setVista('programas')}
                className="flex-1 py-3 rounded-xl border border-gray-200 text-sm text-gray-500 hover:bg-gray-50 transition-colors">
                Cancelar
              </button>
              <button type="submit" disabled={guardando}
                className="flex-1 py-3 rounded-xl text-sm font-semibold text-white transition-opacity disabled:opacity-50"
                style={{ backgroundColor: '#1a1a1a' }}>
                {guardando ? 'Guardando...' : 'Crear programa'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL PREVISUALIZACIÓN */}
      {previsualizando && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(0,0,0,0.7)' }}
          onClick={() => setPrevisualizando(null)}>
          <div onClick={e => e.stopPropagation()} className="relative w-full max-w-sm">
            <button onClick={() => setPrevisualizando(null)}
              className="absolute -top-10 right-0 text-white opacity-70 hover:opacity-100 text-sm">✕ Cerrar</button>
            <TarjetaPreview config={previsualizando} />
          </div>
        </div>
      )}

      {/* MODAL EDICIÓN */}
      {editandoConfig && (
        <div className="fixed inset-0 z-50 flex items-start justify-center p-4 overflow-y-auto" style={{ backgroundColor: 'rgba(0,0,0,0.7)' }}>
          <div className="bg-white rounded-2xl w-full max-w-lg my-8 shadow-2xl">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h2 className="text-lg font-bold text-gray-900">Editar programa</h2>
              <button onClick={() => setEditandoConfig(null)} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">×</button>
            </div>
            <form onSubmit={guardarEdicion} className="p-6 space-y-4">
              <div>
                <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">Logo del negocio</label>
                <div className="flex items-center gap-4">
                  {editandoConfig.logo_url ? (
                    <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-gray-200 bg-gray-50 flex-shrink-0">
                      <img src={editandoConfig.logo_url} alt="" className="w-full h-full object-contain p-1" />
                      <button type="button" onClick={() => setEditandoConfig(c => c ? { ...c, logo_url: null } : c)}
                        className="absolute top-0.5 right-0.5 w-5 h-5 bg-white rounded-full text-gray-500 text-xs flex items-center justify-center shadow-sm border border-gray-200">×</button>
                    </div>
                  ) : (
                    <div className="w-16 h-16 rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 flex items-center justify-center text-2xl flex-shrink-0">🏪</div>
                  )}
                  <label className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 border border-gray-200 rounded-xl text-sm cursor-pointer hover:bg-gray-50">
                    <span>{subiendoLogo ? 'Subiendo...' : '↑ Cambiar logo'}</span>
                    <input type="file" accept="image/*" className="hidden" disabled={subiendoLogo} onChange={async e => {
                      const f = e.target.files?.[0]; if (!f) return
                      setSubiendoLogo(true)
                      const fd = new FormData(); fd.append('file', f); fd.append('slug', slug)
                      const res = await fetch('/api/fidelizacion/upload-logo', { method: 'POST', body: fd })
                      const data = await res.json()
                      if (res.ok) setEditandoConfig(c => c ? { ...c, logo_url: data.url } : c)
                      setSubiendoLogo(false)
                    }} />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">Nombre del programa</label>
                  <input type="text" required value={editandoConfig.nombre}
                    onChange={e => setEditandoConfig(c => c ? { ...c, nombre: e.target.value } : c)}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-gray-400" />
                </div>
                <div>
                  <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">Número de sellos</label>
                  <input type="number" min={2} max={20} required value={editandoConfig.total_sellos}
                    onChange={e => setEditandoConfig(c => c ? { ...c, total_sellos: Number(e.target.value) } : c)}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-gray-400" />
                </div>
                <div>
                  <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">Emoji del sello</label>
                  <div className="flex flex-wrap gap-1.5">
                    {EMOJIS.map(e => (
                      <button key={e} type="button" onClick={() => setEditandoConfig(c => c ? { ...c, emoji_sello: e } : c)}
                        className={`w-8 h-8 rounded-lg text-lg transition-all ${editandoConfig.emoji_sello === e ? 'bg-gray-900' : 'bg-gray-50 hover:bg-gray-100'}`}>
                        {e}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="col-span-2">
                  <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">Recompensa al completar</label>
                  <input type="text" required value={editandoConfig.recompensa}
                    onChange={e => setEditandoConfig(c => c ? { ...c, recompensa: e.target.value } : c)}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-gray-400" />
                </div>
                <div>
                  <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">Color fondo</label>
                  <div className="flex items-center gap-2">
                    <input type="color" value={editandoConfig.color_primario}
                      onChange={e => setEditandoConfig(c => c ? { ...c, color_primario: e.target.value } : c)}
                      className="w-10 h-10 rounded-lg border border-gray-200 cursor-pointer" />
                    <span className="text-sm text-gray-500">{editandoConfig.color_primario}</span>
                  </div>
                </div>
                <div>
                  <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">Color acento</label>
                  <div className="flex items-center gap-2">
                    <input type="color" value={editandoConfig.color_acento}
                      onChange={e => setEditandoConfig(c => c ? { ...c, color_acento: e.target.value } : c)}
                      className="w-10 h-10 rounded-lg border border-gray-200 cursor-pointer" />
                    <span className="text-sm text-gray-500">{editandoConfig.color_acento}</span>
                  </div>
                </div>
                <div className="col-span-2 flex items-center gap-3 p-3 rounded-xl bg-gray-50 border border-gray-100">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" checked={editandoConfig.activa}
                      onChange={e => setEditandoConfig(c => c ? { ...c, activa: e.target.checked } : c)}
                      className="sr-only peer" />
                    <div className="w-10 h-6 bg-gray-200 peer-checked:bg-gray-900 rounded-full transition-colors relative after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-5 after:h-5 after:rounded-full after:bg-white after:transition-all peer-checked:after:translate-x-4" />
                  </label>
                  <span className="text-sm text-gray-700 font-medium">Programa activo</span>
                </div>

                {/* Per-stamp rewards in edit modal */}
                {(editandoConfig.tipo_recompensa === 'por_sello' || editandoConfig.tipo_recompensa === 'ambos') && (
                  <div className="col-span-2 pt-2 border-t border-gray-100">
                    <label className="text-xs text-gray-500 uppercase tracking-widest mb-2 block">Recompensa por posición de sello <span className="normal-case font-normal text-gray-400">(opcional)</span></label>
                    <div className="grid grid-cols-5 gap-2">
                      {Array.from({ length: editandoConfig.total_sellos }).map((_, i) => (
                        <div key={i} className="flex flex-col items-center gap-1">
                          <span className="text-xs text-gray-400 font-medium">{i + 1}</span>
                          <input
                            type="text"
                            value={(editandoConfig.recompensas_por_sello_json ?? {})[String(i + 1)] ?? ''}
                            onChange={e => {
                              const val = e.target.value
                              setEditandoConfig(c => {
                                if (!c) return c
                                const json = { ...(c.recompensas_por_sello_json ?? {}) }
                                if (val) json[String(i + 1)] = val; else delete json[String(i + 1)]
                                return { ...c, recompensas_por_sello_json: json }
                              })
                            }}
                            placeholder="—"
                            className="w-full border border-gray-200 rounded-lg px-1.5 py-1.5 text-xs outline-none focus:border-gray-400 text-center"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Notifications in edit modal */}
                <div className="col-span-2 pt-2 border-t border-gray-100">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs text-gray-500 uppercase tracking-widest">Notificaciones de cercanía</label>
                    {(editandoConfig.notificaciones?.length ?? 0) < 10 && (
                      <button type="button"
                        onClick={() => setEditandoConfig(c => c ? { ...c, notificaciones: [...(c.notificaciones ?? []), { lat: '', lng: '', radio_km: 0.5, mensaje: '¡Estás cerca! Visítanos hoy 👋' }] } : c)}
                        className="text-xs px-3 py-1 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600">
                        + Añadir
                      </button>
                    )}
                  </div>
                  {(editandoConfig.notificaciones ?? []).map((notif, idx) => (
                    <div key={idx} className="border border-gray-200 rounded-xl p-3 mb-2 space-y-2 relative">
                      <button type="button"
                        onClick={() => setEditandoConfig(c => c ? { ...c, notificaciones: (c.notificaciones ?? []).filter((_, i) => i !== idx) } : c)}
                        className="absolute top-2 right-2 w-5 h-5 rounded-full bg-gray-100 hover:bg-red-100 text-gray-400 hover:text-red-500 text-xs flex items-center justify-center">×</button>
                      {notif.nombre_lugar && <p className="text-xs text-green-600">📍 {notif.nombre_lugar}</p>}
                      {notif.lat && <p className="text-xs text-gray-400">Coords: {notif.lat}, {notif.lng}</p>}
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-400 w-6">{(notif.radio_km ?? 0.5).toFixed(1)}km</span>
                        <input type="range" min={0.1} max={5} step={0.1} value={notif.radio_km ?? 0.5}
                          onChange={e => setEditandoConfig(c => {
                            if (!c) return c
                            const n = [...(c.notificaciones ?? [])]; n[idx] = { ...n[idx], radio_km: parseFloat(e.target.value) }; return { ...c, notificaciones: n }
                          })}
                          className="flex-1" />
                      </div>
                      <input type="text" value={notif.mensaje}
                        onChange={e => setEditandoConfig(c => {
                          if (!c) return c
                          const n = [...(c.notificaciones ?? [])]; n[idx] = { ...n[idx], mensaje: e.target.value }; return { ...c, notificaciones: n }
                        })}
                        placeholder="Mensaje de notificación"
                        className="w-full border border-gray-200 rounded-lg px-3 py-1.5 text-xs outline-none" />
                    </div>
                  ))}
                  {(editandoConfig.notificaciones?.length ?? 0) === 0 && (
                    <p className="text-xs text-gray-400">Sin notificaciones configuradas.</p>
                  )}
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setEditandoConfig(null)}
                  className="flex-1 py-3 rounded-xl border border-gray-200 text-sm text-gray-500 hover:bg-gray-50 transition-colors">
                  Cancelar
                </button>
                <button type="submit" disabled={guardandoEdicion}
                  className="flex-1 py-3 rounded-xl text-sm font-semibold text-white transition-opacity disabled:opacity-50"
                  style={{ backgroundColor: '#1a1a1a' }}>
                  {guardandoEdicion ? 'Guardando...' : 'Guardar cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function TarjetaPreview({ config }: { config: Config }) {
  const cols = Math.min(config.total_sellos, 5)
  const lum = (hex: string) => {
    const r = parseInt(hex.slice(1,3),16), g = parseInt(hex.slice(3,5),16), b = parseInt(hex.slice(5,7),16)
    return (0.299*r + 0.587*g + 0.114*b) / 255
  }
  const fg = lum(config.color_primario) > 0.5 ? '#000000' : '#ffffff'

  return (
    <div className="rounded-3xl overflow-hidden shadow-2xl" style={{ backgroundColor: config.color_primario }}>
      <div className="px-6 pt-6 pb-4 flex items-center gap-3">
        <div className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0 flex items-center justify-center" style={{ backgroundColor: 'rgba(255,255,255,0.15)' }}>
          {config.logo_url
            ? <img src={config.logo_url} alt="" className="w-full h-full object-contain p-1" />
            : <span className="text-2xl">{config.emoji_sello}</span>
          }
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-base truncate" style={{ color: fg }}>{config.nombre}</p>
          {config.negocio_nombre && <p className="text-xs opacity-50 truncate" style={{ color: fg }}>{config.negocio_nombre}</p>}
        </div>
      </div>

      <div className="px-5 pb-4">
        <div className="rounded-2xl p-4" style={{ backgroundColor: 'rgba(255,255,255,0.1)' }}>
          <div className="grid gap-2 mb-3" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
            {Array.from({ length: config.total_sellos }).map((_, i) => (
              <div key={i} className="aspect-square rounded-xl flex items-center justify-center text-xl"
                style={{ backgroundColor: i === 0 ? config.color_acento : 'rgba(255,255,255,0.08)' }}>
                <span style={{ opacity: i === 0 ? 1 : 0.2 }}>{config.emoji_sello}</span>
              </div>
            ))}
          </div>
          <div className="flex justify-between">
            <p className="text-xs font-semibold" style={{ color: config.color_acento }}>1 sello</p>
            <p className="text-xs opacity-40" style={{ color: fg }}>{config.total_sellos - 1} restantes</p>
          </div>
        </div>
      </div>

      <div className="px-6 pb-5 flex items-center justify-between">
        <div>
          <p className="text-xs opacity-30 uppercase tracking-wider" style={{ color: fg }}>Recompensa</p>
          <p className="text-sm font-semibold" style={{ color: config.color_acento }}>{config.recompensa}</p>
        </div>
        <div className="bg-white rounded-xl p-2">
          <div className="w-14 h-14 bg-gray-100 rounded-lg flex items-center justify-center text-xs text-gray-300">QR</div>
        </div>
      </div>
    </div>
  )
}

function QrCodeDisplay({ configId, colorPrimario }: { configId: string; colorPrimario: string }) {
  const [qr, setQr] = useState('')
  useEffect(() => {
    const url = `${window.location.origin}/c/nueva?config=${configId}`
    QRCode.toDataURL(url, { width: 160, margin: 2, color: { dark: colorPrimario, light: '#ffffff' } }).then(setQr)
  }, [configId, colorPrimario])
  if (!qr) return <div className="w-24 h-24 bg-gray-100 rounded-xl" />
  return (
    <div className="rounded-xl overflow-hidden bg-white p-2 shadow-sm border border-gray-100">
      <img src={qr} alt="QR" width={120} height={120} />
    </div>
  )
}
