'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

const TIPOS = [
  { id: 'restaurante', label: '🍽️ Restaurante / Bar' },
  { id: 'cafeteria', label: '☕ Cafetería' },
  { id: 'clinica', label: '🏥 Clínica / Salud' },
  { id: 'belleza', label: '💅 Salón de belleza / Barbería' },
  { id: 'tienda', label: '🛍️ Tienda' },
  { id: 'otro', label: '🏪 Otro negocio' },
]

export default function RegistroPage() {
  const [form, setForm] = useState({
    nombre: '',
    email: '',
    password: '',
    tipo_negocio: 'restaurante',
  })
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setCargando(true)
    setError('')

    const res = await fetch('/api/auth/registro', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })

    const data = await res.json()

    if (res.ok) {
      router.push('/admin')
      router.refresh()
    } else {
      setError(data.error ?? 'Error al crear la cuenta')
      setCargando(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0d0d0d] px-4 py-12">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8 gap-3">
          <Link href="/" className="flex items-center gap-2.5">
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
            <span className="text-white text-2xl font-medium tracking-[-0.03em]">fielo</span>
          </Link>
          <p className="text-gray-500 text-sm">30 días gratis, sin tarjeta de crédito</p>
        </div>

        <div className="rounded-2xl px-8 py-10" style={{ backgroundColor: '#161616', border: '0.5px solid rgba(255,255,255,0.07)' }}>
          <h1 className="text-white text-lg font-medium mb-1">Crear cuenta</h1>
          <p className="text-gray-500 text-sm mb-6">Empieza a fidelizar a tus clientes hoy</p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">
                Nombre del negocio
              </label>
              <input
                type="text"
                value={form.nombre}
                onChange={(e) => setForm(f => ({ ...f, nombre: e.target.value }))}
                required
                placeholder="Ej: Clínica Dental Sol, Salón Eva, Cafetería La Plaza..."
                className="w-full bg-[#1f1f1f] text-white rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#5C47FF]/50 border border-white/5"
              />
            </div>

            <div>
              <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">
                Tipo de negocio
              </label>
              <select
                value={form.tipo_negocio}
                onChange={(e) => setForm(f => ({ ...f, tipo_negocio: e.target.value }))}
                className="w-full bg-[#1f1f1f] text-white rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#5C47FF]/50 border border-white/5"
              >
                {TIPOS.map(t => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">
                Email
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))}
                required
                placeholder="hola@tunegocio.com"
                autoComplete="email"
                className="w-full bg-[#1f1f1f] text-white rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#5C47FF]/50 border border-white/5"
              />
            </div>

            <div>
              <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">
                Contraseña
              </label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm(f => ({ ...f, password: e.target.value }))}
                required
                minLength={8}
                placeholder="Mínimo 8 caracteres"
                autoComplete="new-password"
                className="w-full bg-[#1f1f1f] text-white rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#5C47FF]/50 border border-white/5"
              />
            </div>

            {error && (
              <p className="text-red-400 text-sm text-center">{error}</p>
            )}

            <button
              type="submit"
              disabled={cargando}
              className="w-full font-medium py-3 rounded-xl text-sm mt-2 transition-all disabled:opacity-50"
              style={{ backgroundColor: '#5C47FF', color: 'white' }}
            >
              {cargando ? 'Creando cuenta...' : 'Empezar gratis →'}
            </button>
          </form>

          <p className="text-center text-xs text-gray-600 mt-6">
            ¿Ya tienes cuenta?{' '}
            <Link href="/admin/login" className="text-gray-400 hover:text-white transition-colors">
              Iniciar sesión
            </Link>
          </p>
        </div>

        <p className="text-center text-xs text-gray-700 mt-6">
          Al registrarte aceptas los términos de uso de Fielo
        </p>
      </div>
    </div>
  )
}
