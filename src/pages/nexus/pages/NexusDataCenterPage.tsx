import { useState } from 'react';
import { Database, FileCheck2, Play, RefreshCw } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { useNotify } from '../../../contexts/NotificationContext';
import { InfoTip } from '../../../shared/components/InfoTip';
import { loadNexusDataHubRecords } from '../../../modules/nexus/data-hub';
import {
  loadNexusSyncConfigs,
  saveNexusSyncConfigs,
  triggerManualSyncRun,
} from '../../../modules/nexus/sync';
import type { NexusSyncMode, NexusSyncPolicyConfig } from '../../../modules/nexus/core/types';

export default function NexusDataCenterPage() {
  const { currentTenant, tenants } = useAuth();
  const { notify } = useNotify();
  const tenantId = currentTenant?.id ?? tenants[0]?.id ?? 'standalone-nexus';

  const [syncConfigs, setSyncConfigs] = useState<NexusSyncPolicyConfig[]>(() =>
    loadNexusSyncConfigs(tenantId),
  );
  const [records, setRecords] = useState(() => loadNexusDataHubRecords(tenantId));

  function handleToggleSync(mode: NexusSyncMode) {
    const next = syncConfigs.map(s => (s.mode === mode ? { ...s, enabled: !s.enabled } : s));
    setSyncConfigs(next);
    saveNexusSyncConfigs(tenantId, next);
  }

  function handleRunSyncNow(mode: NexusSyncMode, label: string) {
    const next = triggerManualSyncRun(tenantId, mode);
    setSyncConfigs(next);
    setRecords(loadNexusDataHubRecords(tenantId));
    notify({
      type: 'success',
      title: `${label} ejecutado`,
      message: 'Checkpoint actualizado en Nexus Sync respetando límites y vigencia institucional.',
    });
  }

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-1">
        <span className="text-[11px] font-mono font-bold uppercase text-indigo-600 dark:text-indigo-400">
          Motores 06, 07 y 08 · Nexus Sync · Data Hub · Documents
        </span>
        <div className="flex items-center gap-2">
          <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
            Centro de Datos Normalizados y Sincronización Anticipada (6 Modos)
          </h1>
          <InfoTip
            size="md"
            title="¿Para qué sirve el Centro de Datos?"
            description="Controla los 6 modos automáticos de sincronización (Histórica, Incremental, Predictiva de Agenda, Nocturna, En Vivo y por Eventos) y almacena respuestas normalizadas con fecha de vigencia."
            tips={[
              'Activa o pausa cada modo con el interruptor de su tarjeta.',
              'Usa "Disparar ciclo" para ejecutar una sincronización manual inmediata.',
            ]}
          />
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Anticípate a la llegada del paciente: ventana histórica de 10 días, agenda anticipada +10 días, incremental cada 15–30 min y validación 1 hora antes.
        </p>
      </div>

      {/* 6 Modos de Sincronización */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {syncConfigs.map(cfg => (
          <div
            key={cfg.mode}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white">
                  <RefreshCw className="w-3.5 h-3.5 text-indigo-600" />
                  {cfg.label}
                </span>
                <input
                  type="checkbox"
                  checked={cfg.enabled}
                  onChange={() => handleToggleSync(cfg.mode)}
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{cfg.description}</p>
              <p className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400">{cfg.scheduleHint}</p>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
              <span className="text-slate-500 tabular-nums">
                Hoy: <strong>{cfg.recordsProcessedToday}</strong> reg.
              </span>
              <button
                type="button"
                disabled={!cfg.enabled}
                onClick={() => handleRunSyncNow(cfg.mode, cfg.label)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 font-bold disabled:opacity-40"
              >
                <Play className="w-3 h-3" /> Disparar ciclo
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Tabla Nexus Data Hub */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-blue-600" />
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Repositorio Normalizado (Nexus Data Hub)
              </h2>
              <p className="text-[11px] text-slate-500">
                Cada registro conserva fuente institucional, fecha de consulta, vigencia y versión sin duplicar pacientes canónicos.
              </p>
            </div>
          </div>
          <span className="text-xs font-mono font-bold text-slate-500 tabular-nums">
            {records.length} registro(s) normalizado(s)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 uppercase text-[10px] tracking-wider">
              <tr>
                <th className="px-4 py-3">Dominio / ID Externo</th>
                <th className="px-4 py-3">Paciente</th>
                <th className="px-4 py-3">Fuente Institucional</th>
                <th className="px-4 py-3">Vigencia / Versión</th>
                <th className="px-4 py-3">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {records.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                    Sin registros sincronizados aún. Ejecuta una consulta en <strong>Operaciones</strong> para poblar el Data Hub con trazabilidad completa.
                  </td>
                </tr>
              ) : (
                records.map(r => (
                  <tr key={r.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono">
                      <span className="uppercase text-[10px] font-bold text-indigo-600 dark:text-indigo-400 block">
                        {r.record_domain}
                      </span>
                      {r.external_record_id}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900 dark:text-white">{r.patient_name}</p>
                      <p className="text-[11px] font-mono text-slate-400">{r.patient_document}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{r.entity_name}</td>
                    <td className="px-4 py-3 font-mono tabular-nums text-[11px]">
                      Vigente hasta: {r.valid_until} · v{r.current_version}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          r.verification_state === 'verified'
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                            : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {r.verification_state}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Custodia Documental */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3 max-w-2xl">
          <FileCheck2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Nexus Documents · Bóveda Privada Compatible con S3
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Estructura lista en <code className="font-mono">public.nexus_documents</code> para almacenar anexos PDF de órdenes, autorizaciones y acuses de radicación con suma de verificación SHA-256 aislada por tenant.
            </p>
          </div>
        </div>
        <span className="px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-xs font-bold">
          Bucket Privado: nexus-private-documents
        </span>
      </div>
    </div>
  );
}
