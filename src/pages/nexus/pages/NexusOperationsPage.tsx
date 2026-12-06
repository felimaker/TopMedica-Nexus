import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Play,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { InfoTip } from '../../../shared/components/InfoTip';
import NexusAdminWorkspace from '../../../modules/nexus/components/NexusAdminWorkspace';
import { loadNexusConnections } from '../../../modules/nexus/connections';
import { executeNexusOrchestratedOperation } from '../../../modules/nexus/orchestrator';
import type {
  NexusCapabilityKey,
  NexusOperationLog,
  NexusTenantConnection,
} from '../../../modules/nexus/core/types';

export default function NexusOperationsPage() {
  const { currentTenant, tenants } = useAuth();
  const tenantId = currentTenant?.id ?? tenants[0]?.id ?? 'standalone-nexus';

  const [connections, setConnections] = useState<NexusTenantConnection[]>([]);
  const [selectedConnId, setSelectedConnId] = useState('');
  const [capability, setCapability] = useState<NexusCapabilityKey>('authorizations.validate');
  const [patientDoc, setPatientDoc] = useState('CC 1085294102');
  const [patientName, setPatientName] = useState('DELGADO MARIA FERNANDA');
  const [orderNumber, setOrderNumber] = useState('ORD-SAN-99412');
  const [authNumber, setAuthNumber] = useState('AUT-SAN-2026-884120');
  const [cupsCode, setCupsCode] = useState('881202');
  const [scenario, setScenario] = useState<'verified_positive' | 'institutional_negative' | 'technical_failure'>('verified_positive');
  const [running, setRunning] = useState(false);
  const [lastResult, setLastResult] = useState<NexusOperationLog | null>(null);

  useEffect(() => {
    loadNexusConnections(tenantId).then(list => {
      setConnections(list);
      if (list.length > 0) setSelectedConnId(list[0].id);
    });
  }, [tenantId]);

  async function handleRunPilot(e: React.FormEvent) {
    e.preventDefault();
    const conn = connections.find(c => c.id === selectedConnId) ?? connections[0];
    if (!conn) return;
    setRunning(true);
    try {
      const res = await executeNexusOrchestratedOperation({
        tenantId,
        branchId: null,
        connection: conn,
        capabilityKey: capability,
        consumerModule: 'nexus_operations_pilot',
        patientDocument: patientDoc,
        patientName,
        cupsCode,
        orderNumber,
        authorizationNumber: authNumber,
        simulateScenario: scenario,
      });
      setLastResult(res.operation);
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-1">
        <span className="text-[11px] font-mono font-bold uppercase text-indigo-600 dark:text-indigo-400">
          Motores 09, 10, 11 y 12 · Orders · Authorizations · Eligibility · Contracts
        </span>
        <div className="flex items-center gap-2">
          <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
            Operaciones Asistenciales y Flujo Piloto E2E Verificable
          </h1>
          <InfoTip
            size="md"
            title="¿Para qué sirve Operaciones?"
            description="Ejecuta consultas directas al Orquestador de Nexus (afiliación, orden médica, autorización y prestador) y administra la compuerta que autoriza el paso de pacientes hacia la lista de trabajo del ecógrafo."
            tips={[
              'Si deseas validar agendas traídas desde Saludtools usa "Pasarela Saludtools".',
              'Si deseas evaluar manualmente una orden médica completa o un grupo de la misma EPS usa "Evaluador".',
            ]}
          />
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Valida órdenes médicas, autorizaciones, afiliación y convenios. Incluye banco de prueba de la regla crítica: <strong>una falla técnica jamás equivale a negación de derechos</strong>.
        </p>
      </div>

      {/* Ejecutor de Flujo Piloto E2E */}
      <form
        onSubmit={handleRunPilot}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-indigo-600" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Ejecutor E2E del Orquestador (Sandbox Piloto Auditable)
            </h2>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Entidad → Conexión → Capacidad → Data Hub → Evidencia SHA-256
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="form-label">Conexión institucional</label>
            <select
              value={selectedConnId}
              onChange={e => setSelectedConnId(e.target.value)}
              className="form-select text-xs"
            >
              {connections.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="form-label">Capacidad a ejecutar</label>
            <select
              value={capability}
              onChange={e => setCapability(e.target.value as NexusCapabilityKey)}
              className="form-select text-xs font-mono"
            >
              <option value="eligibility.validate">eligibility.validate</option>
              <option value="orders.authenticate">orders.authenticate</option>
              <option value="authorizations.validate">authorizations.validate</option>
              <option value="providers.validate">providers.validate</option>
            </select>
          </div>

          <div>
            <label className="form-label">Documento del afiliado</label>
            <input
              value={patientDoc}
              onChange={e => setPatientDoc(e.target.value)}
              className="form-input text-xs font-mono"
              required
            />
          </div>

          <div>
            <label className="form-label">Nombre del paciente</label>
            <input
              value={patientName}
              onChange={e => setPatientName(e.target.value)}
              className="form-input text-xs"
              required
            />
          </div>

          <div>
            <label className="form-label">N.° Orden Médica</label>
            <input
              value={orderNumber}
              onChange={e => setOrderNumber(e.target.value)}
              className="form-input text-xs font-mono"
            />
          </div>

          <div>
            <label className="form-label">N.° Autorización</label>
            <input
              value={authNumber}
              onChange={e => setAuthNumber(e.target.value)}
              className="form-input text-xs font-mono"
            />
          </div>

          <div>
            <label className="form-label">Código CUPS</label>
            <input
              value={cupsCode}
              onChange={e => setCupsCode(e.target.value)}
              className="form-input text-xs font-mono"
            />
          </div>

          <div>
            <label className="form-label">Escenario de prueba piloto</label>
            <select
              value={scenario}
              onChange={e =>
                setScenario(
                  e.target.value as 'verified_positive' | 'institutional_negative' | 'technical_failure',
                )
              }
              className="form-select text-xs"
            >
              <option value="verified_positive">1. Validación Institucional Exitosa</option>
              <option value="institutional_negative">2. Respuesta Institucional Observada</option>
              <option value="technical_failure">3. Caída / Timeout de Portal Externo</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={running}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold shadow-sm"
          >
            <Play className="w-3.5 h-3.5" />
            {running ? 'Orquestando operación...' : 'Ejecutar Operación y Registrar Evidencia'}
          </button>
        </div>

        {lastResult && (
          <div
            className={`p-4 rounded-xl border text-xs space-y-1.5 ${
              lastResult.outcome_category === 'verified_positive'
                ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                : lastResult.outcome_category === 'technical_failure'
                ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
              <span className="flex items-center gap-1.5">
                {lastResult.outcome_category === 'verified_positive' ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : lastResult.outcome_category === 'technical_failure' ? (
                  <AlertTriangle className="w-4 h-4" />
                ) : (
                  <ShieldCheck className="w-4 h-4" />
                )}
                Resultado Orquestador: {lastResult.outcome_category.toUpperCase()}
              </span>
              <span className="font-mono text-[11px]">
                Idempotencia: {lastResult.idempotency_key} · Sello: {lastResult.evidence_code}
              </span>
            </div>
            <p>{lastResult.detail_message}</p>
          </div>
        )}
      </form>

      {/* Bandeja Operativa de Auditoría y Compuerta Pre-Worklist */}
      <NexusAdminWorkspace tenantId={tenantId} />
    </div>
  );
}
