import Link from 'next/link'

const LOGO_SVG = (
  <svg width="36" height="36" viewBox="0 0 72 72" fill="none" xmlns="http://www.w3.org/2000/svg">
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

export default function Landing() {
  return (
    <main className="min-h-screen bg-[#0d0d0d] text-white flex flex-col">
      {/* NAV */}
      <nav className="flex items-center justify-between px-6 py-4 max-w-5xl mx-auto w-full">
        <div className="flex items-center gap-2.5">
          {LOGO_SVG}
          <span className="text-xl font-medium tracking-[-0.03em]">fielo</span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/admin/login" className="text-sm text-gray-400 hover:text-white transition-colors">
            Iniciar sesión
          </Link>
          <Link
            href="/registro"
            className="text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            style={{ backgroundColor: '#5C47FF', color: 'white' }}
          >
            Empezar gratis
          </Link>
        </div>
      </nav>

      {/* HERO */}
      <section className="flex-1 flex flex-col items-center justify-center text-center px-6 py-20">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-gray-400 mb-8">
          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: '#5C47FF' }} />
          Experiencia de cliente para cualquier negocio
        </div>

        <h1 className="text-4xl sm:text-6xl font-medium tracking-tight mb-6 max-w-2xl leading-tight">
          Digitaliza tu negocio,<br />
          <span style={{ color: '#5C47FF' }}>fideliza tus clientes</span>
        </h1>

        <p className="text-gray-400 text-lg max-w-md mb-10 leading-relaxed">
          Carta digital con QR, tarjetas de fidelización para el wallet del móvil
          y panel de gestión. Todo en uno, para cualquier negocio.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 items-center">
          <Link
            href="/registro"
            className="inline-flex items-center gap-2 font-medium px-7 py-3.5 rounded-xl transition-colors text-sm"
            style={{ backgroundColor: '#5C47FF', color: 'white' }}
          >
            Crear cuenta gratis
            <span aria-hidden>→</span>
          </Link>
          <Link
            href="/admin/login"
            className="text-sm text-gray-500 hover:text-gray-300 transition-colors px-4 py-3"
          >
            Ya tengo cuenta
          </Link>
        </div>

        <p className="text-gray-600 text-xs mt-4">30 días gratis · Sin tarjeta de crédito · Listo en minutos</p>
      </section>

      {/* SERVICIOS */}
      <section className="py-16 px-6 border-t border-white/5">
        <div className="max-w-5xl mx-auto grid sm:grid-cols-2 gap-6">
          <div className="p-8 rounded-2xl bg-white/[0.03] border border-white/[0.08]">
            <div className="text-3xl mb-4">📱</div>
            <h3 className="font-medium text-lg mb-2">Carta digital</h3>
            <p className="text-gray-500 text-sm leading-relaxed mb-4">
              Tu menú siempre actualizado. Los clientes acceden con el QR de la mesa,
              sin descargas. Multiidioma, con fotos y gestión de alérgenos.
            </p>
            <ul className="text-xs text-gray-600 space-y-1">
              <li>✓ QR personalizado para cada mesa</li>
              <li>✓ Cambios en tiempo real</li>
              <li>✓ Español, inglés y más idiomas</li>
            </ul>
          </div>
          <div className="p-8 rounded-2xl bg-white/[0.03] border border-white/[0.08]">
            <div className="text-3xl mb-4">🎫</div>
            <h3 className="font-medium text-lg mb-2">Tarjetas de fidelización</h3>
            <p className="text-gray-500 text-sm leading-relaxed mb-4">
              Sellos digitales que se guardan en Apple Wallet y Google Wallet.
              Premia a tus clientes habituales sin papel ni apps extras.
            </p>
            <ul className="text-xs text-gray-600 space-y-1">
              <li>✓ Se instala en el wallet del móvil</li>
              <li>✓ Sello con QR, sin contacto</li>
              <li>✓ Recompensas por sello o tarjeta completa</li>
            </ul>
          </div>
        </div>
      </section>

      {/* TIPOS DE NEGOCIO */}
      <section className="py-16 px-6 border-t border-white/5">
        <div className="max-w-5xl mx-auto">
          <p className="text-center text-xs text-gray-600 uppercase tracking-widest mb-8">
            Para cualquier tipo de negocio
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {['🍽️ Restaurantes', '☕ Cafeterías', '✂️ Barberías', '🛍️ Tiendas', '🏋️ Gimnasios', '💅 Salones', '🏥 Clínicas'].map((tipo) => (
              <span
                key={tipo}
                className="px-4 py-2 rounded-full bg-white/5 border border-white/10 text-sm text-gray-400"
              >
                {tipo}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* PRECIO */}
      <section className="py-16 px-6 border-t border-white/5">
        <div className="max-w-sm mx-auto text-center">
          <p className="text-xs text-gray-600 uppercase tracking-widest mb-6">Precio</p>
          <div className="p-8 rounded-2xl bg-white/[0.03] border border-[#5C47FF]/30">
            <p className="text-5xl font-medium mb-2">50€</p>
            <p className="text-gray-500 text-sm mb-6">al mes · todo incluido</p>
            <ul className="text-sm text-gray-400 space-y-2 text-left mb-8">
              <li>✓ Carta digital ilimitada</li>
              <li>✓ Tarjetas de fidelización ilimitadas</li>
              <li>✓ Panel de gestión</li>
              <li>✓ Soporte incluido</li>
            </ul>
            <Link
              href="/registro"
              className="block w-full font-medium py-3 rounded-xl text-sm text-center transition-colors"
              style={{ backgroundColor: '#5C47FF', color: 'white' }}
            >
              Empezar 30 días gratis →
            </Link>
          </div>
        </div>
      </section>

      {/* DEMOS */}
      <section className="py-16 px-6 border-t border-white/5">
        <div className="max-w-5xl mx-auto">
          <p className="text-center text-xs text-gray-600 uppercase tracking-widest mb-8">
            Ver en acción
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {[
              { slug: 'demo', label: 'Restaurante Demo', sub: 'Cocina mediterránea' },
              { slug: 'hommus-falafel', label: 'Hommus Falafel', sub: 'Cocina sirio-libanesa' },
            ].map((r) => (
              <Link
                key={r.slug}
                href={`/${r.slug}`}
                className="flex flex-col items-start gap-0.5 px-5 py-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/[0.08] hover:border-white/20 transition-all min-w-[200px]"
              >
                <span className="text-sm font-medium">{r.label}</span>
                <span className="text-xs text-gray-500">{r.sub}</span>
                <span className="text-xs mt-2" style={{ color: '#5C47FF' }}>Ver carta →</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="py-20 px-6 text-center border-t border-white/5">
        <h2 className="text-2xl font-medium mb-4">¿Listo para fidelizar tus clientes?</h2>
        <p className="text-gray-400 text-sm mb-8">
          Crea tu cuenta en segundos y empieza a usar Fielo gratis durante 30 días.
        </p>
        <Link
          href="/registro"
          className="inline-flex items-center gap-2 font-medium px-8 py-4 rounded-xl transition-colors"
          style={{ backgroundColor: '#5C47FF', color: 'white' }}
        >
          Crear cuenta gratis →
        </Link>
      </section>

      <footer className="py-6 text-center border-t border-white/5">
        <p className="text-gray-700 text-xs">
          © {new Date().getFullYear()} Fielo · <a href="mailto:hola@fielo.app" className="hover:text-gray-500 transition-colors">hola@fielo.app</a>
        </p>
      </footer>
    </main>
  )
}
