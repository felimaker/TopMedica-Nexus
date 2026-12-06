import { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Network,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import {
  executeNexusOrchestratedOperation,
  loadNexusConnections,
} from '../core/nexusStore';
import type { NexusOperationLog } from '../core/types';

interface NexusInlineVerifierProps {
  tenantId: string;
  branchId?: string | null;
  consumerModule: string;
  defaultDocument?: string;
  defaultPatientName?: string;
  defaultAuthNumber?: string;
  defaultCupsCode?: string;
}

/**
 * Widget transversal compacto para que Admisiones, Agendamiento, Pacientes o Facturación
 * consulten derechos/autorizaciones a través de Nexus Core sin salir de su pantalla actual.
 */
export default function NexusInlineVerifier({
  tenantId,
  branchId = null,
  consumerModule,
  defaultDocument = '',
  defaultPatientName = '',
  defaultAuthNumber = '',
  defaultCupsCode = '881202',
}: NexusInlineVerifierProps) {
  const [expanded, setExpanded] = useState(false);
  const [doc, setDoc] = useState(defaultDocument);
  const [authNum, setAuthNum] = useState(defaultAuthNumber);
  const [cups, setCups] = useState(defaultCupsCode);
  const [running, setRunning] = useState(false);
  const [lastOp, setLastOp] = useState<NexusOperationLog | null>(null);

  async function handleQuickVerify(e: React.FormEvent) {
    e.preventDefault();
    if (!tenantId || !doc.trim()) return;
    setRunning(true);
    try {
      const conns = await loadNexusConnections(tenantId);
      const targetConn = conns.find(c => c.status === 'online') ?? conns[0];
      if (!targetConn) return;
      const res = await executeNexusOrchestratedOperation({
        tenantId,
        branchId,
        connection: targetConn,
        capabilityKey: authNum.trim() ? 'authorizations.validate' : 'eligibility.validate',
        consumerModule,
        patientDocument: doc.trim(),
        patientName: defaultPatientName.trim() || 'Paciente en Atención',
        cupsCode: cups.trim() || undefined,
        authorizationNumber: authNum.trim() || undefined,
      });
      setLastOp(res.operation);
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="rounded-2xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/40 dark:bg-indigo-950/20 p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
            <Network className="w-3.5 h-3.5" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              Verificación Institucional · TopMedica Nexus
              <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/70 text-indigo-700 dark:text-indigo-300 text-[10px] font-mono">
                SDK Transversal
              </span>
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Consulta elegibilidad y vigencia de autorización sin abandonar {consumerModule}.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setExpanded(v => !v)}
            className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold active:scale-[0.97] transition-[transform,background-color]"
          >
            {expanded ? 'Ocultar verificador' : 'Consultar en Nexus'}
          </button>
          <a
            href="/nexus"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Nexus <ArrowUpRight className="w-3 h-3" />
          </a>
        </div>
      </div>

      {expanded && (
        <form onSubmit={handleQuickVerify} className="pt-2 border-t border-indigo-200/60 dark:border-indigo-900/60 space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input
              value={doc}
              onChange={e => setDoc(e.target.value)}
              placeholder="Documento (ej. CC 1085294102)"
              required
              className="form-input text-xs"
            />
            <input
              value={authNum}
              onChange={e => setAuthNum(e.target.value)}
              placeholder="N.° Autorización (opcional)"
              className="form-input text-xs font-mono"
            />
            <input
              value={cups}
              onChange={e => setCups(e.target.value)}
              placeholder="CUPS (ej. 881202)"
              className="form-input text-xs font-mono"
            />
            <button
              type="submit"
              disabled={running || !doc.trim()}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold"
            >
              {running ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
              {running ? 'Consultando...' : 'Validar Ahora'}
            </button>
          </div>

          {lastOp && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                lastOp.outcome_category === 'verified_positive'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200'
              }`}
            >
              {lastOp.outcome_category === 'verified_positive' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <div className="space-y-0.5">
                <p className="font-bold">
                  {lastOp.entity_name} · Capacidad `{lastOp.capability_key}` ({lastOp.latency_ms} ms)
                </p>
                <p className="text-[11px] opacity-90">{lastOp.detail_message}</p>
              </div>
            </div>
          )}
        </form>
      )}
    </div>
  );
}
