'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function LoginPage() {
  const [usuario, setUsuario] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setCargando(true)
    setError('')

    const res = await fetch('/api/admin/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usuario, password }),
    })

    if (res.ok) {
      router.push('/admin')
      router.refresh()
    } else {
      const data = await res.json()
      setError(data.error ?? 'Error al iniciar sesión')
      setCargando(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0d0d0d] px-4">
      <div className="w-full max-w-sm">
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
          <p className="text-gray-500 text-sm">Panel de administración</p>
        </div>

        <div className="w-full px-8 py-10 rounded-2xl" style={{ backgroundColor: '#161616', border: '0.5px solid rgba(255,255,255,0.07)' }}>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">
                Email o usuario
              </label>
              <input
                type="text"
                value={usuario}
                onChange={(e) => setUsuario(e.target.value)}
                required
                autoComplete="username"
                className="w-full bg-[#1f1f1f] text-white rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#5C47FF]/50 border border-white/5"
                placeholder="hola@tunegocio.com"
              />
            </div>

            <div>
              <label className="text-xs text-gray-500 uppercase tracking-widest mb-1.5 block">
                Contraseña
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                className="w-full bg-[#1f1f1f] text-white rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#5C47FF]/50 border border-white/5"
                placeholder="••••••••"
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
              {cargando ? 'Entrando...' : 'Entrar'}
            </button>
          </form>

          <p className="text-center text-xs text-gray-600 mt-6">
            ¿No tienes cuenta?{' '}
            <Link href="/registro" className="text-gray-400 hover:text-white transition-colors">
              Crear cuenta gratis
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
