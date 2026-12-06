import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  ArrowUpFromLine,
  CalendarClock,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Copy,
  Download,
  FileJson,
  KeyRound,
  Search,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { useNotify } from '../../../contexts/NotificationContext';
import { InfoTip } from '../../../shared/components/InfoTip';
import NexusB2BPaidGate from '../components/NexusB2BPaidGate';
import {
  loadNexusB2BSubscription,
  recordNexusB2BConsultations,
  saveNexusB2BSubscription,
} from '../../../modules/nexus/services/nexusB2BSubscriptionService';
import {
  buildOutboundGatewayJson,
  buildSampleInboundJson,
  evaluateMedicalOrderRecord,
  fullNameOf,
  ingestInboundGatewayJson,
  loadGatewayIntakes,
  PLATFORM_LABELS,
  saveGatewayIntakes,
  type ExternalPlatformKey,
  type NexusPatientOrderIntake,
  type ValidationVerdict,
} from '../../../modules/nexus/services/nexusGatewayAndEvaluatorService';

type GatewayStageTab = 'workbench' | 'inbound' | 'outbound';
type DateWindowFilter = 'all' | 'today' | 'upcoming';

export default function NexusExternalGatewayPage() {
  const { currentTenant, tenants, subscription: platformSub } = useAuth();
  const { notify } = useNotify();
  const activeTenant = currentTenant ?? tenants[0] ?? null;
  const tenantId = activeTenant?.id ?? 'standalone-nexus';

  const [b2bSub, setB2bSub] = useState(() =>
    loadNexusB2BSubscription({ tenantId, tenant: activeTenant, platformSubscription: platformSub }),
  );
  const [webhookUrlDraft, setWebhookUrlDraft] = useState(() => b2bSub.outboundWebhookUrl);

  const [stageTab, setStageTab] = useState<GatewayStageTab>('workbench');
  const [records, setRecords] = useState<NexusPatientOrderIntake[]>(() =>
    loadGatewayIntakes(tenantId),
  );
  const [selectedId, setSelectedId] = useState<string>(() => records[0]?.id ?? '');
  const [windowFilter, setWindowFilter] = useState<DateWindowFilter>('all');
  const [search, setSearch] = useState('');
  const [showSingleJson, setShowSingleJson] = useState(false);

  // Puerta de entrada JSON
  const [inboundPlatform, setInboundPlatform] = useState<ExternalPlatformKey>('saludtools');
  const [inboundJsonText, setInboundJsonText] = useState<string>(() => buildSampleInboundJson());

  // Puerta de salida JSON
  const [outboundFilterOnlyValidated, setOutboundFilterOnlyValidated] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);

  const todayIso = new Date().toISOString().slice(0, 10);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter(r => {
      if (windowFilter === 'today' && r.scheduled_date !== todayIso) return false;
      if (windowFilter === 'upcoming' && r.scheduled_date <= todayIso) return false;
      if (!q) return true;
      return (
        fullNameOf(r).toLowerCase().includes(q) ||
        r.patient_document_number.toLowerCase().includes(q) ||
        r.payer_name.toLowerCase().includes(q) ||
        r.order_number.toLowerCase().includes(q) ||
        r.cups_code.toLowerCase().includes(q)
      );
    });
  }, [records, windowFilter, search, todayIso]);

  const currentIdx = filteredRecords.findIndex(r => r.id === selectedId);
  const selectedRecord =
    (currentIdx >= 0 ? filteredRecords[currentIdx] : filteredRecords[0]) ?? null;

  function persistList(next: NexusPatientOrderIntake[]) {
    setRecords(next);
    saveGatewayIntakes(tenantId, next);
  }

  function handleUpdateSelectedField<K extends keyof NexusPatientOrderIntake>(
    field: K,
    val: NexusPatientOrderIntake[K],
  ) {
    if (!selectedRecord) return;
    const updatedDraft = { ...selectedRecord, [field]: val };
    const reEval = evaluateMedicalOrderRecord(updatedDraft);
    const nextItem: NexusPatientOrderIntake = {
      ...updatedDraft,
      validation_score: reEval.score,
      validation_checks: reEval.checks,
    };
    persistList(records.map(r => (r.id === nextItem.id ? nextItem : r)));
  }

  function handleApplyVerdict(verdict: Exclude<ValidationVerdict, 'pending'>) {
    if (!selectedRecord) return;
    const reEval = evaluateMedicalOrderRecord(selectedRecord);
    const finalized: NexusPatientOrderIntake = {
      ...selectedRecord,
      validation_status: verdict,
      validation_score: reEval.score,
      validation_checks: reEval.checks,
      nexus_audit_code: reEval.auditCode,
      validated_at: new Date().toISOString(),
    };
    const nextList = records.map(r => (r.id === finalized.id ? finalized : r));
    persistList(nextList);

    const rec = recordNexusB2BConsultations({
      tenantId,
      tenant: activeTenant,
      platformSubscription: platformSub,
      entries: [
        {
          serviceChannel: 'system_api_gateway',
          sourceSystem: finalized.source_platform,
          certificateCode: finalized.nexus_audit_code,
          patientDocumentType: finalized.patient_document_type,
          patientDocumentNumber: finalized.patient_document_number,
          patientFullName: fullNameOf(finalized),
          payerName: finalized.payer_name,
          regimeLabel: finalized.regime,
          cupsCode: finalized.cups_code,
          procedureName: finalized.procedure_name,
          verdictStatus: verdict === 'rejected_glosa_risk' ? 'glosa_risk' : verdict,
          scorePct: finalized.validation_score,
          summaryMessage: `Validación desde pasarela (${finalized.source_platform}) · Orden ${finalized.order_number || 'S/N'}.`,
          billableUnits: 1,
          responsePayload: buildOutboundGatewayJson(tenantId, [finalized]) as unknown as Record<string, unknown>,
        },
      ],
    });
    setB2bSub(rec.subscription);

    notify({
      type: verdict === 'approved' ? 'success' : 'info',
      title:
        verdict === 'approved'
          ? 'Paciente validado y listo en Puerta de Salida'
          : verdict === 'observed'
          ? 'Paciente marcado con observación'
          : 'Retenido por riesgo de glosa',
      message: `${fullNameOf(finalized)} · Sello ${finalized.nexus_audit_code}`,
    });

    // Avanzar cómodamente al siguiente pendiente si existe
    const nextPending = filteredRecords.find(
      (r, idx) => idx > currentIdx && r.validation_status === 'pending',
    );
    if (nextPending) {
      setSelectedId(nextPending.id);
    }
  }

  function handleIngestJson() {
    const res = ingestInboundGatewayJson(tenantId, inboundJsonText, inboundPlatform);
    if (res.error) {
      notify({ type: 'error', title: 'Error en JSON de Entrada', message: res.error });
      return;
    }
    const fresh = loadGatewayIntakes(tenantId);
    setRecords(fresh);
    if (res.imported[0]) {
      setSelectedId(res.imported[0].id);
    }
    setStageTab('workbench');
    notify({
      type: 'success',
      title: `${res.imported.length} paciente(s) recibidos en Puerta de Entrada`,
      message: 'Ya puedes validarlos cómodamente uno a uno en la bandeja.',
    });
  }

  const outboundCandidates = useMemo(
    () =>
      outboundFilterOnlyValidated
        ? records.filter(r => r.validation_status !== 'pending')
        : records,
    [records, outboundFilterOnlyValidated],
  );

  const outboundEnvelope = useMemo(
    () => buildOutboundGatewayJson(tenantId, outboundCandidates),
    [tenantId, outboundCandidates],
  );

  const outboundJsonString = useMemo(
    () => JSON.stringify(outboundEnvelope, null, 2),
    [outboundEnvelope],
  );

  function handleCopyJson(text: string) {
    void navigator.clipboard.writeText(text).then(() => {
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 2000);
      notify({ type: 'success', title: 'JSON copiado al portapapeles', message: 'Listo para entregar o consumir vía API.' });
    });
  }

  function handleDownloadJson(text: string, filename: string) {
    const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  const counts = useMemo(() => {
    return {
      today: records.filter(r => r.scheduled_date === todayIso).length,
      upcoming: records.filter(r => r.scheduled_date > todayIso).length,
      pending: records.filter(r => r.validation_status === 'pending').length,
      validated: records.filter(r => r.validation_status !== 'pending').length,
    };
  }, [records, todayIso]);

  return (
    <NexusB2BPaidGate subscription={b2bSub} requireSystemApi>
      <div className="space-y-6">
        {/* Cabecera del Servicio B2B 02: Conexión del Sistema del Cliente */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1 max-w-3xl">
              <span className="text-[11px] font-mono font-bold uppercase text-emerald-600 dark:text-emerald-400">
                Servicio B2B 02 · Conectar Tu Sistema (Saludtools, HIS, ERP o Agenda Externa)
              </span>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                  Conexión de Sistema: Puerta de Entrada, Validación Uno a Uno y Salida JSON
                </h1>
                <InfoTip
                  size="md"
                  title="Servicio 2: Conectar Tu Sistema"
                  description="Permite que tu empresa conecte Saludtools o su propio software clínico sin tener que desarrollar integraciones con EPS. Envías los pacientes del día o días previos en JSON y recibes los resultados certificados."
                  tips={[
                    'Usa tu API Key corporativa de abajo en el header Authorization Bearer.',
                    '1. Puerta de Entrada: recibe el JSON desde tu sistema.',
                    '2. Revisión Uno a Uno: valida cómodamente órdenes médicas cuando requieras auditoría humana.',
                    '3. Puerta de Salida: consume el JSON estructurado nexus.gateway.out.v1 en tu software.',
                  ]}
                />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Conecta tu plataforma mediante tu llave B2B dedicada. TopMedica resuelve internamente las integraciones institucionales y te entrega una vista cómoda y respuesta JSON (<code className="font-mono">nexus.gateway.out.v1</code>).
              </p>
            </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            <div className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] text-slate-400 block">Citas Hoy</span>
              <span className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">{counts.today}</span>
            </div>
            <div className="px-3 py-2 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900">
              <span className="text-[10px] text-indigo-600 dark:text-indigo-300 block">Días Previos</span>
              <span className="text-sm font-extrabold text-indigo-700 dark:text-indigo-300 tabular-nums">{counts.upcoming}</span>
            </div>
            <div className="px-3 py-2 rounded-xl bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900">
              <span className="text-[10px] text-amber-700 dark:text-amber-300 block">Por Validar</span>
              <span className="text-sm font-extrabold text-amber-700 dark:text-amber-300 tabular-nums">{counts.pending}</span>
            </div>
            <div className="px-3 py-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900">
              <span className="text-[10px] text-emerald-700 dark:text-emerald-300 block">En Salida</span>
              <span className="text-sm font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums">{counts.validated}</span>
            </div>
          </div>
        </div>

        {/* Credenciales rápidas de conexión del sistema del cliente */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center text-xs">
          <div className="lg:col-span-4 flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                <KeyRound className="w-3 h-3 text-indigo-500" /> Tu API Key B2B
              </span>
              <code className="font-mono font-bold text-slate-800 dark:text-slate-200 truncate block">
                {b2bSub.apiKeyFullPreview || b2bSub.apiKeyMasked}
              </code>
            </div>
            <button
              type="button"
              onClick={() => handleCopyJson(b2bSub.apiKeyFullPreview || b2bSub.apiKeyMasked)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 shrink-0"
              title="Copiar API Key"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="lg:col-span-8 flex flex-wrap sm:flex-nowrap items-center gap-2">
            <input
              value={webhookUrlDraft}
              onChange={e => setWebhookUrlDraft(e.target.value)}
              placeholder="URL Webhook de tu sistema para recibir el JSON de salida (https://...)"
              className="form-input text-xs font-mono flex-1"
            />
            <button
              type="button"
              onClick={() => {
                const saved = saveNexusB2BSubscription({
                  ...b2bSub,
                  outboundWebhookUrl: webhookUrlDraft.trim(),
                });
                setB2bSub(saved);
                notify({
                  type: 'success',
                  title: 'Webhook de salida guardado',
                  message: 'Tu sistema recibirá automáticamente el contrato nexus.gateway.out.v1.',
                });
              }}
              className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-bold shrink-0 hover:bg-slate-800"
            >
              Guardar Webhook
            </button>
          </div>
        </div>

        {/* Selector de las 3 Etapas del Flujo */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
          {[
            {
              key: 'inbound' as const,
              label: '1. Puerta de Entrada (Recibir JSON / Saludtools)',
              icon: ArrowDownToLine,
            },
            {
              key: 'workbench' as const,
              label: `2. Validar Uno a Uno (${records.length} pacientes)`,
              icon: ClipboardCheck,
            },
            {
              key: 'outbound' as const,
              label: `3. Puerta de Salida (Vista Cómoda + JSON)`,
              icon: ArrowUpFromLine,
            },
          ].map(t => {
            const Icon = t.icon;
            const active = stageTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setStageTab(t.key)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold active:scale-[0.97] transition-[transform,background-color,color] ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ETAPA 1: PUERTA DE ENTRADA JSON */}
      {stageTab === 'inbound' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Puerta de Entrada · Recepción de Pacientes y Órdenes Médicas (`nexus.gateway.in.v1`)
              </h2>
              <InfoTip
                title="¿Cómo funciona la Puerta de Entrada?"
                description="Aquí llegan los pacientes programados para hoy o para los próximos días desde Saludtools u otro software externo mediante JSON."
                tips={[
                  'Puedes pegar un JSON exportado o recibirlo automáticamente por API POST.',
                  'Al procesarlo, Nexus pre-evalúa cada orden médica y los deja listos en la pestaña "2. Validar Uno a Uno".',
                ]}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={inboundPlatform}
                onChange={e => setInboundPlatform(e.target.value as ExternalPlatformKey)}
                className="form-select text-xs"
              >
                <option value="saludtools">Plataforma: Saludtools</option>
                <option value="sio_salud">Plataforma: SIO Salud</option>
                <option value="servinte">Plataforma: Servinte</option>
                <option value="his_external">Otra Plataforma Externa</option>
              </select>
              <button
                type="button"
                onClick={() => setInboundJsonText(buildSampleInboundJson())}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Generar Ejemplo Saludtools
              </button>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs flex flex-wrap items-center justify-between gap-2">
            <span className="text-slate-600 dark:text-slate-300">
              Endpoint Webhook de Entrada: <code className="font-mono font-bold text-indigo-600 dark:text-indigo-400">POST /api/v1/nexus/gateway/intake</code>
            </span>
            <span className="font-mono text-[11px] text-slate-400">Soporta 1 paciente o arreglo `patients: [...]`</span>
          </div>

          <div>
            <label className="form-label">Payload JSON Entrante (Editable para pruebas o carga directa)</label>
            <textarea
              rows={14}
              value={inboundJsonText}
              onChange={e => setInboundJsonText(e.target.value)}
              className="form-textarea font-mono text-xs leading-relaxed"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={handleIngestJson}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold shadow-sm active:scale-[0.97] transition-[transform,background-color]"
            >
              <ArrowDownToLine className="w-4 h-4" />
              Recibir Pacientes y Pasar a Validación Uno a Uno
            </button>
          </div>
        </div>
      )}

      {/* ETAPA 2: MESA CÓMODA DE VALIDACIÓN UNO A UNO (DÍA ACTUAL Y DÍAS PREVIOS) */}
      {stageTab === 'workbench' && (
        <div className="space-y-4">
          {/* Barra de filtro por horizonte de días */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: 'all' as const, label: `Todos (${records.length})` },
                { key: 'today' as const, label: `Para Hoy (${counts.today})` },
                { key: 'upcoming' as const, label: `Días Previos / Próximos (${counts.upcoming})` },
              ].map(f => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setWindowFilter(f.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    windowFilter === f.key
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Buscar paciente, cédula, EPS, orden o CUPS..."
                className="form-input pl-9 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Lista Izquierda de Pacientes */}
            <div className="lg:col-span-4 space-y-2.5 max-h-[680px] overflow-y-auto pr-1">
              {filteredRecords.map(item => {
                const active = selectedRecord?.id === item.id;
                const isToday = item.scheduled_date === todayIso;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`w-full text-left p-4 rounded-2xl border space-y-2 transition ${
                      active
                        ? 'bg-white dark:bg-slate-900 border-indigo-500 ring-2 ring-indigo-500/20 shadow-sm'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-indigo-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold ${
                          isToday
                            ? 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300'
                            : 'bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300'
                        }`}
                      >
                        <CalendarClock className="w-3 h-3" />
                        {isToday ? `HOY · ${item.scheduled_time}` : `${item.scheduled_date} · ${item.scheduled_time}`}
                      </span>

                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          item.validation_status === 'approved'
                            ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                            : item.validation_status === 'observed'
                            ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                            : item.validation_status === 'rejected_glosa_risk'
                            ? 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {item.validation_status === 'approved'
                          ? 'Validado'
                          : item.validation_status === 'observed'
                          ? 'Observado'
                          : item.validation_status === 'rejected_glosa_risk'
                          ? 'Riesgo Glosa'
                          : 'Pendiente'}
                      </span>
                    </div>

                    <div>
                      <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                        {fullNameOf(item)}
                      </p>
                      <p className="text-[11px] font-mono text-slate-400">
                        {item.patient_document_type} {item.patient_document_number} · {item.payer_name}
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-100 dark:border-slate-800">
                      <span className="text-slate-600 dark:text-slate-300 truncate">
                        [{item.cups_code}] {item.procedure_name}
                      </span>
                      <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 shrink-0 ml-2 tabular-nums">
                        {item.validation_score}%
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Inspector Cómodo Derecho: Validación Uno a Uno */}
            <div className="lg:col-span-8">
              {selectedRecord ? (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-5">
                  {/* Navegación Uno a Uno */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-mono font-bold tabular-nums">
                        Paciente {currentIdx + 1} de {filteredRecords.length}
                      </span>
                      <span className="text-xs text-slate-400">
                        Origen: <strong>{PLATFORM_LABELS[selectedRecord.source_platform]}</strong> ({selectedRecord.external_record_id})
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setShowSingleJson(v => !v)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <Code2 className="w-3.5 h-3.5 text-indigo-600" />
                        {showSingleJson ? 'Ver Vista Cómoda' : 'Ver JSON'}
                      </button>
                      <button
                        type="button"
                        disabled={currentIdx <= 0}
                        onClick={() => filteredRecords[currentIdx - 1] && setSelectedId(filteredRecords[currentIdx - 1].id)}
                        className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                        title="Paciente anterior"
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={currentIdx >= filteredRecords.length - 1}
                        onClick={() => filteredRecords[currentIdx + 1] && setSelectedId(filteredRecords[currentIdx + 1].id)}
                        className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                        title="Siguiente paciente"
                      >
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {showSingleJson ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                          JSON de Salida Individual (`nexus.gateway.out.v1`)
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyJson(
                              JSON.stringify(buildOutboundGatewayJson(tenantId, [selectedRecord]), null, 2),
                            )
                          }
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-indigo-600 text-white text-xs font-bold"
                        >
                          <Copy className="w-3 h-3" /> Copiar JSON
                        </button>
                      </div>
                      <pre className="p-4 rounded-xl bg-slate-950 text-emerald-300 font-mono text-[11px] overflow-x-auto max-h-96">
                        {JSON.stringify(buildOutboundGatewayJson(tenantId, [selectedRecord]), null, 2)}
                      </pre>
                    </div>
                  ) : (
                    <>
                      {/* Vista Cómoda de Datos del Paciente + Orden Médica + Autorización */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Paciente y Aseguramiento
                          </p>
                          <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                            {fullNameOf(selectedRecord)}
                          </p>
                          <p className="text-xs font-mono text-slate-600 dark:text-slate-300">
                            {selectedRecord.patient_document_type} {selectedRecord.patient_document_number}
                            {selectedRecord.patient_birth_date ? ` · Nac: ${selectedRecord.patient_birth_date}` : ''}
                          </p>
                          <p className="text-xs text-slate-600 dark:text-slate-300">
                            <strong>EPS / Pagador:</strong> {selectedRecord.payer_name} ({selectedRecord.regime})
                          </p>
                          <p className="text-xs text-slate-600 dark:text-slate-300">
                            <strong>Cita programada:</strong> {selectedRecord.scheduled_date} a las {selectedRecord.scheduled_time} · {selectedRecord.branch_name}
                          </p>
                        </div>

                        <div className="p-4 rounded-xl bg-indigo-50/40 dark:bg-indigo-950/20 border border-indigo-200/80 dark:border-indigo-900 space-y-2">
                          <div className="flex items-center justify-between">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                              Datos de la Orden Médica
                            </p>
                            <InfoTip
                              title="Revisión de la Orden Médica"
                              description="Verifica que el código CUPS, el diagnóstico CIE-10, la fecha de emisión de la orden y la autorización estén completos antes del día de la cita."
                            />
                          </div>
                          <p className="text-xs font-bold text-slate-900 dark:text-white">
                            [{selectedRecord.cups_code}] {selectedRecord.procedure_name} (Cant: {selectedRecord.ordered_quantity})
                          </p>
                          <p className="text-xs text-slate-600 dark:text-slate-300">
                            <strong>Orden N.°:</strong> <span className="font-mono">{selectedRecord.order_number || 'SIN ORDEN'}</span> · Emitida: {selectedRecord.order_issued_date || 'N/D'}
                          </p>
                          <p className="text-xs text-slate-600 dark:text-slate-300">
                            <strong>CIE-10:</strong> <span className="font-mono">{selectedRecord.diagnosis_cie10}</span> · Médico: {selectedRecord.prescriber_name}
                          </p>
                          {selectedRecord.clinical_indication && (
                            <p className="text-[11px] text-slate-500 italic">
                              “{selectedRecord.clinical_indication}”
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Edición rápida en línea si falta completar Autorización u Orden antes de aprobar */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                        <div>
                          <label className="form-label">N.° Orden Médica</label>
                          <input
                            value={selectedRecord.order_number}
                            onChange={e => handleUpdateSelectedField('order_number', e.target.value)}
                            placeholder="Ingresar N.° orden..."
                            className="form-input text-xs font-mono"
                          />
                        </div>
                        <div>
                          <label className="form-label">N.° Autorización EPS</label>
                          <input
                            value={selectedRecord.authorization_number}
                            onChange={e => handleUpdateSelectedField('authorization_number', e.target.value)}
                            placeholder="Ingresar autorización..."
                            className="form-input text-xs font-mono"
                          />
                        </div>
                        <div>
                          <label className="form-label">Vigencia Autorización</label>
                          <input
                            type="date"
                            value={selectedRecord.authorization_valid_until || ''}
                            onChange={e => handleUpdateSelectedField('authorization_valid_until', e.target.value)}
                            className="form-input text-xs font-mono"
                          />
                        </div>
                      </div>

                      {/* 7 Verificaciones Automáticas de la Orden Médica */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                            Resultado de los 7 Puntos de Validación ({selectedRecord.validation_score}% cumplimiento)
                          </h3>
                          <span className="font-mono text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                            {selectedRecord.nexus_audit_code}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {selectedRecord.validation_checks.map(chk => (
                            <div
                              key={chk.code}
                              className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                                chk.passed
                                  ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900'
                                  : chk.severity === 'critical'
                                  ? 'bg-rose-50/60 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900'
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
                      </div>

                      {/* Nota del validador + Botones de Decisión Uno a Uno */}
                      <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <input
                          value={selectedRecord.reviewer_notes}
                          onChange={e => handleUpdateSelectedField('reviewer_notes', e.target.value)}
                          placeholder="Observación opcional para devolver en el JSON de salida (ej. Solicitar renovación de orden al paciente)..."
                          className="form-input text-xs"
                        />

                        <div className="flex flex-wrap items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleApplyVerdict('rejected_glosa_risk')}
                            className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                          >
                            Retener por Riesgo de Glosa
                          </button>
                          <button
                            type="button"
                            onClick={() => handleApplyVerdict('observed')}
                            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold"
                          >
                            Marcar con Observación
                          </button>
                          <button
                            type="button"
                            onClick={() => handleApplyVerdict('approved')}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm active:scale-[0.97] transition-[transform,background-color]"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            Aprobar Validación y Pasar al Siguiente
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-400">
                  No hay pacientes para el filtro seleccionado.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ETAPA 3: PUERTA DE SALIDA (VISTA CÓMODA + ENTREGA JSON) */}
      {stageTab === 'outbound' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <FileJson className="w-5 h-5 text-emerald-600" />
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Puerta de Salida · Vista Cómoda de Resultados y Contrato JSON (`nexus.gateway.out.v1`)
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Entrega resultados legibles para el equipo operativo y el JSON estructurado para Saludtools u otro sistema integrado.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer mr-2">
                  <input
                    type="checkbox"
                    checked={outboundFilterOnlyValidated}
                    onChange={e => setOutboundFilterOnlyValidated(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  Solo registros ya revisados
                </label>

                <button
                  type="button"
                  onClick={() => handleCopyJson(outboundJsonString)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm"
                >
                  {copiedJson ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedJson ? 'Copiado' : 'Copiar JSON de Salida'}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleDownloadJson(
                      outboundJsonString,
                      `nexus-salida-validacion-${todayIso}.json`,
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm"
                >
                  <Download className="w-3.5 h-3.5" />
                  Descargar `.json`
                </button>
              </div>
            </div>

            {/* Vista Cómoda de Salida */}
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 uppercase text-[10px]">
                  <tr>
                    <th className="px-4 py-3">ID Externo / Fecha</th>
                    <th className="px-4 py-3">Paciente / EPS</th>
                    <th className="px-4 py-3">Orden Médica y CUPS</th>
                    <th className="px-4 py-3">Autorización</th>
                    <th className="px-4 py-3">Dictamen &amp; Sello Nexus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {outboundCandidates.map(r => (
                    <tr key={r.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-mono text-[11px]">
                        <p className="font-bold text-indigo-600 dark:text-indigo-400">{r.external_record_id}</p>
                        <p className="text-slate-400">{r.scheduled_date}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900 dark:text-white">{fullNameOf(r)}</p>
                        <p className="text-[11px] text-slate-500">
                          {r.patient_document_type} {r.patient_document_number} · {r.payer_name}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800 dark:text-slate-200">
                          [{r.cups_code}] {r.procedure_name}
                        </p>
                        <p className="text-[11px] font-mono text-slate-400">
                          Orden: {r.order_number || 'Faltante'} · CIE-10: {r.diagnosis_cie10}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px]">
                        {r.authorization_number || 'Sin autorización'}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            r.validation_status === 'approved'
                              ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                              : r.validation_status === 'observed'
                              ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                              : r.validation_status === 'rejected_glosa_risk'
                              ? 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                          }`}
                        >
                          {r.validation_status.toUpperCase()} ({r.validation_score}%)
                        </span>
                        <p className="text-[10px] font-mono text-slate-400 mt-1">{r.nexus_audit_code}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Bloque JSON Estructurado Listo para Integración */}
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                JSON de Salida Generado (`nexus.gateway.out.v1`)
              </span>
              <pre className="p-4 rounded-2xl bg-slate-950 text-emerald-300 font-mono text-[11px] overflow-x-auto max-h-96">
                {outboundJsonString}
              </pre>
            </div>
          </div>
        </div>
      )}
      </div>
    </NexusB2BPaidGate>
  );
}
