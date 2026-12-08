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
        <div className="text-center mb-8">
          <Link href="/" className="text-white text-2xl font-bold tracking-tight">
            fi<span className="text-[#c9a96e]">e</span>lo
          </Link>
          <p className="text-gray-500 text-sm mt-2">30 días gratis, sin tarjeta de crédito</p>
        </div>

        <div className="rounded-2xl px-8 py-10" style={{ backgroundColor: '#1a1a1a' }}>
          <h1 className="text-white text-xl font-bold mb-6">Crear cuenta</h1>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label className="text-xs text-gray-400 uppercase tracking-widest mb-1.5 block">
                Nombre del negocio
              </label>
              <input
                type="text"
                value={form.nombre}
                onChange={(e) => setForm(f => ({ ...f, nombre: e.target.value }))}
                required
                placeholder="Ej: Clínica Dental Sol, Salón Eva, Cafetería La Plaza..."
                className="w-full bg-[#2a2a2a] text-white rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#c9a96e]/40 border border-white/5"
              />
            </div>

            <div>
              <label className="text-xs text-gray-400 uppercase tracking-widest mb-1.5 block">
                Tipo de negocio
              </label>
              <select
                value={form.tipo_negocio}
                onChange={(e) => setForm(f => ({ ...f, tipo_negocio: e.target.value }))}
                className="w-full bg-[#2a2a2a] text-white rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#c9a96e]/40 border border-white/5"
              >
                {TIPOS.map(t => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-gray-400 uppercase tracking-widest mb-1.5 block">
                Email
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))}
                required
                placeholder="hola@tunegocio.com"
                autoComplete="email"
                className="w-full bg-[#2a2a2a] text-white rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#c9a96e]/40 border border-white/5"
              />
            </div>

            <div>
              <label className="text-xs text-gray-400 uppercase tracking-widest mb-1.5 block">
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
                className="w-full bg-[#2a2a2a] text-white rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#c9a96e]/40 border border-white/5"
              />
            </div>

            {error && (
              <p className="text-red-400 text-sm text-center">{error}</p>
            )}

            <button
              type="submit"
              disabled={cargando}
              className="w-full bg-[#c9a96e] text-[#0d0d0d] font-bold py-3 rounded-xl text-sm mt-2 transition-opacity disabled:opacity-50 hover:bg-[#d4b87d]"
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
