import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowDownUp,
  ArrowUpRight,
  CheckCircle2,
  ClipboardCheck,
  FileImage,
  HelpCircle,
  Network,
  RefreshCw,
  Search,
  Settings2,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useBranch } from '../../../contexts/BranchContext';
import { useNotify } from '../../../contexts/NotificationContext';
import { InfoTip } from '../../../shared/components/InfoTip';
import {
  loadIPacksTopologySnapshot,
  saveIPacksWorklist,
  type IPacksWorklistOrderItem,
} from '../../connect/services/ipacksGatewayService';
import {
  evaluateNexusChecklist,
  loadNexusAuditRecords,
  loadNexusConnectors,
  loadNexusPolicies,
  saveNexusAuditRecords,
  saveNexusPolicies,
  type NexusAuthorizationAuditRecord,
  type NexusEntityConnector,
  type NexusTransversalPolicies,
} from '../services/nexusTransversalService';
import WorklistApprovalChecklistModal from './WorklistApprovalChecklistModal';

type NexusTabKey = 'auditor' | 'connections' | 'policies';

export default function NexusAdminWorkspace({ tenantId }: { tenantId: string }) {
  const navigate = useNavigate();
  const { branches, selectedBranchId } = useBranch();
  const { notify } = useNotify();

  const currentBranchName = useMemo(() => {
    const found = branches.find(b => b.id === selectedBranchId) || branches[0];
    return found?.name || 'Sede Principal';
  }, [branches, selectedBranchId]);

  const [tab, setTab] = useState<NexusTabKey>('auditor');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [records, setRecords] = useState<NexusAuthorizationAuditRecord[]>([]);
  const [connectors, setConnectors] = useState<NexusEntityConnector[]>([]);
  const [policies, setPolicies] = useState<NexusTransversalPolicies>(() => loadNexusPolicies(tenantId));
  const [selectedForModal, setSelectedForModal] = useState<NexusAuthorizationAuditRecord | null>(null);

  const loadAll = useCallback(async () => {
    if (!tenantId) return;
    setLoading(true);
    try {
      const [audits, conns] = await Promise.all([
        loadNexusAuditRecords({
          tenantId,
          branchId: selectedBranchId || branches[0]?.id || null,
          branchName: currentBranchName,
        }),
        Promise.resolve(loadNexusConnectors(tenantId)),
      ]);
      setRecords(audits);
      setConnectors(conns);
      setPolicies(loadNexusPolicies(tenantId));
    } finally {
      setLoading(false);
    }
  }, [tenantId, selectedBranchId, branches, currentBranchName]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      r =>
        r.patient_name.toLowerCase().includes(q) ||
        r.patient_doc.toLowerCase().includes(q) ||
        r.accession_number.toLowerCase().includes(q) ||
        r.authorization_number.toLowerCase().includes(q) ||
        r.payer_name.toLowerCase().includes(q),
    );
  }, [records, search]);

  const metrics = useMemo(() => {
    const approvedCount = records.filter(r => r.gate_stage === 'approved_in_mwl').length;
    const pendingCount = records.filter(r => r.gate_stage !== 'approved_in_mwl').length;
    const glosasPrevented = connectors.reduce((acc, c) => acc + c.glosas_prevented_today, 0);
    const activeConns = connectors.filter(c => c.status === 'online').length;
    return [
      { label: 'Autorizaciones Aprobadas → MWL', value: approvedCount, tone: 'text-emerald-600 dark:text-emerald-400' },
      { label: 'Retenidas por Checklist / Soportes', value: pendingCount, tone: 'text-amber-600 dark:text-amber-400' },
      { label: 'Glosas Evitadas Hoy (Revenue Assurance)', value: glosasPrevented, tone: 'text-indigo-600 dark:text-indigo-400' },
      { label: 'Entidades EPS / ADRES Online', value: `${activeConns}/${connectors.length}`, tone: 'text-blue-600 dark:text-blue-400' },
    ];
  }, [records, connectors]);

  function handleSaveAuditOnly(updated: NexusAuthorizationAuditRecord) {
    const next = records.map(r => (r.id === updated.id ? updated : r));
    setRecords(next);
    saveNexusAuditRecords(tenantId, next);
  }

  async function handleApproveAndPublishToWorklist(approved: NexusAuthorizationAuditRecord) {
    const next = records.map(r => (r.id === approved.id ? approved : r));
    setRecords(next);
    saveNexusAuditRecords(tenantId, next);

    // Sincronizar también con la Worklist de Cardiología -> Imágenes (iPacks)
    const snap = await loadIPacksTopologySnapshot({
      tenantId,
      branchId: approved.branch_id,
      branchName: approved.branch_name,
    });
    const targetDevice =
      snap.devices.find(d => d.ae_title === approved.designated_device_ae) || snap.devices[0];
    const targetGw = snap.gateways[0];

    if (targetGw && targetDevice) {
      const existingIdx = snap.worklist.findIndex(
        w => w.accession_number === approved.accession_number,
      );
      const mwlEntry: IPacksWorklistOrderItem = {
        id: existingIdx >= 0 ? snap.worklist[existingIdx].id : `mwl-nx-${Date.now()}`,
        gateway_id: targetGw.id,
        assigned_device_id: targetDevice.id,
        assigned_device_ae: targetDevice.ae_title,
        accession_number: approved.accession_number,
        patient_id_doc: approved.patient_doc,
        patient_name: approved.patient_name,
        birth_date: '1970-01-01',
        sex: 'M',
        cups_code: approved.cups_code,
        procedure_name: approved.procedure_name,
        modality: 'US',
        scheduled_at: new Date().toISOString(),
        mwl_status: 'published',
        nexus_audit_code: approved.nexus_audit_code,
        authorization_number: approved.authorization_number,
        gate_stage: 'approved_in_mwl',
      };
      const nextWorklist =
        existingIdx >= 0
          ? snap.worklist.map((w, i) => (i === existingIdx ? mwlEntry : w))
          : [mwlEntry, ...snap.worklist];
      saveIPacksWorklist(tenantId, nextWorklist);
    }

    setSelectedForModal(null);
    notify({
      type: 'success',
      title: 'Autorización auditada en Nexus y publicada en Worklist',
      message: `${approved.patient_name} (${approved.accession_number}) quedó disponible en el ecógrafo ${approved.designated_device_ae}.`,
    });
  }

  function updatePolicy<K extends keyof NexusTransversalPolicies>(
    key: K,
    val: NexusTransversalPolicies[K],
  ) {
    const next = { ...policies, [key]: val };
    setPolicies(next);
    saveNexusPolicies(tenantId, next);
    notify({
      type: 'info',
      title: 'Política transversal de Nexus actualizada',
      message: 'La regla aplica inmediatamente en Admisiones y Cardiología → Imágenes.',
    });
  }

  return (
    <div className="space-y-5">
      {/* Cabecera de la Consola Transversal TopMedica Nexus */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                <Network className="w-3 h-3" />
                TopMedica Nexus · Administración &amp; Auditoría Transversal
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="w-3 h-3" />
                Compuerta Pre-Worklist Activa
              </span>
            </div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Centro de Gobierno Institucional: Autorizaciones, Derechos, Convenios y Paso a Worklist
              </h2>
              <InfoTip
                title="¿Cómo funciona esta consola de Nexus?"
                description="Esta es la estación operativa de Nexus dentro de TopMedica App. Te permite auditar cada paciente antes de enviarlo al ecógrafo (Worklist), revisar conectores activos y abrir en nueva pestaña la Pasarela Saludtools o el Evaluador."
                tips={[
                  'Pestaña 1: Audita autorizaciones y publica estudios en la Worklist del ecógrafo.',
                  'Pestaña 2: Revisa qué EPS / ADRES están en línea y su latencia.',
                  'Pestaña 3: Activa o ajusta las reglas anti-glosas de la institución.',
                ]}
              />
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Desde aquí administras <strong>TopMedica Nexus</strong> de forma transversal: auditas cada autorización antes de que una orden pase a la <strong>Worklist del ecógrafo</strong> en <strong>Cardiología → Imágenes</strong>, gestionas conectores con EPS/ADRES y defines las compuertas anti-glosas.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.open('/nexus/gateway', '_blank', 'noopener,noreferrer')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-xs font-bold transition-colors"
              title="Abrir Servicio 2: Conectar Sistema / Saludtools"
            >
              <ArrowDownUp className="w-3.5 h-3.5" />
              2. Conectar Sistema (API)
              <ArrowUpRight className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => window.open('/nexus/evaluator', '_blank', 'noopener,noreferrer')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm active:scale-[0.97] transition-[transform,background-color]"
              title="Abrir Servicio 1: Validar Usuarios y Órdenes"
            >
              <UserCheck className="w-3.5 h-3.5" />
              1. Validar Usuarios
              <ArrowUpRight className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => window.open('/nexus/support', '_blank', 'noopener,noreferrer')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold transition-colors"
              title="Abrir Soporte y Guías Paso a Paso de Nexus"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              Soporte Paso a Paso
            </button>
            <button
              type="button"
              onClick={() => navigate(`/t/${tenantId}/app/cardiologia/imagenes/ipacks`)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm active:scale-[0.97] transition-[transform,background-color]"
            >
              <FileImage className="w-3.5 h-3.5" />
              Ir a Packs &amp; Worklist
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void loadAll()}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              title="Actualizar bandeja Nexus"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Sub-pestañas de administración de Nexus */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          {[
            { key: 'auditor', label: '1. Auditoría de Autorizaciones & Compuerta Worklist', icon: ClipboardCheck },
            { key: 'connections', label: '2. Entidades Conectadas (EPS / ADRES / Pólizas)', icon: Activity },
            { key: 'policies', label: '3. Reglas y Compuertas Transversales', icon: Settings2 },
          ].map(item => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key as NexusTabKey)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold active:scale-[0.97] transition-[transform,background-color,color] ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* KPIs Transversales */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {metrics.map(m => (
          <div
            key={m.label}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm"
          >
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">{m.label}</span>
            <p className={`text-2xl font-extrabold tabular-nums mt-1 ${m.tone}`}>{m.value}</p>
          </div>
        ))}
      </div>

      {/* PESTAÑA 1: BANDEJA TRANSVERSAL DE AUDITORÍA DE AUTORIZACIONES */}
      {tab === 'auditor' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[240px] max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Buscar por paciente, documento, autorización, EPS o Accession..."
                className="form-input pl-9 text-xs"
              />
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Haz clic en <strong>Verificar Checklist / Aprobar</strong> para revisar qué falta o habilitar el envío al ecógrafo.
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="px-4 py-3">Accession / Paciente</th>
                  <th className="px-4 py-3">EPS / Asegurador</th>
                  <th className="px-4 py-3">Autorización &amp; Orden</th>
                  <th className="px-4 py-3">Checklist Nexus</th>
                  <th className="px-4 py-3">Estado Compuerta MWL</th>
                  <th className="px-4 py-3 text-right">Acción Transversal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredRecords.map(rec => {
                  const ev = evaluateNexusChecklist(rec, policies, true);
                  const isPublished = rec.gate_stage === 'approved_in_mwl';
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <p className="font-mono font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                          {rec.accession_number}
                        </p>
                        <p className="font-bold text-slate-900 dark:text-white">{rec.patient_name}</p>
                        <p className="text-[11px] font-mono text-slate-400">{rec.patient_doc}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800 dark:text-slate-200">{rec.payer_name}</p>
                        <p className="text-[11px] text-slate-500">
                          [{rec.cups_code}] {rec.procedure_name}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums">
                        {rec.authorization_number ? (
                          <span className="font-bold text-slate-900 dark:text-white block">
                            {rec.authorization_number}
                          </span>
                        ) : (
                          <span className="text-rose-600 dark:text-rose-400 font-bold block">
                            SIN AUTORIZACIÓN
                          </span>
                        )}
                        <span className="text-[11px] text-slate-400">
                          Orden: {rec.clinical_order_number || 'Pendiente'} · Ecógrafo: {rec.designated_device_ae}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums ${
                            ev.allPassed
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                              : 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                          }`}
                        >
                          {ev.allPassed ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : (
                            <AlertTriangle className="w-3 h-3" />
                          )}
                          {ev.passedCount}/{ev.totalCount} ítems OK
                        </span>
                        {!ev.allPassed && ev.missingSummary[0] && (
                          <p className="text-[10px] text-rose-600 dark:text-rose-400 mt-1 max-w-[230px] leading-snug">
                            {ev.missingSummary[0]}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            isPublished
                              ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                              : ev.allPassed
                              ? 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300'
                              : 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                          }`}
                        >
                          {isPublished
                            ? '✓ Publicada en Ecógrafo'
                            : ev.allPassed
                            ? 'Lista para Confirmar'
                            : 'Retenida en Compuerta'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedForModal(rec)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold active:scale-[0.97] transition-[transform,background-color] ${
                            isPublished
                              ? 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                              : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm'
                          }`}
                        >
                          <ClipboardCheck className="w-3.5 h-3.5" />
                          {isPublished ? 'Ver Auditoría' : 'Verificar Checklist / Aprobar'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PESTAÑA 2: CONECTORES INSTITUCIONALES (EPS / ASEGURADORAS / ADRES) */}
      {tab === 'connections' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {connectors.map(conn => (
            <div
              key={conn.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-mono font-bold text-indigo-600 dark:text-indigo-400">
                    {conn.code} · {conn.entity_kind}
                  </span>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                    {conn.entity_name}
                  </h4>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    conn.status === 'online'
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  {conn.status === 'online' ? '● Activo' : '○ Pausado'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 text-[11px] tabular-nums">
                <div>
                  <span className="text-slate-400 block">Modo Sync</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{conn.sync_mode.split(' ')[0]}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Latencia</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{conn.avg_latency_ms} ms</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Glosas evit.</span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{conn.glosas_prevented_today}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-slate-500 tabular-nums">
                  {conn.audits_today} validaciones hoy
                </span>
                <span className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                  Operado por TopMedica
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* PESTAÑA 3: POLÍTICAS Y COMPUERTAS TRANSVERSALES */}
      {tab === 'policies' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Reglas de Gobierno Transversal de TopMedica Nexus
          </h3>
          {[
            {
              key: 'require_nexus_before_worklist' as const,
              title: 'Bloquear envío a Worklist DICOM hasta completar Ingreso + Auditoría Nexus',
              desc: 'Impide que un ecocardiograma aparezca en el ecógrafo (iPacks MWL) si no tiene ingreso completo, orden médica y autorización aprobada.',
            },
            {
              key: 'require_signed_consent_for_invasive_echo' as const,
              title: 'Exigir Consentimiento Informado firmado en Eco Transesofágico y Eco Estrés',
              desc: 'Marca automáticamente como pendiente el checklist de CUPS 881203 y 881205 hasta verificar consentimiento firmado.',
            },
            {
              key: 'auto_exempt_private_paid' as const,
              title: 'Eximir de autorización EPS a pacientes Particulares validados',
              desc: 'Aprueba automáticamente los ítems de elegibilidad y autorización institucional cuando la cobertura es Particular.',
            },
            {
              key: 'allow_emergency_override_with_audit' as const,
              title: 'Permitir paso por Urgencia Vital con justificación obligatoria y rastro auditable',
              desc: 'Habilita la casilla de excepción clínica dejando constancia del usuario y motivo en el expediente de auditoría.',
            },
            {
              key: 'predictive_sync_agenda_enabled' as const,
              title: 'Sincronización Anticipada de Agenda (Predictive & Nightly Sync)',
              desc: 'Pre-verifica derechos y autorizaciones la noche anterior para reducir filas en ventanilla de admisiones.',
            },
          ].map(rule => (
            <label
              key={rule.key}
              className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4 cursor-pointer"
            >
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-slate-900 dark:text-white">{rule.title}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{rule.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={policies[rule.key]}
                onChange={e => updatePolicy(rule.key, e.target.checked)}
                className="mt-1 w-4 h-4 rounded border-slate-300 text-indigo-600"
              />
            </label>
          ))}
        </div>
      )}

      {/* Modal reutilizable de Checklist + Confirmación */}
      <WorklistApprovalChecklistModal
        open={Boolean(selectedForModal)}
        record={selectedForModal}
        policies={policies}
        onClose={() => setSelectedForModal(null)}
        onSaveRecordOnly={handleSaveAuditOnly}
        onConfirmPublishToWorklist={rec => void handleApproveAndPublishToWorklist(rec)}
      />
    </div>
  );
}
