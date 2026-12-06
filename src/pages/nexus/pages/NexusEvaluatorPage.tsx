import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { useNotify } from '../../../contexts/NotificationContext';
import { InfoTip } from '../../../shared/components/InfoTip';
import NexusB2BPaidGate from '../components/NexusB2BPaidGate';
import {
  loadNexusB2BSubscription,
  recordNexusB2BConsultations,
  runQuickUserLookupB2B,
} from '../../../modules/nexus/services/nexusB2BSubscriptionService';
import {
  buildOutboundGatewayJson,
  evaluateMedicalOrderRecord,
  fullNameOf,
  loadGatewayIntakes,
  saveGatewayIntakes,
  type NexusPatientOrderIntake,
} from '../../../modules/nexus/services/nexusGatewayAndEvaluatorService';

type EvaluatorMode = 'quick_lookup' | 'single' | 'group_eps';

interface GroupDraftRow {
  rowId: string;
  docType: string;
  docNumber: string;
  firstName: string;
  lastName: string;
  orderNumber: string;
  orderIssuedDate: string;
  diagnosisCie10: string;
  cupsCode: string;
  procedureName: string;
  authorizationNumber: string;
  authorizationValidUntil: string;
}

const todayIso = () => new Date().toISOString().slice(0, 10);
const offsetIso = (days: number) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

