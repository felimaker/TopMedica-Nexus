import { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  CreditCard,
  KeyRound,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { useNotify } from '../../../contexts/NotificationContext';
import { InfoTip } from '../../../shared/components/InfoTip';
import {
  SALES_WHATSAPP_DISPLAY,
  SALES_WHATSAPP_NUMBER,
} from '../../../master/config/subscriptionPlans';
import {
  loadNexusB2BSubscription,
  NEXUS_B2B_PLANS,
  rotateNexusB2BApiKey,
  saveNexusB2BSubscription,
  type NexusB2BPlanCode,
  type NexusB2BSubscriptionState,
} from '../../../modules/nexus/services/nexusB2BSubscriptionService';

export default function NexusB2BSubscriptionPage() {
  const { currentTenant, tenants, subscription: platformSub, isAdmin } = useAuth();
  const { notify } = useNotify();
  const tenant = currentTenant ?? tenants[0] ?? null;
  const tenantId = tenant?.id ?? 'standalone-nexus';

  const [subState, setSubState] = useState<NexusB2BSubscriptionState>(() =>
    loadNexusB2BSubscription({
      tenantId,
      tenant,
      platformSubscription: platformSub,
    }),
  );

  const usagePct = Math.min(
    100,
    Math.round(
      (subState.consumedMonthlyQueries / Math.max(1, subState.includedMonthlyQueries)) * 100,
    ),
  );

  function handleSelectPlanForAccount(planCode: NexusB2BPlanCode) {
    const updated = saveNexusB2BSubscription({
      ...subState,
      planCode,
      billingStatus: 'active_paid',
    });
    setSubState(updated);
    notify({
      type: 'success',
      title: 'Plan B2B actualizado en tu cuenta',
      message: `Quedó activo ${updated.planName} con ${updated.includedMonthlyQueries.toLocaleString('es-CO')} consultas/mes.`,
    });
  }

  function handleToggleDemoPaidState() {
    const nextStatus = subState.isPaidActive ? 'pending_payment' : 'active_paid';
    const updated = saveNexusB2BSubscription({
      ...subState,
      billingStatus: nextStatus,
    });
    setSubState(updated);
    notify({
      type: nextStatus === 'active_paid' ? 'success' : 'info',
      title:
        nextStatus === 'active_paid'
          ? 'Suscripción B2B activada'
          : 'Vista de usuario sin pago activo habilitada',
      message:
        nextStatus === 'active_paid'
          ? 'Ya puedes ejecutar consultas y conexión de sistemas.'
          : 'Ahora puedes verificar cómo Nexus bloquea el consumo para cuentas no pagadas.',
    });
  }

  function handleRotateKey() {
    const { updated, plainNewKey } = rotateNexusB2BApiKey(subState);
    setSubState(updated);
    void navigator.clipboard.writeText(plainNewKey);
    notify({
      type: 'success',
      title: 'Nueva API Key B2B generada y copiada',
      message: 'Guárdala en tu sistema externo (Saludtools / HIS). Por seguridad luego se mostrará enmascarada.',
    });
  }

  return (
    <div className="space-y-6">
      {/* Resumen de Suscripción Pagada y Bolsa de Consultas */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                Mi Suscripción B2B, Bolsa de Consultas y Llaves de Acceso
              </h1>
              <InfoTip
                title="Plan B2B y Consumo Mensual"
                description="TopMedica Nexus funciona como un servicio B2B por suscripción para empresas e instituciones registradas. No debes preocuparte por servidores ni integraciones con EPS: TopMedica opera toda la red internamente."
                tips={[
                  'Cada validación de usuario o paciente recibido por API descuenta 1 consulta de tu bolsa mensual.',
                  'Si tu empresa solo valida pacientes manualmente, usa el Plan Esencial. Si conectas Saludtools o tu HIS por JSON/API, usa Profesional + API.',
                ]}
              />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Cliente registrado: <strong>{subState.tenantName}</strong> · Ciclo mensual vigente hasta{' '}
              {new Date(subState.currentPeriodEnd).toLocaleDateString('es-CO')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold ${
                subState.isPaidActive
                  ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                  : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {subState.isPaidActive ? 'Suscripción B2B Pagada · Activa' : 'Suscripción Pendiente de Pago'}
            </span>
            {isAdmin && (
              <button
                type="button"
                onClick={handleToggleDemoPaidState}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                title="Permite previsualizar el bloqueo para usuarios registrados sin pago activo"
              >
                {subState.isPaidActive ? 'Simular cuenta sin pago' : 'Reactivar suscripción pagada'}
              </button>
            )}
          </div>
        </div>

        {/* Barra de consumo mensual */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
          <div className="lg:col-span-7 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800 dark:text-slate-200">
                Consumo del mes ({subState.planName})
              </span>
              <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                {subState.consumedMonthlyQueries.toLocaleString('es-CO')} /{' '}
                {subState.includedMonthlyQueries.toLocaleString('es-CO')} consultas ({usagePct}%)
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-indigo-600 transition-[width]"
                style={{ width: `${usagePct}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              Disponibles: <strong>{subState.remainingMonthlyQueries.toLocaleString('es-CO')}</strong> consultas · Tarifa consulta adicional: ${subState.extraQueryFeeCop.toLocaleString('es-CO')} COP
            </p>
          </div>

          <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col justify-between gap-2 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 pt-3 lg:pt-0 lg:pl-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Valor mensual del servicio:</span>
              <span className="font-extrabold text-slate-900 dark:text-white tabular-nums">
                ${subState.monthlyPriceCop.toLocaleString('es-CO')} COP / mes
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Conexión de sistema externo (API):</span>
              <span className="font-bold text-slate-800 dark:text-slate-200">
                {subState.allowSystemApiConnection ? 'Habilitada (In/Out JSON)' : 'No incluida en este plan'}
              </span>
            </div>
          </div>
        </div>

        {/* Credenciales B2B del cliente para conectar su sistema */}
        {subState.isPaidActive && subState.allowSystemApiConnection && (
          <div className="p-4 rounded-2xl border border-indigo-200 dark:border-indigo-900/70 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-indigo-900 dark:text-indigo-200">
                  Credenciales B2B para Conectar tu Sistema (Saludtools / HIS / ERP)
                </h2>
              </div>
              <button
                type="button"
                onClick={handleRotateKey}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 text-[11px] font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50"
              >
                <RefreshCw className="w-3 h-3" /> Generar / Rotar API Key
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Client ID Corporativo</span>
                  <code className="font-mono font-bold text-slate-900 dark:text-white">{subState.apiClientId}</code>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(subState.apiClientId);
                    notify({ type: 'info', title: 'Client ID copiado', message: subState.apiClientId });
                  }}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Llave Secreta B2B (Bearer Token)</span>
                  <code className="font-mono font-bold text-emerald-700 dark:text-emerald-400 truncate block">
                    {subState.apiKeyFullPreview || subState.apiKeyMasked}
                  </code>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(subState.apiKeyFullPreview || subState.apiKeyMasked);
                    notify({ type: 'info', title: 'API Key copiada', message: 'Lista para usar en el header Authorization.' });
                  }}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 shrink-0"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Catálogo de Planes Comerciales B2B */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Planes Comerciales B2B — Motor de Consulta TopMedica Nexus
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Elige según la modalidad de tu empresa: solo validación de usuarios en web o conexión completa con tu sistema clínico.
            </p>
          </div>
          <a
            href={`https://wa.me/${SALES_WHATSAPP_NUMBER}?text=${encodeURIComponent(
              `Hola TopMedica, deseo contratar/ampliar el servicio B2B de TopMedica Nexus para ${subState.tenantName}.`,
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            Hablar con Ventas B2B ({SALES_WHATSAPP_DISPLAY})
          </a>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {NEXUS_B2B_PLANS.map(plan => {
            const isCurrent = subState.planCode === plan.code && subState.isPaidActive;
            return (
              <div
                key={plan.code}
                className={`rounded-2xl p-5 bg-white dark:bg-slate-900 border flex flex-col justify-between gap-5 shadow-sm ${
                  plan.recommended
                    ? 'border-indigo-500 ring-1 ring-indigo-500/30'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        plan.recommended
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {plan.badge}
                    </span>
                    {isCurrent && (
                      <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                        ● Plan Actual
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">{plan.name}</h3>
                    <p className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums mt-1">
                      ${plan.monthlyPriceCop.toLocaleString('es-CO')}{' '}
                      <span className="text-xs font-normal text-slate-400">COP / mes</span>
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                      {plan.targetAudience}
                    </p>
                  </div>

                  <ul className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300">
                    {plan.features.map(f => (
                      <li key={f} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={isCurrent}
                  onClick={() => handleSelectPlanForAccount(plan.code)}
                  className={`w-full py-2.5 rounded-xl text-xs font-bold transition-[transform,background-color] active:scale-[0.98] ${
                    isCurrent
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 cursor-default'
                      : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm'
                  }`}
                >
                  {isCurrent ? 'Plan Activo en tu Cuenta' : `Activar ${plan.name}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
