import { useNavigate } from 'react-router-dom';
import { ArrowRight, CreditCard, Lock, ShieldCheck, Zap } from 'lucide-react';
import type { NexusB2BSubscriptionState } from '../../../modules/nexus/services/nexusB2BSubscriptionService';

interface Props {
  subscription: NexusB2BSubscriptionState;
  requireSystemApi?: boolean;
  children: React.ReactNode;
}

/**
 * Compuerta comercial B2B: garantiza que únicamente usuarios registrados con
 * suscripción B2B pagada activa puedan consumir el motor de consulta o la conexión API.
 */
export default function NexusB2BPaidGate({
  subscription,
  requireSystemApi = false,
  children,
}: Props) {
  const navigate = useNavigate();

  if (!subscription.isPaidActive) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-800 rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-[11px] font-bold text-amber-800 dark:text-amber-300">
              Servicio B2B Exclusivo para Suscriptores Pagados
            </span>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
              Activa tu suscripción pagada de TopMedica Nexus para habilitar las consultas
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
              Tu cuenta institucional (<strong>{subscription.tenantName}</strong>) está registrada, pero actualmente se encuentra en estado{' '}
              <strong>
                {subscription.billingStatus === 'pending_payment'
                  ? 'Pendiente de pago / Plan gratuito'
                  : subscription.billingStatus === 'suspended'
                  ? 'Suspendida por facturación'
                  : 'Cancelada'}
              </strong>
              . TopMedica Nexus opera toda la infraestructura e integraciones internamente para ofrecerte un motor B2B listo para usar bajo suscripción activa.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl p-4 text-xs">
          <div>
            <p className="font-bold text-slate-900 dark:text-white">Servicio 1 · Validación de Usuarios y Órdenes</p>
            <p className="text-slate-500 dark:text-slate-400 mt-0.5">
              Consulta rápida por documento, evaluación completa de orden médica 1 a 1 y lotes por misma EPS.
            </p>
          </div>
          <div>
            <p className="font-bold text-slate-900 dark:text-white">Servicio 2 · Conexión de tu Sistema (API / Saludtools)</p>
            <p className="text-slate-500 dark:text-slate-400 mt-0.5">
              Puerta de entrada y salida JSON con API Key dedicada para integrar tu software sin configurar conectores EPS.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/nexus/subscription')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm active:scale-[0.98] transition-[transform,background-color]"
          >
            <CreditCard className="w-4 h-4" />
            Ver Planes B2B y Activar Servicio
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => navigate('/nexus/support')}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Conocer cómo funciona el servicio B2B
          </button>
        </div>
      </div>
    );
  }

  if (requireSystemApi && !subscription.allowSystemApiConnection) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-indigo-300 dark:border-indigo-800 rounded-2xl p-6 sm:p-8 shadow-sm space-y-4">
        <div className="flex items-start gap-4">
          <div className="w-11 h-11 rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
            <Zap className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <span className="text-[11px] font-mono font-bold text-indigo-600 dark:text-indigo-400">
              PLAN ACTUAL: {subscription.planName.toUpperCase()}
            </span>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              La conexión directa de sistemas externos requiere el Plan Profesional + API o Enterprise
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
              Tu plan actual incluye el <strong>Servicio 1 (Validación de Usuarios en Portal Web)</strong>. Para habilitar credenciales API Key, Webhook y la Pasarela JSON con Saludtools u otro HIS, actualiza tu plan B2B.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/nexus/subscription')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
          >
            Actualizar a Profesional + API <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => navigate('/nexus/evaluator')}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200"
          >
            Ir a Validar Usuarios (Incluido en tu plan)
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Barra compacta de estado de suscripción B2B activa */}
      <div className="px-4 py-2.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/70 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-200">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>
            Suscripción B2B activa: <strong>{subscription.planName}</strong> · Red institucional operada internamente por TopMedica
          </span>
        </div>
        <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
          <span className="text-slate-700 dark:text-slate-300">
            Disponibles este mes:{' '}
            <strong className="text-emerald-700 dark:text-emerald-300">
              {subscription.remainingMonthlyQueries.toLocaleString('es-CO')}
            </strong>{' '}
            / {subscription.includedMonthlyQueries.toLocaleString('es-CO')} consultas
          </span>
          <button
            type="button"
            onClick={() => navigate('/nexus/subscription')}
            className="font-sans font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Mi Plan
          </button>
        </div>
      </div>

      {children}
    </div>
  );
}
