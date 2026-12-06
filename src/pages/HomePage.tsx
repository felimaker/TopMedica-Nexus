import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, CheckCircle2, Globe2, ShieldCheck } from 'lucide-react';
import { ECOSYSTEM_DOMAINS, SUITE_PRODUCTS } from '../data/suiteCatalog';

export default function HomePage() {
  const suites = SUITE_PRODUCTS.filter(p => p.category === 'suite');
  const apps = SUITE_PRODUCTS.filter(p => p.category === 'app');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-12">
      {/* Hero */}
      <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-10 shadow-sm">
        <div className="max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold">
            <ShieldCheck className="w-3.5 h-3.5" />
            Motor Central · TopMedica Nexus
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
            TopMedica Nexus: Motor de auditoría, conectividad y operaciones clínicas
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Plataforma principal de <strong>TopMedica Nexus</strong> para evaluación clínica, gateway externo,
            monitoreo en tiempo real, gestión de instituciones y centro de datos. Conecta de forma nativa con{' '}
            <strong>TopMedica App</strong>, <strong>TopMedica Lab</strong>, <strong>iPacks</strong> y{' '}
            <strong>Remote</strong>.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link to="/nexus/dashboard" className="btn-primary">
              Abrir TopMedica Nexus
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/nexus/login" className="btn-secondary">
              Iniciar sesión Nexus
            </Link>
          </div>
        </div>
      </section>

      {/* Las 3 Grandes Suites */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-blue-600">Conexiones del Motor</p>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Plataformas Conectadas a Nexus</h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {suites.map(item => (
            <div key={item.slug} className="card-base flex flex-col justify-between gap-5 hover:border-blue-300 transition-colors">
              <div className="space-y-3.5">
                <div className="flex items-start justify-between gap-3">
                  <img src={item.iconSrc} alt={item.name} className="w-12 h-12 rounded-2xl shadow-sm" />
                  <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold">
                    {item.badge}
                  </span>
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">{item.name}</h3>
                  <p className="text-xs font-semibold text-blue-600 mt-0.5">{item.tagline}</p>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{item.summary}</p>
                <ul className="space-y-1.5 pt-1">
                  {item.modules.slice(0, 3).map(m => (
                    <li key={m.code} className="flex items-center gap-2 text-xs text-slate-700">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>
                        <strong>{m.name}:</strong> {m.detail}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                <Link to={`/${item.slug}`} className="btn-primary flex-1 text-center">
                  Ver página completa
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Aplicaciones Conectadas: iPacks y Remote */}
      <section className="space-y-5">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-600">Conectividad &amp; Operación</p>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Aplicaciones Especializadas</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {apps.map(app => (
            <div key={app.slug} className="card-base flex flex-col justify-between gap-5 hover:border-indigo-300 transition-colors">
              <div className="space-y-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img src={app.iconSrc} alt={app.name} className="w-12 h-12 rounded-2xl shadow-sm" />
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900">{app.name}</h3>
                      <p className="text-xs font-semibold text-indigo-600">{app.tagline}</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-bold shrink-0">
                    {app.badge}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{app.summary}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-slate-100">
                <Link to={`/${app.slug}`} className="btn-primary">
                  Ver detalle de {app.name}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <a href={app.primaryUrl} target="_blank" rel="noreferrer" className="btn-secondary">
                  {app.primaryUrlLabel}
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Mapa de Dominios Oficiales */}
      <section className="card-base space-y-4">
        <div className="flex items-center gap-2">
          <Globe2 className="w-4 h-4 text-blue-600" />
          <h2 className="text-sm sm:text-base font-extrabold text-slate-900">Dominios Oficiales del Ecosistema</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {ECOSYSTEM_DOMAINS.map(d => (
            <div key={d.domain} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
              <img src={d.icon} alt={d.domain} className="w-9 h-9 rounded-xl shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-slate-900 truncate">{d.domain}</p>
                <p className="text-[11px] text-slate-500 leading-snug">{d.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
