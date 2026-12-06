import { useState } from 'react';
import { AlertTriangle, CheckCircle2, PhoneCall, ShieldAlert, X } from 'lucide-react';

export interface NexusManualChecklistStep {
  id: string;
  label: string;
  kbHint: string;
  checked: boolean;
}

export interface NexusManualDecisionResult {
  decision: 'attend_flagged' | 'hold_pending';
  checklist: NexusManualChecklistStep[];
  notes: string;
}

const DEFAULT_KB_STEPS = (epsLabel: string, authNumber: string): NexusManualChecklistStep[] => [
  {
    id: 'kb_portal',
    label: `Consultar portal web o línea de autorizaciones de ${epsLabel || 'la EPS'}`,
    kbHint: authNumber
      ? `Verifica vigencia y código CUPS de la autorización ${authNumber}.`
      : 'Ingresa con documento del paciente para confirmar si existe autorización vigente.',
    checked: false,
  },
  {
    id: 'kb_rights',
    label: 'Confirmar derechos activos del afiliado (ADRES / BDUA)',
    kbHint: 'Asegura que el régimen y estado de afiliación correspondan al convenio de la sede.',
    checked: false,
  },
  {
    id: 'kb_order_cups',
    label: 'Validar coincidencia entre orden médica y procedimiento seleccionado',
    kbHint: 'Evita glosa por discrepancia de lateralidad, contraste o tipo de ecocardiograma.',
    checked: false,
  },
  {
    id: 'kb_support_call',
    label: 'Registrar intento de llamada o soporte adjunto antes de decidir',
    kbHint: 'Si la EPS no responde en línea, deja evidencia del radicado o llamada.',
    checked: false,
  },
];

export default function NexusManualValidationModal({
  open,
  patientName,
  epsLabel,
  authNumber,
  procedureName,
  onClose,
  onConfirmDecision,
}: {
  open: boolean;
  patientName: string;
  epsLabel: string;
  authNumber: string;
  procedureName: string;
  onClose: () => void;
  onConfirmDecision: (result: NexusManualDecisionResult) => void;
}) {
  const [steps, setSteps] = useState<NexusManualChecklistStep[]>(() =>
    DEFAULT_KB_STEPS(epsLabel, authNumber),
  );
  const [notes, setNotes] = useState('');

  if (!open) return null;

  const completedCount = steps.filter(s => s.checked).length;

  function toggleStep(id: string) {
    setSteps(prev => prev.map(s => (s.id === id ? { ...s, checked: !s.checked } : s)));
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full sm:max-w-xl rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90dvh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                Nexus · Validación Manual de Autorización
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                {patientName || 'Paciente'} · {epsLabel || 'EPS'} · {procedureName || 'Procedimiento'}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Cerrar modal"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          <div className="p-3.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              No fue posible validar automáticamente la autorización en línea. Completa este checklist de la base de
              conocimiento de <strong>TopMedica Nexus</strong> antes de decidir si se atiende al paciente.
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <PhoneCall className="w-3.5 h-3.5 text-blue-600" />
                Checklist de verificación manual ({completedCount}/{steps.length})
              </span>
            </div>

            {steps.map(step => (
              <label
                key={step.id}
                className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                  step.checked
                    ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800'
                    : 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
                }`}
              >
                <input
                  type="checkbox"
                  checked={step.checked}
                  onChange={() => toggleStep(step.id)}
                  className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block">{step.label}</span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block">{step.kbHint}</span>
                </div>
              </label>
            ))}
          </div>

          <div>
            <label className="form-label">Observación / Código de llamada manual</label>
            <textarea
              rows={2}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Ej: Confirmado telefónicamente con asesor de EPS; radicado #12345..."
              className="form-textarea text-xs"
            />
          </div>
        </div>

        {/* Footer Decision */}
        <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => onConfirmDecision({ decision: 'hold_pending', checklist: steps, notes })}
            className="btn-secondary text-xs"
          >
            No atender · Dejar en espera
          </button>

          <button
            type="button"
            onClick={() => onConfirmDecision({ decision: 'attend_flagged', checklist: steps, notes })}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-sm active:scale-[0.97] transition-[transform,background-color]"
          >
            <CheckCircle2 className="w-4 h-4" />
            Atender y marcar para Facturación
          </button>
        </div>
      </div>
    </div>
  );
}
