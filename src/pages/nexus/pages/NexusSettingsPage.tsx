import { useState } from 'react';
import { ArrowUpRight, Code2, Lock, Scale, Settings2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { useNotify } from '../../../contexts/NotificationContext';
import { InfoTip } from '../../../shared/components/InfoTip';
import { NEXUS_COMPLIANCE_FRAMEWORKS } from '../../../modules/nexus/compliance';
import { NEXUS_INTERNAL_API_CONTRACT } from '../../../modules/nexus/developers';
import { NEXUS_SECURITY_GUARDRAILS } from '../../../modules/nexus/security';
import {
  loadNexusPolicies,
  saveNexusPolicies,
  type NexusTransversalPolicies,
} from '../../../modules/nexus/services/nexusTransversalService';

export default function NexusSettingsPage() {
  const { currentTenant, tenants } = useAuth();
  const { notify } = useNotify();
  const tenantId = currentTenant?.id ?? tenants[0]?.id ?? 'standalone-nexus';

  const [policies, setPolicies] = useState<NexusTransversalPolicies>(() => loadNexusPolicies(tenantId));

  function handleToggle<K extends keyof NexusTransversalPolicies>(key: K, val: NexusTransversalPolicies[K]) {
    const next = { ...policies, [key]: val };
    setPolicies(next);
    saveNexusPolicies(tenantId, next);
    notify({
      type: 'info',
      title: 'Política de Nexus actualizada',
      message: 'Regla aplicada transversalmente para las operaciones del tenant.',
    });
  }

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-1">
        <span className="text-[11px] font-mono font-bold uppercase text-indigo-600 dark:text-indigo-400">
          Motores 15, 17 y 18 · Compliance · Security · Developers
        </span>
        <div className="flex items-center gap-2">
          <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
            Seguridad Zero-Trust, Cumplimiento Normativo y Plataforma Developers
          </h1>
          <InfoTip
            size="md"
            title="¿Para qué sirve Configuración?"
            description="Define las reglas obligatorias de validación para tu institución (ej. paso por urgencia vital, exención particular, compuerta antes de ecógrafo) y consulta los scopes de la API externa."
          />
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Configuración de gobierno transversal, políticas de protección clínica y contratos versionados de API.
        </p>
      </div>

      {/* Políticas Transversales */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-3">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
          <Settings2 className="w-4 h-4 text-indigo-600" />
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Políticas Operativas Transversales del Tenant
          </h2>
        </div>

        {[
          {
            key: 'require_nexus_before_worklist' as const,
            title: 'Compuerta Pre-Worklist activa hacia equipos diagnósticos (iPacks)',
            desc: 'Exige verificación de admisión, orden y autorización antes de publicar en la lista DICOM.',
          },
          {
            key: 'require_signed_consent_for_invasive_echo' as const,
            title: 'Validar consentimiento informado en procedimientos especiales (Eco TE / Estrés)',
            desc: 'Impide cierre de checklist sin soporte de consentimiento firmado.',
          },
          {
            key: 'auto_exempt_private_paid' as const,
            title: 'Exención automática de autorización EPS en atención Particular',
            desc: 'Marca elegibilidad y autorización como exentas cuando el ingreso es particular verificado.',
          },
          {
            key: 'allow_emergency_override_with_audit' as const,
            title: 'Habilitar paso inmediato por Urgencia Vital con auditoría obligatoria',
            desc: 'Garantiza que ninguna validación administrativa retrase atención clínica urgente.',
          },
          {
            key: 'predictive_sync_agenda_enabled' as const,
            title: 'Activar Sincronización Anticipada de Agenda (Predictive Sync)',
            desc: 'Pre-consulta derechos y órdenes antes de la fecha de atención programada.',
          },
        ].map(item => (
          <label
            key={item.key}
            className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4 cursor-pointer"
          >
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">{item.title}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{item.desc}</p>
            </div>
            <input
              type="checkbox"
              checked={policies[item.key]}
              onChange={e => handleToggle(item.key, e.target.checked)}
              className="mt-1 w-4 h-4 rounded border-slate-300 text-indigo-600"
            />
          </label>
        ))}
      </section>

      {/* Seguridad y Cumplimiento */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Motor 17 · Nexus Security</h3>
          </div>
          <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
            {NEXUS_SECURITY_GUARDRAILS.map(g => (
              <li key={g} className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{g}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <Scale className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Motor 15 · Nexus Compliance</h3>
          </div>
          <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
            {NEXUS_COMPLIANCE_FRAMEWORKS.map(f => (
              <li key={f} className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Developer Platform */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Code2 className="w-4 h-4 text-indigo-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Motor 18 · Nexus Developers ({NEXUS_INTERNAL_API_CONTRACT.version})
              </h3>
              <p className="text-[11px] text-slate-500">
                Contratos internos activos desde P0 · Exposición comercial externa sujeta a habilitación y auditoría.
              </p>
            </div>
          </div>
          <a
            href="/api-docs"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-indigo-600 dark:text-indigo-400"
          >
            Documentación API <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {NEXUS_INTERNAL_API_CONTRACT.scopes.map(sc => (
            <span
              key={sc}
              className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-300"
            >
              {sc}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
