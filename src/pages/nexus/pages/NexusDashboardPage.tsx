import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDownUp,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  Network,
  Search,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { useNotify } from '../../../contexts/NotificationContext';
import { InfoTip } from '../../../shared/components/InfoTip';
import {
  loadNexusB2BCertificates,
  loadNexusB2BSubscription,
  recordNexusB2BConsultations,
  runQuickUserLookupB2B,
} from '../../../modules/nexus/services/nexusB2BSubscriptionService';

const COMMON_PAYERS = [
  'EPS Sanitas',
  'EPS Sura',
  'Nueva EPS',
  'Compensar EPS',
  'Salud Total EPS',
  'Emssanar EPS',
  'Coosalud EPS',
  'Asmet Salud EPS',
  'Sura Póliza Salud',
  'Seguros Bolívar Póliza',
];

export default function NexusDashboardPage() {
  const navigate = useNavigate();
  const { currentTenant, tenants, subscription: platformSub } = useAuth();
  const { notify } = useNotify();
  const tenant = currentTenant ?? tenants[0] ?? null;
  const tenantId = tenant?.id ?? 'standalone-nexus';

  const [subState, setSubState] = useState(() =>
    loadNexusB2BSubscription({ tenantId, tenant, platformSubscription: platformSub }),
  );
  const [certificates, setCertificates] = useState(() => loadNexusB2BCertificates(tenantId));

  // Consulta rápida directa desde el inicio
  const [docType, setDocType] = useState('CC');
  const [docNumber, setDocNumber] = useState('');
  const [payerName, setPayerName] = useState('EPS Sanitas');
  const [quickResult, setQuickResult] = useState<ReturnType<typeof runQuickUserLookupB2B> | null>(null);

  function handleQuickConsult(e: FormEvent) {
    e.preventDefault();
    if (!subState.isPaidActive) {
      notify({
        type: 'warning',
        title: 'Suscripción B2B requerida',
        message: 'Activa un plan B2B pagado para ejecutar consultas en el motor.',
      });
      navigate('/nexus/subscription');
      return;
    }
    if (!docNumber.trim()) return;

    const result = runQuickUserLookupB2B({
      documentType: docType,
      documentNumber: docNumber.trim(),
      payerName,
    });
    setQuickResult(result);

    const updated = recordNexusB2BConsultations({
      tenantId,
      tenant,
      platformSubscription: platformSub,
      entries: [
        {
          serviceChannel: 'quick_user_lookup',
          sourceSystem: 'nexus_b2b_portal',
          certificateCode: result.certificateCode,
          patientDocumentType: docType,
          patientDocumentNumber: docNumber.trim(),
          patientFullName: result.resolvedName,
          payerName,
          regimeLabel: result.regimeLabel,
          verdictStatus: result.verdictStatus,
          scorePct: result.scorePct,
          summaryMessage: result.summaryMessage,
          billableUnits: 1,
          responsePayload: result.jsonPayload,
        },
      ],
    });
    setSubState(updated.subscription);
    setCertificates(updated.certificates);
  }

  return (
    <div className="space-y-6">
      {/* Cabecera comercial del Motor B2B de Consulta */}
      <div className="rounded-2xl bg-gradient-to-r from-indigo-950 via-slate-900 to-indigo-950 text-white p-6 shadow-md space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-[11px] font-mono font-bold text-indigo-200">
                <Network className="w-3.5 h-3.5" /> TopMedica Nexus · Motor B2B de Consulta en Salud
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  subState.isPaidActive
                    ? 'bg-emerald-500/20 border border-emerald-400/30 text-emerald-200'
                    : 'bg-amber-500/20 border border-amber-400/30 text-amber-200'
                }`}
              >
                {subState.isPaidActive
                  ? `Suscriptor Pagado · ${subState.planName}`
                  : 'Cuenta Registrada · Requiere Plan B2B Pagado'}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              Valida usuarios al instante o conecta tu sistema clínico sin configurar integraciones.
            </h1>
            <p className="text-xs sm:text-sm text-indigo-100/85 leading-relaxed">
              TopMedica opera internamente toda la red técnica, conectores y seguridad institucional. Como cliente B2B, solo eliges cómo consumir el motor: <strong>validando pacientes desde esta consola</strong> o <strong>conectando tu propio software / Saludtools vía JSON</strong>.
            </p>
          </div>

          <div className="bg-white/10 border border-white/15 rounded-2xl px-4 py-3 min-w-[230px] space-y-1">
            <span className="text-[10px] uppercase tracking-wider text-indigo-200 font-bold block">
              Bolsa Mensual B2B
            </span>
            <p className="text-2xl font-extrabold tabular-nums text-white">
              {subState.remainingMonthlyQueries.toLocaleString('es-CO')}
              <span className="text-xs font-normal text-indigo-200 ml-1">disponibles</span>
            </p>
            <button
              type="button"
              onClick={() => navigate('/nexus/subscription')}
              className="text-[11px] font-bold text-indigo-300 hover:text-white inline-flex items-center gap-1"
            >
              <CreditCard className="w-3 h-3" /> Ver Plan y Llaves API
            </button>
          </div>
        </div>
      </div>

      {/* LOS DOS SERVICIOS B2B CONCRETOS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* SERVICIO 1 */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-500 rounded-2xl p-6 shadow-sm flex flex-col justify-between gap-5 transition-colors">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-[11px] font-extrabold text-indigo-700 dark:text-indigo-300">
                SERVICIO B2B 01 · CONSULTA DIRECTA
              </span>
              <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <UserCheck className="w-5 h-5" />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                1. Validar Usuarios y Órdenes Médicas
              </h2>
              <InfoTip
                title="Servicio 1: Validar Usuarios"
                description="Ideal cuando tu recepción, call center o equipo de auditoría necesita verificar afiliación, derechos o validar todos los campos de una orden médica sin depender de sistemas externos."
              />
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Consulta directamente en nuestro motor sin instalar nada. Incluye tres modalidades listas para producción:
            </p>

            <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span><strong>Consulta Rápida de Usuario:</strong> estado activo, régimen y cuota moderadora solo con cédula.</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span><strong>Evaluador 1 a 1 de Orden Médica:</strong> valida CIE-10, CUPS, vigencia, autorización y sede.</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span><strong>Validación por Grupo (Misma EPS):</strong> evalúa múltiples pacientes de una aseguradora a la vez.</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => navigate('/nexus/evaluator')}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold shadow-sm active:scale-[0.98] transition-[transform,background-color]"
          >
            Abrir Motor de Validación de Usuarios <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* SERVICIO 2 */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500 rounded-2xl p-6 shadow-sm flex flex-col justify-between gap-5 transition-colors">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300">
                SERVICIO B2B 02 · INTEGRACIÓN DE SISTEMA
              </span>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <ArrowDownUp className="w-5 h-5" />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                2. Conectar Tu Sistema (Saludtools / HIS / API)
              </h2>
              <InfoTip
                title="Servicio 2: Conectar Tu Sistema"
                description="Conecta tu agenda de Saludtools o tu software clínico para enviar los pacientes del día o de días previos, validarlos cómodamente uno a uno y recibir el JSON certificado de respuesta."
              />
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Una sola API Key B2B para acoplar tu plataforma actual con nuestro motor de validación:
            </p>

            <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span><strong>Puerta de Entrada JSON:</strong> recibe agendas del día o días previos desde Saludtools u otro HIS.</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span><strong>Mesa Cómoda Uno a Uno:</strong> audita y completa datos de órdenes antes de la atención.</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span><strong>Puerta de Salida + JSON:</strong> devuelve vista ejecutiva y payload <code className="font-mono">nexus.gateway.out.v1</code>.</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => navigate('/nexus/gateway')}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-sm active:scale-[0.98] transition-[transform,background-color]"
          >
            Abrir Conexión de Sistema y Pasarela JSON <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Consulta Rápida Instantánea B2B desde el Dashboard */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Consulta Exprés de Usuario (Derechos y Afiliación en 1 Clic)
            </h3>
            <InfoTip
              title="Consulta Exprés B2B"
              description="Ingresa el documento del afiliado y su EPS para obtener al instante su estado de derechos, régimen y cuota moderadora estimada. Si tienes orden médica completa, usa Validar Usuarios."
            />
          </div>
          <span className="text-[11px] text-slate-400 font-mono">Consume 1 consulta de tu plan B2B</span>
        </div>

        <form onSubmit={handleQuickConsult} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-2">
            <select
              value={docType}
              onChange={e => setDocType(e.target.value)}
              className="form-input text-xs font-bold"
            >
              <option value="CC">CC</option>
              <option value="TI">TI</option>
              <option value="CE">CE</option>
              <option value="PA">PA</option>
              <option value="RC">RC</option>
            </select>
          </div>
          <div className="sm:col-span-4">
            <input
              value={docNumber}
              onChange={e => setDocNumber(e.target.value)}
              placeholder="Número de documento (ej. 1085312904)"
              className="form-input text-xs font-mono"
              required
            />
          </div>
          <div className="sm:col-span-4">
            <select
              value={payerName}
              onChange={e => setPayerName(e.target.value)}
              className="form-input text-xs"
            >
              {COMMON_PAYERS.map(p => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full h-full py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm active:scale-[0.98] transition-[transform,background-color]"
            >
              Consultar Ahora
            </button>
          </div>
        </form>

        {quickResult && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                  {quickResult.certificateCode}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    quickResult.verdictStatus === 'approved'
                      ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                      : 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {quickResult.affiliationState}
                </span>
              </div>
              <p className="font-extrabold text-sm text-slate-900 dark:text-white">
                {quickResult.resolvedName} · <span className="font-semibold text-slate-500">{quickResult.regimeLabel}</span>
              </p>
              <p className="text-slate-600 dark:text-slate-400">{quickResult.summaryMessage}</p>
            </div>
            <div className="text-right space-y-1">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Cuota Moderadora Est.</span>
              <p className="text-base font-extrabold text-slate-900 dark:text-white tabular-nums">
                ${quickResult.copaymentEstimateCop.toLocaleString('es-CO')} COP
              </p>
              <button
                type="button"
                onClick={() => navigate('/nexus/evaluator')}
                className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Validar con orden médica completa →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Últimos Certificados Emitidos */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-emerald-600" /> Últimas Consultas Verificadas en tu Cuenta
          </h3>
          <button
            type="button"
            onClick={() => navigate('/nexus/history')}
            className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Ver historial completo y JSON
          </button>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {certificates.slice(0, 4).map(c => (
            <div key={c.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-bold text-slate-900 dark:text-white">
                  {c.patientFullName}{' '}
                  <span className="font-mono font-normal text-slate-400">
                    ({c.patientDocumentType} {c.patientDocumentNumber})
                  </span>
                </p>
                <p className="text-[11px] text-slate-500">
                  {c.payerName} · Certificado <span className="font-mono text-indigo-600 dark:text-indigo-400">{c.certificateCode}</span>
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                  c.verdictStatus === 'approved'
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                    : c.verdictStatus === 'observed'
                    ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                    : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                }`}
              >
                <ShieldCheck className="w-3 h-3" />
                {c.verdictStatus === 'approved'
                  ? 'Aprobado'
                  : c.verdictStatus === 'observed'
                  ? 'Con observación'
                  : 'Alerta glosa'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
