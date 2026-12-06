import { useEffect, useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { InfoTip } from '../../../shared/components/InfoTip';
import { loadNexusConnections } from '../../../modules/nexus/connections';
import { loadNexusOperations } from '../../../modules/nexus/orchestrator';
import type { NexusOperationLog, NexusTenantConnection } from '../../../modules/nexus/core/types';

export default function NexusMonitoringPage() {
  const { currentTenant, tenants } = useAuth();
  const tenantId = currentTenant?.id ?? tenants[0]?.id ?? 'standalone-nexus';

  const [connections, setConnections] = useState<NexusTenantConnection[]>([]);
  const [operations] = useState<NexusOperationLog[]>(() => loadNexusOperations(tenantId));

  useEffect(() => {
    loadNexusConnections(tenantId).then(setConnections);
  }, [tenantId]);

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-1">
        <span className="text-[11px] font-mono font-bold uppercase text-indigo-600 dark:text-indigo-400">
          Motores 05 y 16 · Nexus Orchestrator &amp; Nexus Monitor
        </span>
        <div className="flex items-center gap-2">
          <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
            Monitoreo de Ejecuciones, Circuit Breakers, Colas y Trazabilidad
          </h1>
          <InfoTip
            size="md"
            title="¿Para qué sirve Monitoreo?"
            description="Muestra el historial auditable de cada consulta hecha por Nexus, su llave de idempotencia, sello de evidencia SHA-256, latencia en milisegundos y estado de los Circuit Breakers."
            tips={[
              'Aquí confirmas si una demora se debe a falla técnica del portal externo (technical_failure) o a respuesta de negocio.',
            ]}
          />
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Supervisa disponibilidad, latencia, llaves de idempotencia y evidencias SHA-256 sin exponer datos clínicos sensibles en trazas técnicas.
        </p>
      </div>

      {/* Estado de Circuit Breakers */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {connections.map(c => (
          <div
            key={c.id}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex items-center justify-between gap-3"
          >
            <div>
              <p className="text-xs font-extrabold text-slate-900 dark:text-white">{c.name}</p>
              <p className="text-[11px] font-mono text-slate-400">
                {c.connection_code} · Protocolo {c.protocol.toUpperCase()}
              </p>
            </div>
            <div className="text-right">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                <Activity className="w-3 h-3" /> Circuit: {c.circuit_breaker_state.toUpperCase()}
              </span>
              <p className="text-[11px] font-mono text-slate-500 mt-1 tabular-nums">
                {c.last_health_latency_ms ?? '—'} ms
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Bitácora del Orquestador */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Bitácora de Ejecuciones del Orquestador ({operations.length})
          </h2>
          <span className="text-[11px] text-slate-400">Idempotencia activa</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 uppercase text-[10px] tracking-wider">
              <tr>
                <th className="px-4 py-3">Fecha / Consumidor</th>
                <th className="px-4 py-3">Entidad / Capacidad</th>
                <th className="px-4 py-3">Evidencia / Idempotencia</th>
                <th className="px-4 py-3">Latencia / Intentos</th>
                <th className="px-4 py-3">Categoría Resultado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {operations.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                    Sin operaciones registradas aún en esta bandeja de monitoreo.
                  </td>
                </tr>
              ) : (
                operations.map(op => (
                  <tr key={op.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <p className="font-mono text-[11px] text-slate-700 dark:text-slate-200 tabular-nums">
                        {new Date(op.created_at).toLocaleString('es-CO')}
                      </p>
                      <span className="text-[10px] text-slate-400">{op.consumer_module}</span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900 dark:text-white">{op.entity_name}</p>
                      <p className="font-mono text-[11px] text-indigo-600 dark:text-indigo-400">{op.capability_key}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px]">
                      <p className="font-bold text-slate-800 dark:text-slate-200">{op.evidence_code}</p>
                      <p className="text-slate-400 truncate max-w-[200px]">{op.idempotency_key}</p>
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums">
                      {op.latency_ms} ms · {op.attempts_count} int.
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          op.outcome_category === 'verified_positive'
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                            : op.outcome_category === 'technical_failure'
                            ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                            : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {op.outcome_category === 'verified_positive' ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : op.outcome_category === 'technical_failure' ? (
                          <AlertTriangle className="w-3 h-3" />
                        ) : (
                          <ShieldAlert className="w-3 h-3" />
                        )}
                        {op.outcome_category}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
