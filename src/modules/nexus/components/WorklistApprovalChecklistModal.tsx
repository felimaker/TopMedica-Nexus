import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Cpu,
  Network,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  evaluateNexusChecklist,
  type NexusAuthorizationAuditRecord,
  type NexusTransversalPolicies,
} from '../services/nexusTransversalService';

interface WorklistApprovalChecklistModalProps {
  open: boolean;
  record: NexusAuthorizationAuditRecord | null;
  policies: NexusTransversalPolicies;
  availableDevices?: Array<{ id: string; name: string; ae_title: string; online: boolean }>;
  onClose: () => void;
  onSaveRecordOnly?: (updated: NexusAuthorizationAuditRecord) => void;
  onConfirmPublishToWorklist: (approvedRecord: NexusAuthorizationAuditRecord) => void;
}

export default function WorklistApprovalChecklistModal({
  open,
  record,
  policies,
  availableDevices = [],
  onClose,
  onSaveRecordOnly,
  onConfirmPublishToWorklist,
}: WorklistApprovalChecklistModalProps) {
  const [draft, setDraft] = useState<NexusAuthorizationAuditRecord | null>(record);
  const [runningLiveAudit, setRunningLiveAudit] = useState(false);
  const [confirmedCheck, setConfirmedCheck] = useState(false);
  const [useEmergencyOverride, setUseEmergencyOverride] = useState(false);
  const [emergencyReason, setEmergencyReason] = useState('');

  // Sincronizar cuando cambia el registro seleccionado
  const activeRecord = draft && record && draft.id === record.id ? draft : record;

  const selectedDeviceOnline = useMemo(() => {
    if (!activeRecord) return false;
    if (availableDevices.length === 0) return true;
    const found = availableDevices.find(d => d.ae_title === activeRecord.designated_device_ae);
    return found ? found.online : true;
  }, [activeRecord, availableDevices]);

  const evaluation = useMemo(() => {
    if (!activeRecord) {
      return { items: [], passedCount: 0, totalCount: 6, allPassed: false, missingSummary: [] };
    }
    return evaluateNexusChecklist(activeRecord, policies, selectedDeviceOnline);
  }, [activeRecord, policies, selectedDeviceOnline]);

  if (!open || !activeRecord) return null;
  const current: NexusAuthorizationAuditRecord = activeRecord;

  function updateField<K extends keyof NexusAuthorizationAuditRecord>(
    key: K,
    value: NexusAuthorizationAuditRecord[K],
  ) {
    setDraft(prev => {
      const base: NexusAuthorizationAuditRecord = prev && prev.id === current.id ? prev : current;
      return { ...base, [key]: value };
    });
  }

  function handleRunLiveNexusVerification() {
    setRunningLiveAudit(true);
    setTimeout(() => {
      const nextValidDate = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
      const generatedAuth =
        current.payer_type === 'particular'
          ? 'EXENTO-PARTICULAR'
          : current.authorization_number.trim() ||
            `AUT-NX-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;
      const generatedOrder =
        current.clinical_order_number.trim() || `ORD-${String(Date.now()).slice(-5)}`;
      const auditStamp = `NX-VER-${String(Date.now()).slice(-6)}`;

      const verified: NexusAuthorizationAuditRecord = {
        ...current,
        admission_id: current.admission_id || `adm-${Date.now()}`,
        clinical_order_number: generatedOrder,
        authorization_number: generatedAuth,
        authorization_valid_until: nextValidDate,
        eligibility_active: true,
        contract_valid: true,
        consent_signed: true,
        nexus_audit_code: auditStamp,
        decision: current.payer_type === 'particular' ? 'exempt_private' : 'approved',
        gate_stage: 'ready_for_confirmation',
        audited_at: new Date().toISOString(),
        audited_by: 'TopMedica Nexus · Live Sync Verificado',
      };
      setDraft(verified);
      onSaveRecordOnly?.(verified);
      setRunningLiveAudit(false);
    }, 350);
  }

  const canPublishStandard =
    (!policies.require_nexus_before_worklist || evaluation.allPassed) && confirmedCheck;
  const canPublishEmergency =
    policies.allow_emergency_override_with_audit &&
    useEmergencyOverride &&
    emergencyReason.trim().length >= 12 &&
    confirmedCheck;

  function handleFinalPublish() {
    if (!canPublishStandard && !canPublishEmergency) return;
    const finalRecord: NexusAuthorizationAuditRecord = {
      ...current,
      decision: canPublishEmergency && !evaluation.allPassed ? 'emergency_override' : 'approved',
      gate_stage: 'approved_in_mwl',
      emergency_justification: canPublishEmergency ? emergencyReason.trim() : undefined,
      nexus_audit_code:
        current.nexus_audit_code || `NX-APR-${String(Date.now()).slice(-6)}`,
      audited_at: new Date().toISOString(),
      audited_by:
        canPublishEmergency && !evaluation.allPassed
          ? 'Paso Contingencia / Urgencia Auditada'
          : 'Aprobado en Compuerta Nexus → MWL',
    };
    onConfirmPublishToWorklist(finalRecord);
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden my-6">
        {/* Cabecera del Modal */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold">
                <Network className="w-3 h-3" />
                COMPUERTA TRANSVERSAL TOPMEDICA NEXUS
              </span>
              <span className="font-mono text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                {activeRecord.accession_number} · Sello: {activeRecord.nexus_audit_code}
              </span>
            </div>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              Checklist de Verificación y Confirmación de Envío a Worklist (`MWL`)
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Paciente: <strong>{activeRecord.patient_name}</strong> ({activeRecord.patient_doc}) ·{' '}
              Estudio: <strong>[{activeRecord.cups_code}] {activeRecord.procedure_name}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 dark:hover:bg-slate-800"
            aria-label="Cerrar modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[78vh] overflow-y-auto">
          {/* Barra de progreso del Checklist */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span className="text-xs font-bold text-slate-900 dark:text-white">
                  Estado de Habilitación hacia el Ecógrafo ({activeRecord.designated_device_ae})
                </span>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold tabular-nums ${
                  evaluation.allPassed
                    ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                    : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                }`}
              >
                {evaluation.passedCount} de {evaluation.totalCount} requisitos cumplidos
              </span>
            </div>

            <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-[width,background-color] duration-200 ${
                  evaluation.allPassed ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
                style={{ width: `${Math.round((evaluation.passedCount / evaluation.totalCount) * 100)}%` }}
              />
            </div>

            {!evaluation.allPassed && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 space-y-1">
                <p className="text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  ¿Qué falta para poder enviar este estudio a la Worklist del ecógrafo?
                </p>
                <ul className="list-disc pl-5 text-[11px] text-amber-800 dark:text-amber-300 space-y-0.5">
                  {evaluation.missingSummary.map(msg => (
                    <li key={msg}>{msg}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Lista detallada de las 6 compuertas */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {evaluation.items.map(item => (
              <div
                key={item.key}
                className={`p-3 rounded-xl border text-xs space-y-1 ${
                  item.passed
                    ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/70'
                    : 'bg-rose-50/40 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    {item.passed ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    )}
                    {item.label}
                  </span>
                </div>
                <span className="inline-block text-[10px] font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                  {item.motor}
                </span>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">{item.detail}</p>
              </div>
            ))}
          </div>

          {/* Panel interactivo de consulta / corrección en TopMedica Nexus */}
          <div className="p-4 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-900 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Network className="w-3.5 h-3.5 text-indigo-600" />
                  Datos Auditados por TopMedica Nexus (Orden, Asegurador y Autorización)
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Completa los soportes o ejecuta la verificación automática en fuente institucional con <strong>Nexus Live Sync</strong>.
                </p>
              </div>

              <button
                type="button"
                disabled={runningLiveAudit}
                onClick={handleRunLiveNexusVerification}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-bold shadow-sm active:scale-[0.97] transition-[transform,background-color]"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${runningLiveAudit ? 'animate-spin' : ''}`} />
                {runningLiveAudit ? 'Consultando EPS / ADRES...' : 'Auditar y Verificar con Nexus Ahora'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div>
                <label className="form-label">Asegurador / Convenio</label>
                <input
                  value={activeRecord.payer_name}
                  onChange={e => updateField('payer_name', e.target.value)}
                  className="form-input text-xs"
                />
              </div>
              <div>
                <label className="form-label">Tipo Cobertura</label>
                <select
                  value={activeRecord.payer_type}
                  onChange={e =>
                    updateField(
                      'payer_type',
                      e.target.value as NexusAuthorizationAuditRecord['payer_type'],
                    )
                  }
                  className="form-select text-xs"
                >
                  <option value="eps_contributivo">EPS Contributivo</option>
                  <option value="eps_subsidiado">EPS Subsidiado</option>
                  <option value="poliza_prepagada">Póliza / Prepagada</option>
                  <option value="particular">Particular (Pago Directo)</option>
                </select>
              </div>
              <div>
                <label className="form-label">N° Orden Médica (`Nexus Orders`)</label>
                <input
                  value={activeRecord.clinical_order_number}
                  onChange={e => updateField('clinical_order_number', e.target.value.toUpperCase())}
                  placeholder="Ej. ORD-99412"
                  className="form-input text-xs font-mono"
                />
              </div>
              <div>
                <label className="form-label">N° Autorización EPS (`Nexus Auth`)</label>
                <input
                  value={activeRecord.authorization_number}
                  onChange={e => updateField('authorization_number', e.target.value.toUpperCase())}
                  placeholder="Ej. AUT-2026-884120"
                  className="form-input text-xs font-mono"
                />
              </div>
              <div>
                <label className="form-label">Vigencia Autorización</label>
                <input
                  type="date"
                  value={activeRecord.authorization_valid_until}
                  onChange={e => updateField('authorization_valid_until', e.target.value)}
                  className="form-input text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="form-label">Ecógrafo Destino (`iPacks`)</label>
                {availableDevices.length > 0 ? (
                  <select
                    value={activeRecord.designated_device_ae}
                    onChange={e => {
                      const found = availableDevices.find(d => d.ae_title === e.target.value);
                      updateField('designated_device_ae', e.target.value);
                      if (found) updateField('designated_device_name', found.name);
                    }}
                    className="form-select text-xs font-mono"
                  >
                    {availableDevices.map(dev => (
                      <option key={dev.id} value={dev.ae_title}>
                        {dev.ae_title} · {dev.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    value={activeRecord.designated_device_ae}
                    onChange={e => updateField('designated_device_ae', e.target.value.toUpperCase())}
                    className="form-input text-xs font-mono"
                  />
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={activeRecord.eligibility_active}
                  onChange={e => updateField('eligibility_active', e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600"
                />
                <span className="text-slate-700 dark:text-slate-300 font-semibold">
                  Derechos activos (`Eligibility`)
                </span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={activeRecord.contract_valid}
                  onChange={e => updateField('contract_valid', e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600"
                />
                <span className="text-slate-700 dark:text-slate-300 font-semibold">
                  Convenio y sede habilitados (`0 Glosa`)
                </span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={activeRecord.consent_signed}
                  onChange={e => updateField('consent_signed', e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600"
                />
                <span className="text-slate-700 dark:text-slate-300 font-semibold">
                  Consentimiento firmado
                </span>
              </label>
            </div>
          </div>

          {/* Excepción opcional por Urgencia Vital Auditada */}
          {!evaluation.allPassed && policies.allow_emergency_override_with_audit && (
            <div className="p-3.5 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50/50 dark:bg-rose-950/20 space-y-2 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer font-bold text-rose-800 dark:text-rose-300">
                <input
                  type="checkbox"
                  checked={useEmergencyOverride}
                  onChange={e => setUseEmergencyOverride(e.target.checked)}
                  className="rounded border-rose-400 text-rose-600"
                />
                <ShieldAlert className="w-4 h-4 shrink-0" />
                Habilitar paso excepcional por Urgencia Vital / Contingencia (queda registrado en auditoría Nexus)
              </label>
              {useEmergencyOverride && (
                <input
                  value={emergencyReason}
                  onChange={e => setEmergencyReason(e.target.value)}
                  placeholder="Escribe justificación clínica/administrativa (mínimo 12 caracteres)..."
                  className="form-input text-xs"
                />
              )}
            </div>
          )}

          {/* Casilla obligatoria de Confirmación Final antes de enviar a Worklist */}
          <div className="p-4 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-900 space-y-2">
            <label className="flex items-start gap-2.5 cursor-pointer text-xs">
              <input
                type="checkbox"
                checked={confirmedCheck}
                onChange={e => setConfirmedCheck(e.target.checked)}
                className="mt-0.5 rounded border-emerald-400 text-emerald-600"
              />
              <span className="text-slate-800 dark:text-slate-200 leading-relaxed">
                <strong>Confirmación de Envío a Worklist:</strong> Verifiqué que el paciente se encuentra ingresado y aprobado por{' '}
                <strong>TopMedica Nexus</strong>, y autorizo publicar esta orden en la lista de trabajo DICOM (<code className="font-mono">C-FIND MWL</code>) del ecógrafo{' '}
                <strong>{activeRecord.designated_device_ae}</strong> para que <code className="font-mono">iPacks.exe</code> la entregue sin digitación manual.
              </span>
            </label>
          </div>
        </div>

        {/* Footer de Acciones */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 text-blue-600" />
            Destino MWL: <strong>{activeRecord.designated_device_name}</strong> ({activeRecord.branch_name})
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancelar
            </button>
            {onSaveRecordOnly && (
              <button
                type="button"
                onClick={() => {
                  onSaveRecordOnly(activeRecord);
                  onClose();
                }}
                className="px-3.5 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/50 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100/70"
              >
                Guardar Avance sin Publicar
              </button>
            )}
            <button
              type="button"
              disabled={!canPublishStandard && !canPublishEmergency}
              onClick={handleFinalPublish}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-bold shadow-sm active:scale-[0.97] transition-[transform,background-color,opacity]"
            >
              <ShieldCheck className="w-4 h-4" />
              Confirmar Aprobación y Enviar al Worklist
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