export default function NexusEvaluatorPage() {
  const { currentTenant, tenants, subscription: platformSub } = useAuth();
  const { notify } = useNotify();
  const activeTenant = currentTenant ?? tenants[0] ?? null;
  const tenantId = activeTenant?.id ?? 'standalone-nexus';

  const [b2bSub, setB2bSub] = useState(() =>
    loadNexusB2BSubscription({ tenantId, tenant: activeTenant, platformSubscription: platformSub }),
  );

  const [mode, setMode] = useState<EvaluatorMode>('single');

  // === MODO 0: CONSULTA RÁPIDA B2B DE USUARIO (AFILIACIÓN Y DERECHOS) ===
  const [quickForm, setQuickForm] = useState({
    documentType: 'CC',
    documentNumber: '1085312904',
    fullName: '',
    payerName: 'EPS Sanitas',
    cupsCode: '881202',
  });
  const [quickOutput, setQuickOutput] = useState<ReturnType<typeof runQuickUserLookupB2B> | null>(null);

  // === MODO 1: EVALUADOR INDIVIDUAL UNO A UNO DETALLADO ===
  const [singleForm, setSingleForm] = useState({
    scheduled_date: todayIso(),
    scheduled_time: '09:00',
    branch_name: 'Sede Principal',
    patient_document_type: 'CC',
    patient_document_number: '',
    patient_first_name: '',
    patient_second_name: '',
    patient_last_name: '',
    patient_second_last_name: '',
    patient_birth_date: '1980-05-15',
    patient_sex: 'F' as 'M' | 'F' | 'O',
    patient_phone: '',
    payer_name: 'EPS Sanitas',
    regime: 'contributivo' as NexusPatientOrderIntake['regime'],
    affiliate_category: 'B',
    agreement_name: 'Convenio Institucional',
    order_number: '',
    order_issued_date: offsetIso(-5),
    order_valid_days: 60,
    prescriber_name: '',
    prescriber_registry: '',
    referring_ips: '',
    diagnosis_cie10: 'I10X',
    diagnosis_description: 'Hipertensión esencial',
    clinical_priority: 'routine' as NexusPatientOrderIntake['clinical_priority'],
    cups_code: '881202',
    procedure_name: 'Ecocardiograma Transtorácico Modo M, 2D y Doppler Color',
    ordered_quantity: 1,
    clinical_indication: '',
    requires_informed_consent: false,
    informed_consent_signed: false,
    authorization_number: '',
    authorization_valid_until: offsetIso(25),
    authorized_branch: 'Sede Principal',
    copayment_amount: 0,
    reviewer_notes: '',
  });

  const [singleEvaluated, setSingleEvaluated] = useState<NexusPatientOrderIntake | null>(null);
  const [showSingleJson, setShowSingleJson] = useState(false);

  // === MODO 2: EVALUADOR GRUPAL (MISMA EPS / ASEGURADORA) ===
  const [groupShared, setGroupShared] = useState({
    payer_name: 'Nueva EPS',
    regime: 'contributivo' as NexusPatientOrderIntake['regime'],
    branch_name: 'Sede Principal',
    scheduled_date: offsetIso(1),
    default_cups: '881202',
    default_procedure: 'Ecocardiograma Transtorácico Doppler',
  });

  const [groupRows, setGroupRows] = useState<GroupDraftRow[]>([
    {
      rowId: 'gr-1',
      docType: 'CC',
      docNumber: '1085221904',
      firstName: 'Marta',
      lastName: 'Zambrano',
      orderNumber: 'ORD-NEPS-901',
      orderIssuedDate: offsetIso(-10),
      diagnosisCie10: 'I10X',
      cupsCode: '881202',
      procedureName: 'Ecocardiograma Transtorácico Doppler',
      authorizationNumber: 'AUT-NEPS-77410',
      authorizationValidUntil: offsetIso(20),
    },
    {
      rowId: 'gr-2',
      docType: 'CC',
      docNumber: '79310482',
      firstName: 'Jorge',
      lastName: 'Enríquez',
      orderNumber: 'ORD-NEPS-902',
      orderIssuedDate: offsetIso(-12),
      diagnosisCie10: 'I489',
      cupsCode: '895001',
      procedureName: 'Holter 24 Horas',
      authorizationNumber: '',
      authorizationValidUntil: '',
    },
  ]);

  const [groupResults, setGroupResults] = useState<NexusPatientOrderIntake[]>([]);
  const [showGroupJson, setShowGroupJson] = useState(false);

  function fillSampleSingle() {
    setSingleForm(prev => ({
      ...prev,
      patient_document_type: 'CC',
      patient_document_number: '1085419203',
      patient_first_name: 'Claudia',
      patient_second_name: 'Patricia',
      patient_last_name: 'Solarte',
      patient_second_last_name: 'Ríos',
      patient_phone: '+573148892011',
      payer_name: 'EPS Sanitas',
      regime: 'contributivo',
      order_number: 'ORD-SAN-44891',
      order_issued_date: offsetIso(-7),
      prescriber_name: 'Dr. Ricardo Paredes',
      prescriber_registry: 'RM-55190',
      referring_ips: 'Centro Médico Keralty',
      diagnosis_cie10: 'I251',
      diagnosis_description: 'Enfermedad aterosclerótica del corazón',
      cups_code: '881202',
      procedure_name: 'Ecocardiograma Transtorácico Modo M, 2D y Doppler Color',
      clinical_indication: 'Control fracción de eyección ventricular izquierda',
      authorization_number: 'AUT-SAN-2026-991042',
      authorization_valid_until: offsetIso(30),
      authorized_branch: 'Sede Principal',
    }));
  }

  function handleQuickLookupSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!quickForm.documentNumber.trim()) return;
    const res = runQuickUserLookupB2B(quickForm);
    setQuickOutput(res);

    const rec = recordNexusB2BConsultations({
      tenantId,
      tenant: activeTenant,
      platformSubscription: platformSub,
      entries: [
        {
          serviceChannel: 'quick_user_lookup',
          sourceSystem: 'nexus_b2b_portal',
          certificateCode: res.certificateCode,
          patientDocumentType: quickForm.documentType,
          patientDocumentNumber: quickForm.documentNumber.trim(),
          patientFullName: res.resolvedName,
          payerName: quickForm.payerName,
          regimeLabel: res.regimeLabel,
          cupsCode: quickForm.cupsCode || undefined,
          verdictStatus: res.verdictStatus,
          scorePct: res.scorePct,
          summaryMessage: res.summaryMessage,
          billableUnits: 1,
          responsePayload: res.jsonPayload,
        },
      ],
    });
    setB2bSub(rec.subscription);
    notify({
      type: res.verdictStatus === 'approved' ? 'success' : 'warning',
      title: `Usuario consultado · ${res.affiliationState}`,
      message: `Certificado ${res.certificateCode} registrado en tu historial B2B.`,
    });
  }

  function handleEvaluateSingle(e: React.FormEvent) {
    e.preventDefault();
    const baseDraft = {
      id: `eval-1-${Date.now()}`,
      tenant_id: tenantId,
      source_platform: 'manual_evaluator' as const,
      external_record_id: `EVAL-${Date.now().toString().slice(-6)}`,
      ...singleForm,
    };
    const ev = evaluateMedicalOrderRecord(baseDraft);
    const result: NexusPatientOrderIntake = {
      ...baseDraft,
      validation_status: ev.suggestedVerdict,
      validation_score: ev.score,
      validation_checks: ev.checks,
      nexus_audit_code: ev.auditCode,
      validated_at: new Date().toISOString(),
    };
    setSingleEvaluated(result);

    // Registrar también en la Puerta de Salida compartida e Historial B2B
    const current = loadGatewayIntakes(tenantId);
    saveGatewayIntakes(tenantId, [result, ...current]);

    const rec = recordNexusB2BConsultations({
      tenantId,
      tenant: activeTenant,
      platformSubscription: platformSub,
      entries: [
        {
          serviceChannel: 'single_order_eval',
          sourceSystem: 'nexus_b2b_portal',
          certificateCode: result.nexus_audit_code,
          patientDocumentType: result.patient_document_type,
          patientDocumentNumber: result.patient_document_number,
          patientFullName: fullNameOf(result),
          payerName: result.payer_name,
          regimeLabel: result.regime,
          cupsCode: result.cups_code,
          procedureName: result.procedure_name,
          verdictStatus:
            result.validation_status === 'approved'
              ? 'approved'
              : result.validation_status === 'observed'
              ? 'observed'
              : 'glosa_risk',
          scorePct: result.validation_score,
          summaryMessage: `Evaluación 1 a 1 de orden ${result.order_number || 'S/N'} (${result.validation_score}% cumplimiento).`,
          billableUnits: 1,
          responsePayload: buildOutboundGatewayJson(tenantId, [result]) as unknown as Record<string, unknown>,
        },
      ],
    });
    setB2bSub(rec.subscription);

    notify({
      type: result.validation_status === 'approved' ? 'success' : 'warning',
      title: `Evaluación completada (${result.validation_score}%)`,
      message: `Dictamen: ${result.validation_status.toUpperCase()} · Sello ${result.nexus_audit_code}`,
    });
  }

  function addGroupRow() {
    setGroupRows(prev => [
      ...prev,
      {
        rowId: `gr-${Date.now()}`,
        docType: 'CC',
        docNumber: '',
        firstName: '',
        lastName: '',
        orderNumber: '',
        orderIssuedDate: offsetIso(-5),
        diagnosisCie10: 'I10X',
        cupsCode: groupShared.default_cups,
        procedureName: groupShared.default_procedure,
        authorizationNumber: '',
        authorizationValidUntil: offsetIso(25),
      },
    ]);
  }

  function updateGroupRow<K extends keyof GroupDraftRow>(
    rowId: string,
    key: K,
    val: GroupDraftRow[K],
  ) {
    setGroupRows(prev => prev.map(r => (r.rowId === rowId ? { ...r, [key]: val } : r)));
  }

  function removeGroupRow(rowId: string) {
    if (groupRows.length <= 1) return;
    setGroupRows(prev => prev.filter(r => r.rowId !== rowId));
  }

  function handleEvaluateGroup() {
    const validRows = groupRows.filter(r => r.docNumber.trim() && r.firstName.trim());
    if (validRows.length === 0) {
      notify({
        type: 'warning',
        title: 'Agrega al menos un paciente válido',
        message: 'Completa documento y nombre en al menos una fila del grupo.',
      });
      return;
    }

    const evaluatedBatch: NexusPatientOrderIntake[] = validRows.map((row, idx) => {
      const draft = {
        id: `eval-grp-${Date.now()}-${idx}`,
        tenant_id: tenantId,
        source_platform: 'manual_evaluator' as const,
        external_record_id: `GRP-${Date.now().toString().slice(-5)}-${idx + 1}`,
        scheduled_date: groupShared.scheduled_date,
        scheduled_time: '08:00',
        branch_name: groupShared.branch_name,
        patient_document_type: row.docType,
        patient_document_number: row.docNumber.trim(),
        patient_first_name: row.firstName.trim(),
        patient_last_name: row.lastName.trim() || 'Paciente',
        payer_name: groupShared.payer_name,
        regime: groupShared.regime,
        order_number: row.orderNumber.trim(),
        order_issued_date: row.orderIssuedDate,
        order_valid_days: 60,
        prescriber_name: 'Médico Remitente EPS',
        diagnosis_cie10: row.diagnosisCie10.trim() || 'I10X',
        clinical_priority: 'routine' as const,
        cups_code: row.cupsCode.trim() || groupShared.default_cups,
        procedure_name: row.procedureName.trim() || groupShared.default_procedure,
        ordered_quantity: 1,
        requires_informed_consent: false,
        informed_consent_signed: true,
        authorization_number: row.authorizationNumber.trim(),
        authorization_valid_until: row.authorizationValidUntil,
        authorized_branch: groupShared.branch_name,
        reviewer_notes: `Evaluación por lote · ${groupShared.payer_name}`,
      };
      const ev = evaluateMedicalOrderRecord(draft);
      return {
        ...draft,
        validation_status: ev.suggestedVerdict,
        validation_score: ev.score,
        validation_checks: ev.checks,
        nexus_audit_code: ev.auditCode,
        validated_at: new Date().toISOString(),
      };
    });

    setGroupResults(evaluatedBatch);
    const current = loadGatewayIntakes(tenantId);
    saveGatewayIntakes(tenantId, [...evaluatedBatch, ...current]);

    const rec = recordNexusB2BConsultations({
      tenantId,
      tenant: activeTenant,
      platformSubscription: platformSub,
      entries: evaluatedBatch.map(item => ({
        serviceChannel: 'eps_group_batch' as const,
        sourceSystem: 'nexus_b2b_portal',
        certificateCode: item.nexus_audit_code,
        patientDocumentType: item.patient_document_type,
        patientDocumentNumber: item.patient_document_number,
        patientFullName: fullNameOf(item),
        payerName: item.payer_name,
        regimeLabel: item.regime,
        cupsCode: item.cups_code,
        procedureName: item.procedure_name,
        verdictStatus:
          item.validation_status === 'approved'
            ? 'approved'
            : item.validation_status === 'observed'
            ? 'observed'
            : 'glosa_risk',
        scorePct: item.validation_score,
        summaryMessage: `Validación en lote EPS ${item.payer_name} (${item.validation_score}%).`,
        billableUnits: 1,
        responsePayload: buildOutboundGatewayJson(tenantId, [item]) as unknown as Record<string, unknown>,
      })),
    });
    setB2bSub(rec.subscription);

    const okCount = evaluatedBatch.filter(i => i.validation_status === 'approved').length;
    notify({
      type: 'success',
      title: `Grupo ${groupShared.payer_name} evaluado (${evaluatedBatch.length} pacientes)`,
      message: `${okCount} aprobado(s) y ${evaluatedBatch.length - okCount} con observaciones o riesgo de glosa.`,
    });
  }

  const singleJsonOut = useMemo(
    () =>
      singleEvaluated
        ? JSON.stringify(buildOutboundGatewayJson(tenantId, [singleEvaluated]), null, 2)
        : '',
    [singleEvaluated, tenantId],
  );

  const groupJsonOut = useMemo(
    () =>
      groupResults.length > 0
        ? JSON.stringify(buildOutboundGatewayJson(tenantId, groupResults), null, 2)
        : '',
    [groupResults, tenantId],
  );

  function copyText(text: string) {
    void navigator.clipboard.writeText(text).then(() => {
      notify({ type: 'success', title: 'JSON copiado', message: 'El resultado JSON está en tu portapapeles.' });
    });
  }

  function downloadText(text: string, filename: string) {
    const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <NexusB2BPaidGate subscription={b2bSub}>
      <div className="space-y-6">
        {/* Cabecera del Servicio B2B 01: Validar Usuarios y Órdenes */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1 max-w-3xl">
              <span className="text-[11px] font-mono font-bold uppercase text-indigo-600 dark:text-indigo-400">
                Servicio B2B 01 · Motor Completo de Consulta y Validación de Usuarios
              </span>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                  Validar Usuarios, Órdenes Médicas y Lotes por EPS
                </h1>
                <InfoTip
                  size="md"
                  title="Servicio 1: Validar Usuarios"
                  description="El motor de consulta directo para empresas suscritas: consulta derechos solo con el documento, valida una orden médica completa uno a uno o procesa varios usuarios agrupados por una misma EPS."
                  tips={[
                    'Consulta Rápida: solo cédula + EPS para conocer estado activo, régimen y copago.',
                    'Orden 1 a 1: validación profunda de 7 criterios clínicos y administrativos.',
                    'Lote por EPS: valida varios pacientes de la misma aseguradora simultáneamente.',
                  ]}
                />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Cada validación emite un certificado auditable en tu historial B2B y un JSON listo para descargar, sin requerir configuraciones técnicas.
              </p>
            </div>

            {/* Selector de las 3 modalidades de consulta B2B */}
            <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setMode('quick_lookup')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg transition-colors ${
                  mode === 'quick_lookup'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Search className="w-3.5 h-3.5" />
                Consulta Rápida
              </button>
              <button
                type="button"
                onClick={() => setMode('single')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg transition-colors ${
                  mode === 'single'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                Orden Médica 1 a 1
              </button>
              <button
                type="button"
                onClick={() => setMode('group_eps')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg transition-colors ${
                  mode === 'group_eps'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Por Grupo (Misma EPS)
              </button>
            </div>
          </div>
        </div>

        {/* MODO 0: CONSULTA RÁPIDA POR DOCUMENTO */}
        {mode === 'quick_lookup' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form
              onSubmit={handleQuickLookupSubmit}
              className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4"
            >
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Consulta Instantánea de Derechos y Afiliación
              </h2>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="form-label text-[11px]">Tipo Doc.</label>
                  <select
                    value={quickForm.documentType}
                    onChange={e => setQuickForm(p => ({ ...p, documentType: e.target.value }))}
                    className="form-input text-xs"
                  >
                    <option value="CC">CC</option>
                    <option value="TI">TI</option>
                    <option value="CE">CE</option>
                    <option value="PA">PA</option>
                    <option value="RC">RC</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="form-label text-[11px]">Número de Documento *</label>
                  <input
                    required
                    value={quickForm.documentNumber}
                    onChange={e => setQuickForm(p => ({ ...p, documentNumber: e.target.value }))}
                    placeholder="Ej. 1085312904"
                    className="form-input text-xs font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="form-label text-[11px]">EPS / Aseguradora *</label>
                <input
                  required
                  value={quickForm.payerName}
                  onChange={e => setQuickForm(p => ({ ...p, payerName: e.target.value }))}
                  placeholder="Ej. EPS Sanitas, Nueva EPS, EPS Sura..."
                  className="form-input text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="form-label text-[11px]">Nombre (Opcional)</label>
                  <input
                    value={quickForm.fullName}
                    onChange={e => setQuickForm(p => ({ ...p, fullName: e.target.value }))}
                    placeholder="Autocompletar si vacío"
                    className="form-input text-xs"
                  />
                </div>
                <div>
                  <label className="form-label text-[11px]">CUPS (Opcional)</label>
                  <input
                    value={quickForm.cupsCode}
                    onChange={e => setQuickForm(p => ({ ...p, cupsCode: e.target.value }))}
                    placeholder="Ej. 881202"
                    className="form-input text-xs font-mono"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold shadow-sm"
              >
                Consultar Usuario en Nexus
              </button>
            </form>

            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
              {!quickOutput ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-2">
                  <Search className="w-8 h-8 text-slate-300 dark:text-slate-700" />
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                    Ingresa documento y aseguradora para validar derechos al instante
                  </p>
                  <p className="text-xs text-slate-400 max-w-sm">
                    Obtendrás estado de afiliación, régimen, categoría salarial, cuota moderadora estimada y certificado JSON.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div>
                      <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                        {quickOutput.certificateCode}
                      </span>
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                        {quickOutput.resolvedName}
                      </h3>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                        quickOutput.verdictStatus === 'approved'
                          ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                          : 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {quickOutput.affiliationState}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Régimen</span>
                      <span className="font-bold text-slate-900 dark:text-white mt-0.5 block">{quickOutput.regimeLabel}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Categoría / Copago</span>
                      <span className="font-bold text-slate-900 dark:text-white mt-0.5 block">{quickOutput.copaymentCategory}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Cuota Moderadora Est.</span>
                      <span className="font-extrabold text-indigo-600 dark:text-indigo-400 tabular-nums mt-0.5 block">
                        ${quickOutput.copaymentEstimateCop.toLocaleString('es-CO')} COP
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-xl p-3">
                    {quickOutput.summaryMessage}
                  </p>

                  <pre className="p-3.5 rounded-xl bg-slate-950 text-emerald-300 text-[11px] font-mono overflow-x-auto max-h-56">
                    {JSON.stringify(quickOutput.jsonPayload, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        )}

      {/* ===================================================================== */}
      {/* MODO 1: EVALUADOR INDIVIDUAL UNO A UNO CON TODOS LOS DATOS DE LA ORDEN */}
      {/* ===================================================================== */}
      {mode === 'single' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handleEvaluateSingle}
            className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-indigo-600" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Captura Completa del Paciente y Orden Médica
                </h2>
              </div>
              <button
                type="button"
                onClick={fillSampleSingle}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-bold"
              >
                <Sparkles className="w-3.5 h-3.5" /> Autocompletar Ejemplo
              </button>
            </div>

            {/* Bloque A: Paciente y EPS */}
            <div className="space-y-3">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  A. Identificación del Paciente y Aseguradora
                </span>
                <InfoTip
                  title="Datos del Paciente y Pagador"
                  description="Ingresa el documento, nombres y la EPS/régimen del paciente para evaluar derechos y exigencia de autorización."
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="form-label">Tipo Doc.</label>
                  <select
                    value={singleForm.patient_document_type}
                    onChange={e => setSingleForm(f => ({ ...f, patient_document_type: e.target.value }))}
                    className="form-select text-xs"
                  >
                    <option value="CC">CC</option>
                    <option value="TI">TI</option>
                    <option value="CE">CE</option>
                    <option value="RC">RC</option>
                    <option value="PA">PA</option>
                    <option value="PT">PT</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="form-label">Número de Documento *</label>
                  <input
                    required
                    value={singleForm.patient_document_number}
                    onChange={e => setSingleForm(f => ({ ...f, patient_document_number: e.target.value }))}
                    placeholder="Ej. 1085419203"
                    className="form-input text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="form-label">Primer Nombre *</label>
                  <input
                    required
                    value={singleForm.patient_first_name}
                    onChange={e => setSingleForm(f => ({ ...f, patient_first_name: e.target.value }))}
                    className="form-input text-xs"
                  />
                </div>
                <div>
                  <label className="form-label">Segundo Nombre</label>
                  <input
                    value={singleForm.patient_second_name}
                    onChange={e => setSingleForm(f => ({ ...f, patient_second_name: e.target.value }))}
                    className="form-input text-xs"
                  />
                </div>
                <div>
                  <label className="form-label">Primer Apellido *</label>
                  <input
                    required
                    value={singleForm.patient_last_name}
                    onChange={e => setSingleForm(f => ({ ...f, patient_last_name: e.target.value }))}
                    className="form-input text-xs"
                  />
                </div>
                <div>
                  <label className="form-label">EPS / Aseguradora *</label>
                  <input
                    required
                    value={singleForm.payer_name}
                    onChange={e => setSingleForm(f => ({ ...f, payer_name: e.target.value }))}
                    placeholder="Ej. EPS Sanitas / Nueva EPS"
                    className="form-input text-xs"
                  />
                </div>
                <div>
                  <label className="form-label">Régimen</label>
                  <select
                    value={singleForm.regime}
                    onChange={e => setSingleForm(f => ({ ...f, regime: e.target.value as NexusPatientOrderIntake['regime'] }))}
                    className="form-select text-xs"
                  >
                    <option value="contributivo">Contributivo</option>
                    <option value="subsidiado">Subsidiado</option>
                    <option value="poliza_prepagada">Póliza / Prepagada</option>
                    <option value="arl">ARL</option>
                    <option value="particular">Particular (Exento EPS)</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Fecha Atención / Cita</label>
                  <input
                    type="date"
                    value={singleForm.scheduled_date}
                    onChange={e => setSingleForm(f => ({ ...f, scheduled_date: e.target.value }))}
                    className="form-input text-xs font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Bloque B: Datos Exhaustivos de la Orden Médica */}
            <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  B. Datos Completos de la Orden Médica
                </span>
                <InfoTip
                  title="Validación Clínica de la Orden Médica"
                  description="Coloca el número de orden, su fecha de expedición, médico remitente, diagnóstico CIE-10 y código CUPS para verificar vigencia y coherencia clínica."
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="form-label">N.° Orden Médica</label>
                  <input
                    value={singleForm.order_number}
                    onChange={e => setSingleForm(f => ({ ...f, order_number: e.target.value }))}
                    placeholder="ORD-44891"
                    className="form-input text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="form-label">Fecha Emisión Orden</label>
                  <input
                    type="date"
                    value={singleForm.order_issued_date}
                    onChange={e => setSingleForm(f => ({ ...f, order_issued_date: e.target.value }))}
                    className="form-input text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="form-label">Vigencia Máx. Orden (días)</label>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={singleForm.order_valid_days}
                    onChange={e => setSingleForm(f => ({ ...f, order_valid_days: Number(e.target.value) || 60 }))}
                    className="form-input text-xs font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="form-label">Médico / Profesional que Ordena</label>
                  <input
                    value={singleForm.prescriber_name}
                    onChange={e => setSingleForm(f => ({ ...f, prescriber_name: e.target.value }))}
                    placeholder="Dr. Ricardo Paredes"
                    className="form-input text-xs"
                  />
                </div>
                <div>
                  <label className="form-label">Diagnóstico CIE-10</label>
                  <input
                    value={singleForm.diagnosis_cie10}
                    onChange={e => setSingleForm(f => ({ ...f, diagnosis_cie10: e.target.value.toUpperCase() }))}
                    placeholder="I10X"
                    className="form-input text-xs font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="form-label">Código CUPS *</label>
                  <input
                    required
                    value={singleForm.cups_code}
                    onChange={e => setSingleForm(f => ({ ...f, cups_code: e.target.value }))}
                    placeholder="881202"
                    className="form-input text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="form-label">Cantidad</label>
                  <input
                    type="number"
                    min={1}
                    value={singleForm.ordered_quantity}
                    onChange={e => setSingleForm(f => ({ ...f, ordered_quantity: Number(e.target.value) || 1 }))}
                    className="form-input text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="form-label">Prioridad Clínica</label>
                  <select
                    value={singleForm.clinical_priority}
                    onChange={e =>
                      setSingleForm(f => ({
                        ...f,
                        clinical_priority: e.target.value as NexusPatientOrderIntake['clinical_priority'],
                      }))
                    }
                    className="form-select text-xs"
                  >
                    <option value="routine">Rutinaria / Electiva</option>
                    <option value="priority">Prioritaria</option>
                    <option value="emergency">Urgencia Vital</option>
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <label className="form-label">Nombre del Procedimiento / Estudio *</label>
                  <input
                    required
                    value={singleForm.procedure_name}
                    onChange={e => setSingleForm(f => ({ ...f, procedure_name: e.target.value }))}
                    className="form-input text-xs"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="form-label">Justificación / Indicación Clínica en la Orden</label>
                  <input
                    value={singleForm.clinical_indication}
                    onChange={e => setSingleForm(f => ({ ...f, clinical_indication: e.target.value }))}
                    placeholder="Resumen clínico o motivo diagnóstico escrito en la orden..."
                    className="form-input text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Bloque C: Autorización y Sede */}
            <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block">
                C. Autorización Institucional y Direccionamiento
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="form-label">Número de Autorización</label>
                  <input
                    value={singleForm.authorization_number}
                    onChange={e => setSingleForm(f => ({ ...f, authorization_number: e.target.value }))}
                    placeholder="AUT-2026-..."
                    className="form-input text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="form-label">Vigente Hasta</label>
                  <input
                    type="date"
                    value={singleForm.authorization_valid_until}
                    onChange={e => setSingleForm(f => ({ ...f, authorization_valid_until: e.target.value }))}
                    className="form-input text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="form-label">Sede Direccionada</label>
                  <input
                    value={singleForm.authorized_branch}
                    onChange={e => setSingleForm(f => ({ ...f, authorized_branch: e.target.value }))}
                    className="form-input text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-1">
                <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={singleForm.requires_informed_consent}
                    onChange={e => setSingleForm(f => ({ ...f, requires_informed_consent: e.target.checked }))}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  Estudio exige consentimiento especial
                </label>
                {singleForm.requires_informed_consent && (
                  <label className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={singleForm.informed_consent_signed}
                      onChange={e => setSingleForm(f => ({ ...f, informed_consent_signed: e.target.checked }))}
                      className="rounded border-slate-300 text-emerald-600"
                    />
                    Consentimiento ya firmado
                  </label>
                )}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold shadow-sm active:scale-[0.97] transition-[transform,background-color]"
              >
                <UserCheck className="w-4 h-4" />
                Evaluar Registro Completo
              </button>
            </div>
          </form>

          {/* Panel Derecho: Resultado del Evaluador Individual */}
          <div className="lg:col-span-5 space-y-4">
            {!singleEvaluated ? (
              <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-800 rounded-2xl p-8 text-center space-y-2">
                <UserCheck className="w-8 h-8 text-indigo-400 mx-auto" />
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  Listo para evaluar
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Diligencia los datos de la orden médica a la izquierda (o usa <strong>Autocompletar Ejemplo</strong>) y presiona <strong>Evaluar Registro Completo</strong> para obtener el dictamen y el JSON de validación.
                </p>
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <span className="font-mono text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                      {singleEvaluated.nexus_audit_code}
                    </span>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                      {fullNameOf(singleEvaluated)}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {singleEvaluated.payer_name} · Puntaje {singleEvaluated.validation_score}%
                    </p>
                  </div>

                  <span
                    className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                      singleEvaluated.validation_status === 'approved'
                        ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                        : singleEvaluated.validation_status === 'observed'
                        ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                        : 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {singleEvaluated.validation_status === 'approved'
                      ? 'APROBADO'
                      : singleEvaluated.validation_status === 'observed'
                      ? 'CON OBSERVACIONES'
                      : 'RIESGO DE GLOSA'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowSingleJson(false)}
                    className={`flex-1 py-1.5 rounded-xl text-xs font-bold ${
                      !showSingleJson ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Vista Cómoda (7 Criterios)
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSingleJson(true)}
                    className={`flex-1 py-1.5 rounded-xl text-xs font-bold ${
                      showSingleJson ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    JSON Validación
                  </button>
                </div>

                {!showSingleJson ? (
                  <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                    {singleEvaluated.validation_checks.map(chk => (
                      <div
                        key={chk.code}
                        className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                          chk.passed
                            ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900'
                            : 'bg-amber-50/60 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900'
                        }`}
                      >
                        {chk.passed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : chk.severity === 'critical' ? (
                          <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white">{chk.label}</p>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">{chk.detail}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => copyText(singleJsonOut)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-bold"
                      >
                        <Copy className="w-3 h-3" /> Copiar
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadText(singleJsonOut, `${singleEvaluated.nexus_audit_code}.json`)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold"
                      >
                        <Download className="w-3 h-3" /> Descargar
                      </button>
                    </div>
                    <pre className="p-3.5 rounded-xl bg-slate-950 text-emerald-300 font-mono text-[11px] overflow-x-auto max-h-96">
                      {singleJsonOut}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODO 2: EVALUADOR POR GRUPO / MISMA EPS                               */}
      {/* ===================================================================== */}
      {mode === 'group_eps' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Contexto Compartido del Grupo (Misma EPS / Aseguradora)
              </h2>
              <InfoTip
                title="Validación por Lote de una misma EPS"
                description="Define una sola vez la EPS, el régimen, la sede y la fecha de atención; luego ingresa en la tabla todos los pacientes de esa EPS para evaluarlos juntos."
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="form-label">EPS / Aseguradora del Grupo</label>
                <input
                  value={groupShared.payer_name}
                  onChange={e => setGroupShared(g => ({ ...g, payer_name: e.target.value }))}
                  placeholder="Ej. Nueva EPS"
                  className="form-input text-xs font-bold"
                />
              </div>
              <div>
                <label className="form-label">Régimen</label>
                <select
                  value={groupShared.regime}
                  onChange={e =>
                    setGroupShared(g => ({ ...g, regime: e.target.value as NexusPatientOrderIntake['regime'] }))
                  }
                  className="form-select text-xs"
                >
                  <option value="contributivo">Contributivo</option>
                  <option value="subsidiado">Subsidiado</option>
                  <option value="poliza_prepagada">Póliza / Prepagada</option>
                  <option value="arl">ARL</option>
                </select>
              </div>
              <div>
                <label className="form-label">Sede de Atención</label>
                <input
                  value={groupShared.branch_name}
                  onChange={e => setGroupShared(g => ({ ...g, branch_name: e.target.value }))}
                  className="form-input text-xs"
                />
              </div>
              <div>
                <label className="form-label">Fecha Programada</label>
                <input
                  type="date"
                  value={groupShared.scheduled_date}
                  onChange={e => setGroupShared(g => ({ ...g, scheduled_date: e.target.value }))}
                  className="form-input text-xs font-mono"
                />
              </div>
            </div>

            {/* Tabla Editable de Pacientes del Grupo */}
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 uppercase text-[10px]">
                  <tr>
                    <th className="px-3 py-2.5">Documento</th>
                    <th className="px-3 py-2.5">Nombre y Apellido</th>
                    <th className="px-3 py-2.5">N.° Orden</th>
                    <th className="px-3 py-2.5">CIE-10 / CUPS</th>
                    <th className="px-3 py-2.5">N.° Autorización</th>
                    <th className="px-3 py-2.5">Vigencia Aut.</th>
                    <th className="px-2 py-2.5"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {groupRows.map(row => (
                    <tr key={row.rowId}>
                      <td className="p-2">
                        <input
                          value={row.docNumber}
                          onChange={e => updateGroupRow(row.rowId, 'docNumber', e.target.value)}
                          placeholder="Cédula..."
                          className="form-input text-xs font-mono py-1.5"
                        />
                      </td>
                      <td className="p-2">
                        <div className="flex gap-1.5">
                          <input
                            value={row.firstName}
                            onChange={e => updateGroupRow(row.rowId, 'firstName', e.target.value)}
                            placeholder="Nombre"
                            className="form-input text-xs py-1.5"
                          />
                          <input
                            value={row.lastName}
                            onChange={e => updateGroupRow(row.rowId, 'lastName', e.target.value)}
                            placeholder="Apellido"
                            className="form-input text-xs py-1.5"
                          />
                        </div>
                      </td>
                      <td className="p-2">
                        <input
                          value={row.orderNumber}
                          onChange={e => updateGroupRow(row.rowId, 'orderNumber', e.target.value)}
                          placeholder="ORD-..."
                          className="form-input text-xs font-mono py-1.5"
                        />
                      </td>
                      <td className="p-2">
                        <div className="flex gap-1.5">
                          <input
                            value={row.diagnosisCie10}
                            onChange={e => updateGroupRow(row.rowId, 'diagnosisCie10', e.target.value.toUpperCase())}
                            placeholder="CIE10"
                            className="form-input text-xs font-mono w-20 py-1.5"
                          />
                          <input
                            value={row.cupsCode}
                            onChange={e => updateGroupRow(row.rowId, 'cupsCode', e.target.value)}
                            placeholder="CUPS"
                            className="form-input text-xs font-mono w-24 py-1.5"
                          />
                        </div>
                      </td>
                      <td className="p-2">
                        <input
                          value={row.authorizationNumber}
                          onChange={e => updateGroupRow(row.rowId, 'authorizationNumber', e.target.value)}
                          placeholder="AUT-..."
                          className="form-input text-xs font-mono py-1.5"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="date"
                          value={row.authorizationValidUntil}
                          onChange={e => updateGroupRow(row.rowId, 'authorizationValidUntil', e.target.value)}
                          className="form-input text-xs font-mono py-1.5"
                        />
                      </td>
                      <td className="p-2 text-center">
                        <button
                          type="button"
                          onClick={() => removeGroupRow(row.rowId)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                          title="Quitar fila"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={addGroupRow}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Plus className="w-3.5 h-3.5" /> Agregar Paciente al Grupo
              </button>

              <button
                type="button"
                onClick={handleEvaluateGroup}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold shadow-sm"
              >
                <Users className="w-4 h-4" />
                Evaluar Grupo Completo ({groupRows.length} fila{groupRows.length > 1 ? 's' : ''})
              </button>
            </div>
          </div>

          {/* Resultados del Grupo */}
          {groupResults.length > 0 && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Dictamen Grupal · {groupShared.payer_name} ({groupResults.length} evaluados)
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowGroupJson(v => !v)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold"
                  >
                    {showGroupJson ? 'Ver Tabla Cómoda' : 'Ver JSON del Grupo'}
                  </button>
                  <button
                    type="button"
                    onClick={() => copyText(groupJsonOut)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copiar JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadText(groupJsonOut, `evaluador-grupo-${todayIso()}.json`)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                  >
                    <Download className="w-3.5 h-3.5" /> Descargar JSON
                  </button>
                </div>
              </div>

              {showGroupJson ? (
                <pre className="p-4 rounded-xl bg-slate-950 text-emerald-300 font-mono text-[11px] overflow-x-auto max-h-96">
                  {groupJsonOut}
                </pre>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {groupResults.map(item => (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                          {fullNameOf(item)} ({item.patient_document_number})
                        </p>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            item.validation_status === 'approved'
                              ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                              : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                          }`}
                        >
                          {item.validation_status.toUpperCase()} · {item.validation_score}%
                        </span>
                      </div>
                      <p className="text-[11px] font-mono text-slate-500">
                        Orden: {item.order_number || 'Falta'} · CUPS: {item.cups_code} · Aut: {item.authorization_number || 'Falta'}
                      </p>
                      <ul className="space-y-1 text-[11px]">
                        {item.validation_checks
                          .filter(c => !c.passed)
                          .map(c => (
                            <li key={c.code} className="text-rose-600 dark:text-rose-400 flex items-start gap-1">
                              <span>•</span>
                              <span>{c.detail}</span>
                            </li>
                          ))}
                        {item.validation_checks.every(c => c.passed) && (
                          <li className="text-emerald-600 dark:text-emerald-400 font-semibold">
                            ✓ Los 7 puntos de la orden médica y autorización están completos.
                          </li>
                        )}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
      </div>
    </NexusB2BPaidGate>
  );
}
