import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, Menu, X } from 'lucide-react';

const NAV_ITEMS = [
  { to: '/', label: 'Inicio' },
  { to: '/app', label: 'TopMedica App' },
  { to: '/nexus', label: 'Nexus' },
  { to: '/lab', label: 'Lab' },
  { to: '/ipacks', label: 'iPacks' },
  { to: '/remote', label: 'Remote' },
];

export default function SuiteLayout({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/50 text-slate-900">
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <img src="/favicon.svg" alt="TopMedica" className="w-9 h-9 rounded-xl shadow-sm" />
            <div>
              <span className="font-extrabold text-base text-slate-900 block leading-none tracking-tight">
                TopMedica<span className="text-blue-600">.app</span>
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Suite Clínica &amp; Conectividad
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map(item => {
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                    active
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-2">
            <a
              href="https://topmedica.co/login"
              target="_blank"
              rel="noreferrer"
              className="btn-primary py-2 px-3.5 text-xs"
            >
              Ingresar a Plataforma
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>

          <button
            type="button"
            aria-label="Abrir menú"
            onClick={() => setMobileOpen(v => !v)}
            className="md:hidden p-2 rounded-xl border border-slate-200 bg-white text-slate-700"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
            {NAV_ITEMS.map(item => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`block px-3 py-2.5 rounded-xl text-xs font-bold ${
                  pathname === item.to ? 'bg-blue-50 text-blue-700' : 'text-slate-700'
                }`}
              >
                {item.label}
              </Link>
            ))}
            <a
              href="https://topmedica.co/login"
              target="_blank"
              rel="noreferrer"
              className="btn-primary w-full mt-2"
            >
              Ingresar a Plataforma
              <ArrowUpRight className="w-4 h-4" />
            </a>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-white border-t border-slate-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <img src="/favicon.svg" alt="TopMedica" className="w-7 h-7 rounded-lg" />
            <div className="text-xs text-slate-500">
              <strong className="text-slate-800">TopMedica Medical Technology</strong> · Ecosistema Clínico Unificado
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-500">
            <a href="https://topmedica.co" target="_blank" rel="noreferrer" className="hover:text-blue-600">
              topmedica.co
            </a>
            <a href="https://topmedica.com.co" target="_blank" rel="noreferrer" className="hover:text-blue-600">
              topmedica.com.co
            </a>
            <a href="https://topmedica.us" target="_blank" rel="noreferrer" className="hover:text-blue-600">
              topmedica.us
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
