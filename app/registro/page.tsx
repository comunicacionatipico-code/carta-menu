'use client'

import { useState, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

const LOGO_SVG = (
  <svg width="40" height="40" viewBox="0 0 72 72" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="72" height="72" rx="16" fill="#5C47FF"/>
    <circle cx="18" cy="14" r="5" fill="white"/>
    <circle cx="18" cy="26" r="5" fill="white"/>
    <circle cx="18" cy="38" r="5" fill="white"/>
    <circle cx="18" cy="50" r="5" fill="white"/>
    <circle cx="18" cy="62" r="5" fill="white"/>
    <circle cx="30" cy="14" r="5" fill="white"/>
    <circle cx="42" cy="14" r="5" fill="white"/>
    <circle cx="54" cy="14" r="5" fill="white"/>
    <circle cx="30" cy="38" r="5" fill="white"/>
    <circle cx="42" cy="38" r="5" fill="white"/>
    <circle cx="30" cy="26" r="5" fill="white" opacity="0.2"/>
    <circle cx="42" cy="26" r="5" fill="white" opacity="0.2"/>
    <circle cx="54" cy="26" r="5" fill="white" opacity="0.2"/>
    <circle cx="54" cy="38" r="5" fill="white" opacity="0.2"/>
    <circle cx="30" cy="50" r="5" fill="white" opacity="0.2"/>
    <circle cx="42" cy="50" r="5" fill="white" opacity="0.2"/>
    <circle cx="54" cy="50" r="5" fill="white" opacity="0.2"/>
    <circle cx="30" cy="62" r="5" fill="white" opacity="0.2"/>
    <circle cx="42" cy="62" r="5" fill="white" opacity="0.2"/>
    <circle cx="54" cy="62" r="5" fill="white" opacity="0.2"/>
  </svg>
)

const TIPOS = [
  { id: 'restaurante', label: 'Restaurante / Bar', emoji: '🍽️' },
  { id: 'cafeteria', label: 'Cafetería', emoji: '☕' },
  { id: 'clinica', label: 'Clínica / Salud', emoji: '🏥' },
  { id: 'belleza', label: 'Salón / Barbería', emoji: '💅' },
  { id: 'tienda', label: 'Tienda', emoji: '🛍️' },
  { id: 'gimnasio', label: 'Gimnasio / Spa', emoji: '🏋️' },
  { id: 'otro', label: 'Otro negocio', emoji: '🏪' },
]

const SERVICIOS = [
  {
    id: 'fidelizacion',
    label: 'Tarjetas de fidelización',
    desc: 'Sellos digitales en Apple Wallet y Google Wallet. Premia a tus clientes sin papel.',
    emoji: '🎫',
  },
  {
    id: 'carta',
    label: 'Carta digital',
    desc: 'Menú con QR, multiidioma, actualizable en tiempo real. Sin descargas.',
    emoji: '📱',
  },
]

type StepId = 1 | 2 | 3 | 4

interface WizardData {
  tipo_negocio: string
  servicios: string[]
  nombre_negocio: string
  descripcion: string
  wifi: string
  logo_file: File | null
  logo_preview: string | null
  carta_pdf: File | null
  nombre_titular: string
  email: string
  telefono: string
  password: string
}

const INITIAL: WizardData = {
  tipo_negocio: '',
  servicios: [],
  nombre_negocio: '',
  descripcion: '',
  wifi: '',
  logo_file: null,
  logo_preview: null,
  carta_pdf: null,
  nombre_titular: '',
  email: '',
  telefono: '',
  password: '',
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve((reader.result as string).split(',')[1])
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

export default function Registro() {
  const router = useRouter()
  const [step, setStep] = useState<StepId>(1)
  const [data, setData] = useState<WizardData>(INITIAL)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const logoInputRef = useRef<HTMLInputElement>(null)
  const pdfInputRef = useRef<HTMLInputElement>(null)

  const set = (patch: Partial<WizardData>) => setData(d => ({ ...d, ...patch }))

  const toggleServicio = (id: string) => {
    set({
      servicios: data.servicios.includes(id)
        ? data.servicios.filter(s => s !== id)
        : [...data.servicios, id],
    })
  }

  const handleLogo = useCallback((file: File) => {
    const reader = new FileReader()
    reader.onload = e => set({ logo_file: file, logo_preview: e.target?.result as string })
    reader.readAsDataURL(file)
  }, [])

  const handlePdf = (file: File) => {
    if (file.type === 'application/pdf') set({ carta_pdf: file })
  }

  const canNext = () => {
    if (step === 1) return !!data.tipo_negocio
    if (step === 2) return data.servicios.length > 0
    if (step === 3) return data.nombre_negocio.trim().length >= 2
    if (step === 4) return !!(data.nombre_titular && data.email && data.password.length >= 8)
    return false
  }

  const next = () => {
    if (canNext() && step < 4) setStep((s) => (s + 1) as StepId)
  }

  const submit = async () => {
    setError('')
    setLoading(true)
    try {
      let logo_base64: string | null = null
      let logo_mime: string | null = null
      let pdf_base64: string | null = null

      if (data.logo_file) {
        logo_base64 = await fileToBase64(data.logo_file)
        logo_mime = data.logo_file.type
      }
      if (data.carta_pdf) {
        pdf_base64 = await fileToBase64(data.carta_pdf)
      }

      const res = await fetch('/api/auth/registro', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: data.email,
          password: data.password,
          nombre: data.nombre_titular,
          tipo_negocio: data.tipo_negocio,
          servicios: data.servicios,
          nombre_negocio: data.nombre_negocio,
          descripcion: data.descripcion,
          wifi: data.wifi,
          logo_base64,
          logo_mime,
          pdf_base64,
          pdf_nombre: data.carta_pdf?.name ?? null,
        }),
      })

      const json = await res.json()
      if (!res.ok) { setError(json.error || 'Error al crear la cuenta'); return }

      router.push('/admin')
    } catch {
      setError('Error de red. Intenta de nuevo.')
    } finally {
      setLoading(false)
    }
  }

  const STEP_LABELS = ['Tipo', 'Servicios', 'Negocio', 'Cuenta']

  return (
    <main className="min-h-screen bg-[#0d0d0d] text-white flex flex-col items-center justify-center px-4 py-12">
      {/* Logo */}
      <div className="flex flex-col items-center gap-3 mb-8">
        {LOGO_SVG}
        <span className="text-xl font-medium tracking-[-0.03em]">fielo</span>
        <p className="text-xs text-gray-500">30 días gratis, sin tarjeta de crédito</p>
      </div>

      {/* Progress */}
      <div className="flex items-center gap-2 mb-8">
        {STEP_LABELS.map((label, i) => {
          const n = (i + 1) as StepId
          const done = step > n
          const active = step === n
          return (
            <div key={n} className="flex items-center gap-2">
              <div className="flex items-center gap-1.5">
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium transition-all"
                  style={{
                    backgroundColor: done ? '#5C47FF' : active ? '#5C47FF' : 'rgba(255,255,255,0.08)',
                    color: done || active ? 'white' : 'rgba(255,255,255,0.3)',
                  }}
                >
                  {done ? '✓' : n}
                </div>
                <span
                  className="text-xs hidden sm:block"
                  style={{ color: active ? 'white' : done ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.25)' }}
                >
                  {label}
                </span>
              </div>
              {i < STEP_LABELS.length - 1 && (
                <div
                  className="w-6 h-px"
                  style={{ backgroundColor: done ? '#5C47FF' : 'rgba(255,255,255,0.1)' }}
                />
              )}
            </div>
          )
        })}
      </div>

      {/* Card */}
      <div
        className="w-full max-w-lg rounded-2xl p-8"
        style={{ backgroundColor: '#161616', border: '0.5px solid rgba(255,255,255,0.07)' }}
      >
        {/* STEP 1 — Tipo de negocio */}
        {step === 1 && (
          <div>
            <h2 className="text-lg font-medium mb-1">¿Qué tipo de negocio tienes?</h2>
            <p className="text-sm text-gray-500 mb-6">Personalizaremos tu experiencia según tu sector.</p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
              {TIPOS.map(t => (
                <button
                  key={t.id}
                  onClick={() => set({ tipo_negocio: t.id })}
                  className="flex flex-col items-center gap-2 p-4 rounded-xl text-center transition-all"
                  style={{
                    backgroundColor: data.tipo_negocio === t.id ? 'rgba(92,71,255,0.15)' : 'rgba(255,255,255,0.03)',
                    border: data.tipo_negocio === t.id ? '1.5px solid #5C47FF' : '1px solid rgba(255,255,255,0.08)',
                    color: data.tipo_negocio === t.id ? 'white' : 'rgba(255,255,255,0.6)',
                  }}
                >
                  <span className="text-2xl">{t.emoji}</span>
                  <span className="text-xs font-medium leading-tight">{t.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP 2 — Servicios */}
        {step === 2 && (
          <div>
            <h2 className="text-lg font-medium mb-1">¿Qué necesita tu negocio?</h2>
            <p className="text-sm text-gray-500 mb-6">Puedes elegir uno o los dos servicios.</p>
            <div className="flex flex-col gap-3">
              {SERVICIOS.map(s => {
                const sel = data.servicios.includes(s.id)
                return (
                  <button
                    key={s.id}
                    onClick={() => toggleServicio(s.id)}
                    className="flex items-start gap-4 p-5 rounded-xl text-left transition-all"
                    style={{
                      backgroundColor: sel ? 'rgba(92,71,255,0.12)' : 'rgba(255,255,255,0.03)',
                      border: sel ? '1.5px solid #5C47FF' : '1px solid rgba(255,255,255,0.08)',
                    }}
                  >
                    <span className="text-3xl mt-0.5">{s.emoji}</span>
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-medium text-sm">{s.label}</span>
                        <div
                          className="w-4 h-4 rounded flex items-center justify-center flex-shrink-0"
                          style={{
                            backgroundColor: sel ? '#5C47FF' : 'rgba(255,255,255,0.1)',
                            border: sel ? 'none' : '1px solid rgba(255,255,255,0.2)',
                          }}
                        >
                          {sel && <span className="text-[9px] text-white font-bold">✓</span>}
                        </div>
                      </div>
                      <p className="text-xs text-gray-500 leading-relaxed">{s.desc}</p>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* STEP 3 — Info del negocio */}
        {step === 3 && (
          <div>
            <h2 className="text-lg font-medium mb-1">Cuéntanos sobre tu negocio</h2>
            <p className="text-sm text-gray-500 mb-6">Podrás cambiar todo esto más adelante desde tu panel.</p>

            <div className="space-y-4">
              <div>
                <label className="text-xs text-gray-500 uppercase tracking-wider block mb-1.5">Nombre del negocio *</label>
                <input
                  type="text"
                  value={data.nombre_negocio}
                  onChange={e => set({ nombre_negocio: e.target.value })}
                  placeholder="Ej: Clínica Dental Sol, Cafetería La Lumbre…"
                  className="w-full px-4 py-3 rounded-xl text-sm bg-[#1f1f1f] border border-white/10 text-white placeholder-gray-600 outline-none focus:border-[#5C47FF]/60 transition-colors"
                />
              </div>

              <div>
                <label className="text-xs text-gray-500 uppercase tracking-wider block mb-1.5">Descripción breve</label>
                <textarea
                  value={data.descripcion}
                  onChange={e => set({ descripcion: e.target.value })}
                  placeholder="Ej: Restaurante de cocina mediterránea en el centro de Madrid"
                  rows={2}
                  className="w-full px-4 py-3 rounded-xl text-sm bg-[#1f1f1f] border border-white/10 text-white placeholder-gray-600 outline-none focus:border-[#5C47FF]/60 transition-colors resize-none"
                />
              </div>

              <div>
                <label className="text-xs text-gray-500 uppercase tracking-wider block mb-1.5">Logo del negocio</label>
                <input ref={logoInputRef} type="file" accept="image/*" className="hidden" onChange={e => { if (e.target.files?.[0]) handleLogo(e.target.files[0]) }} />
                {data.logo_preview ? (
                  <div className="flex items-center gap-3">
                    <img src={data.logo_preview} alt="Logo preview" className="w-14 h-14 rounded-xl object-cover border border-white/10" />
                    <div>
                      <p className="text-sm text-white">{data.logo_file?.name}</p>
                      <button onClick={() => { logoInputRef.current?.click() }} className="text-xs mt-0.5" style={{ color: '#5C47FF' }}>Cambiar logo</button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => logoInputRef.current?.click()}
                    className="w-full flex items-center justify-center gap-2 py-4 rounded-xl border-dashed text-sm text-gray-500 transition-colors hover:border-white/20 hover:text-gray-400"
                    style={{ border: '1.5px dashed rgba(255,255,255,0.12)', backgroundColor: 'rgba(255,255,255,0.02)' }}
                  >
                    <span className="text-lg">📷</span>
                    Subir logo (PNG, JPG, SVG)
                  </button>
                )}
              </div>

              {data.servicios.includes('carta') && (
                <div>
                  <label className="text-xs text-gray-500 uppercase tracking-wider block mb-1.5">Tu carta en PDF <span className="normal-case text-gray-600">(opcional)</span></label>
                  <input ref={pdfInputRef} type="file" accept="application/pdf" className="hidden" onChange={e => { if (e.target.files?.[0]) handlePdf(e.target.files[0]) }} />
                  {data.carta_pdf ? (
                    <div className="flex items-center gap-3 p-3 rounded-xl" style={{ backgroundColor: 'rgba(92,71,255,0.08)', border: '1px solid rgba(92,71,255,0.2)' }}>
                      <span className="text-xl">📄</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-white truncate">{data.carta_pdf.name}</p>
                        <p className="text-xs text-gray-500">Importaremos tus platos automáticamente</p>
                      </div>
                      <button onClick={() => { pdfInputRef.current?.click() }} className="text-xs flex-shrink-0" style={{ color: '#5C47FF' }}>Cambiar</button>
                    </div>
                  ) : (
                    <button
                      onClick={() => pdfInputRef.current?.click()}
                      className="w-full flex items-center justify-center gap-2 py-4 rounded-xl border-dashed text-sm text-gray-500 transition-colors hover:border-white/20 hover:text-gray-400"
                      style={{ border: '1.5px dashed rgba(255,255,255,0.12)', backgroundColor: 'rgba(255,255,255,0.02)' }}
                    >
                      <span className="text-lg">📄</span>
                      Subir carta en PDF (importaremos los platos)
                    </button>
                  )}
                </div>
              )}

              <div>
                <label className="text-xs text-gray-500 uppercase tracking-wider block mb-1.5">Contraseña WiFi <span className="normal-case text-gray-600">(opcional)</span></label>
                <input
                  type="text"
                  value={data.wifi}
                  onChange={e => set({ wifi: e.target.value })}
                  placeholder="Se mostrará en tu carta digital"
                  className="w-full px-4 py-3 rounded-xl text-sm bg-[#1f1f1f] border border-white/10 text-white placeholder-gray-600 outline-none focus:border-[#5C47FF]/60 transition-colors"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 4 — Cuenta */}
        {step === 4 && (
          <div>
            <h2 className="text-lg font-medium mb-1">Crea tu cuenta</h2>
            <p className="text-sm text-gray-500 mb-6">Tus datos de acceso a Fielo.</p>

            <div className="space-y-4">
              <div>
                <label className="text-xs text-gray-500 uppercase tracking-wider block mb-1.5">Tu nombre *</label>
                <input
                  type="text"
                  value={data.nombre_titular}
                  onChange={e => set({ nombre_titular: e.target.value })}
                  placeholder="Nombre y apellidos"
                  className="w-full px-4 py-3 rounded-xl text-sm bg-[#1f1f1f] border border-white/10 text-white placeholder-gray-600 outline-none focus:border-[#5C47FF]/60 transition-colors"
                />
              </div>

              <div>
                <label className="text-xs text-gray-500 uppercase tracking-wider block mb-1.5">Email *</label>
                <input
                  type="email"
                  value={data.email}
                  onChange={e => set({ email: e.target.value })}
                  placeholder="hola@tunegocio.com"
                  className="w-full px-4 py-3 rounded-xl text-sm bg-[#1f1f1f] border border-white/10 text-white placeholder-gray-600 outline-none focus:border-[#5C47FF]/60 transition-colors"
                />
              </div>

              <div>
                <label className="text-xs text-gray-500 uppercase tracking-wider block mb-1.5">Teléfono</label>
                <input
                  type="tel"
                  value={data.telefono}
                  onChange={e => set({ telefono: e.target.value })}
                  placeholder="+34 600 000 000"
                  className="w-full px-4 py-3 rounded-xl text-sm bg-[#1f1f1f] border border-white/10 text-white placeholder-gray-600 outline-none focus:border-[#5C47FF]/60 transition-colors"
                />
              </div>

              <div>
                <label className="text-xs text-gray-500 uppercase tracking-wider block mb-1.5">Contraseña *</label>
                <input
                  type="password"
                  value={data.password}
                  onChange={e => set({ password: e.target.value })}
                  placeholder="Mínimo 8 caracteres"
                  className="w-full px-4 py-3 rounded-xl text-sm bg-[#1f1f1f] border border-white/10 text-white placeholder-gray-600 outline-none focus:border-[#5C47FF]/60 transition-colors"
                />
              </div>

              {error && (
                <p className="text-sm text-red-400 text-center">{error}</p>
              )}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className={`flex gap-3 mt-8 ${step > 1 ? 'justify-between' : 'justify-end'}`}>
          {step > 1 && (
            <button
              onClick={() => setStep((s) => (s - 1) as StepId)}
              className="px-5 py-3 rounded-xl text-sm text-gray-400 hover:text-white transition-colors"
              style={{ backgroundColor: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}
            >
              ← Atrás
            </button>
          )}

          {step < 4 ? (
            <button
              onClick={next}
              disabled={!canNext()}
              className="flex-1 sm:flex-none sm:min-w-[160px] px-6 py-3 rounded-xl text-sm font-medium text-white transition-all"
              style={{
                backgroundColor: canNext() ? '#5C47FF' : 'rgba(92,71,255,0.3)',
                cursor: canNext() ? 'pointer' : 'not-allowed',
              }}
            >
              Continuar →
            </button>
          ) : (
            <button
              onClick={submit}
              disabled={!canNext() || loading}
              className="flex-1 sm:flex-none sm:min-w-[160px] px-6 py-3 rounded-xl text-sm font-medium text-white transition-all"
              style={{
                backgroundColor: canNext() && !loading ? '#5C47FF' : 'rgba(92,71,255,0.3)',
                cursor: canNext() && !loading ? 'pointer' : 'not-allowed',
              }}
            >
              {loading ? 'Creando cuenta…' : 'Empezar gratis →'}
            </button>
          )}
        </div>
      </div>

      <p className="text-xs text-gray-700 mt-6 text-center">
        Al registrarte aceptas los{' '}
        <span className="text-gray-600">términos de uso</span> de Fielo
        {' · '}
        <Link href="/admin/login" className="text-gray-600 hover:text-gray-400 transition-colors">
          Ya tengo cuenta
        </Link>
      </p>
    </main>
  )
}
