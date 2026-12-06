import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowLeftRight, CheckCircle2, Clock } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { InfoTip } from '../../../shared/components/InfoTip';
import { loadNexusRevenueFindings } from '../../../modules/nexus/revenue-assurance';
import type { NexusRevenueFindingItem } from '../../../modules/nexus/core/types';

export default function NexusTransactionsPage() {
  const { currentTenant, tenants } = useAuth();
  const tenantId = currentTenant?.id ?? tenants[0]?.id ?? 'standalone-nexus';
  const [findings, setFindings] = useState<NexusRevenueFindingItem[]>([]);

  useEffect(() => {
    loadNexusRevenueFindings(tenantId).then(setFindings);
  }, [tenantId]);

  const totalAtRisk = findings
    .filter(f => f.status === 'open')
    .reduce((acc, f) => acc + f.estimated_at_risk_amount, 0);

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-1">
        <span className="text-[11px] font-mono font-bold uppercase text-indigo-600 dark:text-indigo-400">
          Motores 13 y 14 · Nexus Transactions &amp; Revenue Assurance
        </span>
        <div className="flex items-center gap-2">
          <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
            Operaciones Financieras, Seguimiento Transaccional y Prevención de Glosas
          </h1>
          <InfoTip
            size="md"
            title="¿Para qué sirve Transacciones y Revenue Assurance?"
            description="Cruza las admisiones de la clínica contra los soportes requeridos por cada convenio para alertar autorizaciones faltantes o vencidas antes de facturar."
            tips={[
              'Revisa esta bandeja antes del cierre de facturación para reducir glosas administrativas.',
            ]}
          />
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Cruza ingresos reales contra soportes exigidos para evitar pérdidas financieras antes de emitir factura o radicar RIPS.
        </p>
      </div>

      {/* Revenue Assurance Activo */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Nexus Revenue Assurance · Hallazgos Preventivos Anti-Glosas
            </h2>
            <p className="text-[11px] text-slate-500">
              Detectados automáticamente al cruzar admisiones del tenant frente a autorizaciones y convenios.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-xs font-extrabold tabular-nums">
            Monto protegido / en revisión: ${totalAtRisk.toLocaleString('es-CO')} COP
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 uppercase text-[10px] tracking-wider">
              <tr>
                <th className="px-4 py-3">Admisión / Paciente</th>
                <th className="px-4 py-3">Pagador / CUPS</th>
                <th className="px-4 py-3">Inconsistencia Detectada</th>
                <th className="px-4 py-3">Monto Estimado</th>
                <th className="px-4 py-3">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {findings.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 mx-auto mb-1.5" />
                    Cero inconsistencias administrativas detectadas en las admisiones recientes del tenant.
                  </td>
                </tr>
              ) : (
                findings.map(item => (
                  <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <p className="font-mono font-bold text-indigo-600 dark:text-indigo-400">#{item.admission_number}</p>
                      <p className="font-bold text-slate-900 dark:text-white">{item.patient_name}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800 dark:text-slate-200">{item.payer_name}</p>
                      <p className="font-mono text-[11px] text-slate-400">CUPS {item.cups_code}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300 max-w-sm">
                      <span className="inline-flex items-center gap-1 font-bold text-rose-600 dark:text-rose-400">
                        <AlertTriangle className="w-3.5 h-3.5" /> {item.finding_type}
                      </span>
                      <p className="text-[11px] mt-0.5">{item.description}</p>
                    </td>
                    <td className="px-4 py-3 font-mono font-bold tabular-nums">
                      ${item.estimated_at_risk_amount.toLocaleString('es-CO')}
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
                        {item.status === 'open' ? 'Abierto' : 'Resuelto'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Nexus Transactions (Estado transparente P2) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-4 h-4 text-slate-500" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Motor 13 · Nexus Transactions (Radicación Electrónica Directa)
            </h3>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-bold">
            <Clock className="w-3 h-3" /> En habilitación progresiva (Fase 06 · P2)
          </span>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          Las tablas <code className="font-mono">public.nexus_transactions</code> y <code className="font-mono">public.nexus_transaction_events</code> (enlazadas a <code className="font-mono">billing_filings</code>) ya están definidas estructuralmente. El envío transaccional externo permanece deshabilitado hasta activar los conectores autorizados de radicación por cada pagador.
        </p>
      </div>
    </div>
  );
}
