import { Link, Navigate } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, CheckCircle2, Layers } from 'lucide-react';
import { SUITE_PRODUCTS, type SuiteProduct } from '../data/suiteCatalog';

export default function ProductDetailPage({ slug }: { slug: SuiteProduct['slug'] }) {
  const product = SUITE_PRODUCTS.find(p => p.slug === slug);
  if (!product) return <Navigate to="/" replace />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div>
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-blue-600">
          <ArrowLeft className="w-3.5 h-3.5" />
          Volver a TopMedica.app
        </Link>
      </div>

      {/* Cabecera del producto */}
      <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-9 shadow-sm space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <img src={product.iconSrc} alt={product.name} className="w-16 h-16 rounded-2xl shadow-sm shrink-0" />
            <div className="space-y-1">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold">
                {product.badge}
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{product.name}</h1>
              <p className="text-xs sm:text-sm font-semibold text-blue-600">{product.tagline}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {product.secondaryUrl && product.secondaryUrlLabel && (
              <a href={product.secondaryUrl} target="_blank" rel="noreferrer" className="btn-secondary">
                {product.secondaryUrlLabel}
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            )}
            <a href={product.primaryUrl} target="_blank" rel="noreferrer" className="btn-primary">
              {product.primaryUrlLabel}
              <ArrowUpRight className="w-4 h-4" />
            </a>
          </div>
        </div>

        <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-4xl">{product.summary}</p>
      </section>

      {/* Capacidades clave */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {product.highlights.map(h => (
          <div key={h.title} className="card-base space-y-2">
            <h2 className="text-sm font-extrabold text-slate-900">{h.title}</h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{h.description}</p>
          </div>
        ))}
      </section>

      {/* Módulos + Flujo */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <section className="lg:col-span-2 card-base space-y-4">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-600" />
            <h2 className="text-base font-extrabold text-slate-900">Módulos y Servicios Incluidos</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {product.modules.map(m => (
              <div key={m.code} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="text-[10px] font-extrabold text-blue-600 uppercase tracking-wider">
                  Módulo {m.code}
                </span>
                <h3 className="text-sm font-bold text-slate-900">{m.name}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{m.detail}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="card-base space-y-4">
          <h2 className="text-base font-extrabold text-slate-900">Flujo Operativo</h2>
          <ol className="space-y-3">
            {product.workflow.map((step, i) => (
              <li key={i} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
