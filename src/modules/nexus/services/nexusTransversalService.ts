// ============================================================================
// TopMedica Nexus — Motor Transversal de Auditoría de Autorizaciones y Compuerta
// hacia Worklist DICOM (Cardiología · Imágenes & TopMedica iPacks)
// ============================================================================

import { supabase } from '../../../lib/supabase';

export type NexusAuditDecision =
  | 'approved'
  | 'pending_authorization'
  | 'observed_glosa_risk'
  | 'exempt_private'
  | 'emergency_override';

export type WorklistGateStage =
  | 'pending_verification'
  | 'ready_for_confirmation'
  | 'approved_in_mwl';

export interface NexusChecklistItem {
  key:
    | 'admission_completed'
    | 'order_verified'
    | 'eligibility_verified'
    | 'authorization_audited'
    | 'contract_glosa_clear'
    | 'ultrasound_ready';
  label: string;
  motor: string;
  passed: boolean;
  detail: string;
  missingActionHint?: string;
}

export interface NexusAuthorizationAuditRecord {
  id: string;
  tenant_id: string;
  branch_id: string | null;
  branch_name: string;
  admission_id: string | null;
  accession_number: string;
  patient_doc: string;
  patient_name: string;
  payer_name: string;
  payer_type: 'eps_contributivo' | 'eps_subsidiado' | 'poliza_prepagada' | 'particular';
  cups_code: string;
  procedure_name: string;
  clinical_order_number: string;
  authorization_number: string;
  authorization_valid_until: string;
  eligibility_active: boolean;
  contract_valid: boolean;
  consent_signed: boolean;
  designated_device_ae: string;
  designated_device_name: string;
  nexus_audit_code: string;
  decision: NexusAuditDecision;
  gate_stage: WorklistGateStage;
  emergency_justification?: string;
  audited_at: string;
  audited_by: string;
}

export interface NexusEntityConnector {
  id: string;
  code: string;
  entity_name: string;
  entity_kind: 'EPS' | 'Aseguradora / Póliza' | 'Gobierno' | 'Operador';
  sync_mode: 'Live Sync' | 'Predictive + Nightly Sync' | 'Contingencia Asistida';
  status: 'online' | 'degraded' | 'paused';
  avg_latency_ms: number;
  audits_today: number;
  glosas_prevented_today: number;
}

export interface NexusTransversalPolicies {
  require_nexus_before_worklist: boolean;
  require_signed_consent_for_invasive_echo: boolean;
  auto_exempt_private_paid: boolean;
  allow_emergency_override_with_audit: boolean;
  predictive_sync_agenda_enabled: boolean;
  nightly_sync_enabled: boolean;
}

const LS_NEXUS_AUDITS = 'tm_nexus_audits_v1';
const LS_NEXUS_CONNECTORS = 'tm_nexus_connectors_v1';
const LS_NEXUS_POLICIES = 'tm_nexus_policies_v1';

export const DEFAULT_NEXUS_POLICIES: NexusTransversalPolicies = {
  require_nexus_before_worklist: true,
  require_signed_consent_for_invasive_echo: true,
  auto_exempt_private_paid: true,
  allow_emergency_override_with_audit: true,
  predictive_sync_agenda_enabled: true,
  nightly_sync_enabled: true,
};

function seedConnectors(): NexusEntityConnector[] {
  return [
    {
      id: 'nx-con-01',
      code: 'EPS_SANITAS',
      entity_name: 'EPS Sanitas · Keralty',
      entity_kind: 'EPS',
      sync_mode: 'Live Sync',
      status: 'online',
      avg_latency_ms: 420,
      audits_today: 34,
      glosas_prevented_today: 4,
    },
    {
      id: 'nx-con-02',
      code: 'NUEVA_EPS',
      entity_name: 'Nueva EPS Nacional',
      entity_kind: 'EPS',
      sync_mode: 'Predictive + Nightly Sync',
      status: 'online',
      avg_latency_ms: 690,
      audits_today: 51,
      glosas_prevented_today: 9,
    },
    {
      id: 'nx-con-03',
      code: 'EPS_SURA',
      entity_name: 'EPS Sura & Póliza Salud',
      entity_kind: 'Aseguradora / Póliza',
      sync_mode: 'Live Sync',
      status: 'online',
      avg_latency_ms: 310,
      audits_today: 22,
      glosas_prevented_today: 2,
    },
    {
      id: 'nx-con-04',
      code: 'EMSSANAR_EPS',
      entity_name: 'Emssanar EPS',
      entity_kind: 'EPS',
      sync_mode: 'Predictive + Nightly Sync',
      status: 'online',
      avg_latency_ms: 780,
      audits_today: 46,
      glosas_prevented_today: 11,
    },
    {
      id: 'nx-con-05',
      code: 'MALLAMAS_EPSI',
      entity_name: 'Mallamas EPS Indígena',
      entity_kind: 'EPS',
      sync_mode: 'Predictive + Nightly Sync',
      status: 'online',
      avg_latency_ms: 640,
      audits_today: 19,
      glosas_prevented_today: 3,
    },
    {
      id: 'nx-con-06',
      code: 'ADRES_BDUA',
      entity_name: 'ADRES · BDUA Derechos Nacional',
      entity_kind: 'Gobierno',
      sync_mode: 'Live Sync',
      status: 'online',
      avg_latency_ms: 285,
      audits_today: 172,
      glosas_prevented_today: 14,
    },
  ];
}

function seedAudits(tenantId: string, branchId: string | null, branchName: string): NexusAuthorizationAuditRecord[] {
  const todayIso = new Date().toISOString();
  const validFuture = new Date(Date.now() + 25 * 86400000).toISOString().slice(0, 10);
  const expiredPast = new Date(Date.now() - 4 * 86400000).toISOString().slice(0, 10);

  return [
    {
      id: 'nx-aud-01',
      tenant_id: tenantId,
      branch_id: branchId,
      branch_name: branchName || 'Sede Principal',
      admission_id: 'adm-seed-841',
      accession_number: 'ACC-2026-0841',
      patient_doc: 'CC 1085294102',
      patient_name: 'DELGADO^MARIA^FERNANDA',
      payer_name: 'EPS Sanitas',
      payer_type: 'eps_contributivo',
      cups_code: '881202',
      procedure_name: 'Ecocardiograma Transtorácico Modo M, 2D y Doppler Color',
      clinical_order_number: 'ORD-SAN-99412',
      authorization_number: 'AUT-SAN-2026-884120',
      authorization_valid_until: validFuture,
      eligibility_active: true,
      contract_valid: true,
      consent_signed: true,
      designated_device_ae: 'IE33_ECO01',
      designated_device_name: 'Philips iE33 · Ecocardiografía 1',
      nexus_audit_code: 'NX-VER-884120',
      decision: 'approved',
      gate_stage: 'approved_in_mwl',
      audited_at: todayIso,
      audited_by: 'Nexus Live Sync · Admisiones',
    },
    {
      id: 'nx-aud-02',
      tenant_id: tenantId,
      branch_id: branchId,
      branch_name: branchName || 'Sede Principal',
      admission_id: 'adm-seed-842',
      accession_number: 'ACC-2026-0842',
      patient_doc: 'CC 79451882',
      patient_name: 'BENAVIDES^CARLOS^ARTURO',
      payer_name: 'Nueva EPS',
      payer_type: 'eps_contributivo',
      cups_code: '881202',
      procedure_name: 'Ecocardiograma Transtorácico Completo',
      clinical_order_number: 'ORD-NEPS-44210',
      authorization_number: '',
      authorization_valid_until: validFuture,
      eligibility_active: true,
      contract_valid: true,
      consent_signed: true,
      designated_device_ae: 'IE33_ECO01',
      designated_device_name: 'Philips iE33 · Ecocardiografía 1',
      nexus_audit_code: 'NX-PND-0842',
      decision: 'pending_authorization',
      gate_stage: 'pending_verification',
      audited_at: todayIso,
      audited_by: 'Retenido en Compuerta Nexus',
    },
    {
      id: 'nx-aud-03',
      tenant_id: tenantId,
      branch_id: branchId,
      branch_name: branchName || 'Sede Principal',
      admission_id: 'adm-seed-845',
      accession_number: 'ACC-2026-0845',
      patient_doc: 'CC 52891044',
      patient_name: 'PANTOJA^LUCIA^ELENA',
      payer_name: 'Emssanar EPS',
      payer_type: 'eps_subsidiado',
      cups_code: '881203',
      procedure_name: 'Ecocardiograma Transesofágico',
      clinical_order_number: 'ORD-EMS-77103',
      authorization_number: 'AUT-EMS-2026-11902',
      authorization_valid_until: expiredPast,
      eligibility_active: true,
      contract_valid: false,
      consent_signed: false,
      designated_device_ae: 'IE33_ECO01',
      designated_device_name: 'Philips iE33 · Ecocardiografía 1',
      nexus_audit_code: 'NX-OBS-0845',
      decision: 'observed_glosa_risk',
      gate_stage: 'pending_verification',
      audited_at: todayIso,
      audited_by: 'Nexus Revenue Assurance (Alerta Glosa)',
    },
    {
      id: 'nx-aud-04',
      tenant_id: tenantId,
      branch_id: branchId,
      branch_name: branchName || 'Sede Principal',
      admission_id: 'adm-seed-849',
      accession_number: 'ACC-2026-0849',
      patient_doc: 'CC 98384210',
      patient_name: 'ROSERO^JORGE^ENRIQUE',
      payer_name: 'EPS Sura · Póliza',
      payer_type: 'poliza_prepagada',
      cups_code: '881205',
      procedure_name: 'Ecocardiograma de Estrés Farmacológico / Ejercicio',
      clinical_order_number: 'ORD-SUR-55901',
      authorization_number: 'AUT-SUR-2026-990311',
      authorization_valid_until: validFuture,
      eligibility_active: true,
      contract_valid: true,
      consent_signed: true,
      designated_device_ae: 'VIVID_ECO02',
      designated_device_name: 'GE Vivid E95 · Eco Stress 2',
      nexus_audit_code: 'NX-VER-990311',
      decision: 'approved',
      gate_stage: 'approved_in_mwl',
      audited_at: todayIso,
      audited_by: 'Nexus Live Sync · Póliza Sura',
    },
  ];
}

export function evaluateNexusChecklist(
  record: NexusAuthorizationAuditRecord,
  policies: NexusTransversalPolicies,
  deviceOnline = true,
): {
  items: NexusChecklistItem[];
  passedCount: number;
  totalCount: number;
  allPassed: boolean;
  missingSummary: string[];
} {
  const todayStr = new Date().toISOString().slice(0, 10);
  const isPrivateExempt =
    record.payer_type === 'particular' && policies.auto_exempt_private_paid;
  const requiresInvasiveConsent =
    policies.require_signed_consent_for_invasive_echo &&
    (record.cups_code === '881203' ||
      record.cups_code === '881205' ||
      record.procedure_name.toLowerCase().includes('transesof') ||
      record.procedure_name.toLowerCase().includes('estr'));

  const hasAdmission =
    Boolean(record.admission_id && record.patient_doc.trim() && record.branch_name.trim()) &&
    (!requiresInvasiveConsent || record.consent_signed);

  const hasOrder = Boolean(record.clinical_order_number.trim() && record.cups_code.trim());
  const hasEligibility = isPrivateExempt || record.eligibility_active;

  const authNotExpired =
    !record.authorization_valid_until || record.authorization_valid_until >= todayStr;
  const hasValidAuth =
    isPrivateExempt ||
    (Boolean(record.authorization_number.trim()) && authNotExpired);

  const hasValidContract = isPrivateExempt || record.contract_valid;
  const hasDeviceReady = Boolean(record.designated_device_ae.trim()) && deviceOnline;

  const items: NexusChecklistItem[] = [
    {
      key: 'admission_completed',
      label: '1. Paciente Ingresado y Admisión Completa',
      motor: 'TopMedica App · Admisiones',
      passed: hasAdmission,
      detail: hasAdmission
        ? `Ingreso activo (${record.patient_doc}) en ${record.branch_name}${requiresInvasiveConsent ? ' · Consentimiento firmado' : ''}.`
        : requiresInvasiveConsent && !record.consent_signed
        ? 'Falta firma de consentimiento informado requerido para Eco TE / Estrés.'
        : 'El paciente aún no tiene ingreso administrativo completo en la sede.',
      missingActionHint: requiresInvasiveConsent && !record.consent_signed
        ? 'Registrar firma de consentimiento informado del procedimiento.'
        : 'Completar datos de admisión del paciente en la sede.',
    },
    {
      key: 'order_verified',
      label: '2. Orden Médica y Código CUPS Verificado',
      motor: 'Nexus Orders',
      passed: hasOrder,
      detail: hasOrder
        ? `Orden ${record.clinical_order_number} homologada con CUPS [${record.cups_code}].`
        : 'Falta número de orden médica remitida o código CUPS del ecocardiograma.',
      missingActionHint: 'Ingresar o validar el número de orden médica clínica.',
    },
    {
      key: 'eligibility_verified',
      label: '3. Elegibilidad, Afiliación y Derechos Activos',
      motor: 'Nexus Eligibility · ADRES/EPS',
      passed: hasEligibility,
      detail: isPrivateExempt
        ? 'Atención particular con recaudo/exención directa validada.'
        : hasEligibility
        ? `Afiliado activo y con cobertura vigente en ${record.payer_name}.`
        : `Afiliación suspendida o sin derechos activos reportados por ${record.payer_name}.`,
      missingActionHint: 'Ejecutar consulta ADRES / Aseguradora en Nexus Eligibility.',
    },
    {
      key: 'authorization_audited',
      label: '4. Autorización Institucional Auditada y Vigente',
      motor: 'Nexus Authorizations',
      passed: hasValidAuth,
      detail: isPrivateExempt
        ? 'Exento de autorización EPS por modalidad Particular.'
        : !record.authorization_number.trim()
        ? `Falta número de autorización de ${record.payer_name} para el CUPS ${record.cups_code}.`
        : !authNotExpired
        ? `La autorización ${record.authorization_number} venció el ${record.authorization_valid_until}.`
        : `Autorización ${record.authorization_number} verificada y vigente hasta ${record.authorization_valid_until}.`,
      missingActionHint: !record.authorization_number.trim()
        ? 'Consultar o radicar número de autorización institucional con Nexus.'
        : 'Renovar vigencia de la autorización vencida antes de pasar al ecógrafo.',
    },
    {
      key: 'contract_glosa_clear',
      label: '5. Cruce Contractual y Prevención de Glosa (0 Riesgo)',
      motor: 'Nexus Contracts & Revenue Assurance',
      passed: hasValidContract,
      detail: hasValidContract
        ? `Convenio activo con ${record.payer_name} habilitado para ${record.branch_name}.`
        : `Alerta de glosa: sede o tarifa CUPS ${record.cups_code} no habilitada en el convenio actual.`,
      missingActionHint: 'Homologar sede/convenio en Nexus Contracts para evitar glosa.',
    },
    {
      key: 'ultrasound_ready',
      label: '6. Ecógrafo Designado Online para Recibir Worklist',
      motor: 'TopMedica Connect · iPacks',
      passed: hasDeviceReady,
      detail: hasDeviceReady
        ? `Estación destino ${record.designated_device_name} (${record.designated_device_ae}) conectada.`
        : 'No hay ecógrafo designado o la estación no responde C-ECHO.',
      missingActionHint: 'Designar un ecógrafo activo en la sede antes de publicar MWL.',
    },
  ];

  const passedCount = items.filter(i => i.passed).length;
  const missingSummary = items
    .filter(i => !i.passed)
    .map(i => i.missingActionHint || i.detail);

  return {
    items,
    passedCount,
    totalCount: items.length,
    allPassed: passedCount === items.length,
    missingSummary,
  };
}

export function loadNexusPolicies(tenantId: string): NexusTransversalPolicies {
  try {
    const raw = localStorage.getItem(`${LS_NEXUS_POLICIES}_${tenantId}`);
    if (raw) {
      return { ...DEFAULT_NEXUS_POLICIES, ...(JSON.parse(raw) as Partial<NexusTransversalPolicies>) };
    }
  } catch {
    // Usar valores por defecto
  }
  return DEFAULT_NEXUS_POLICIES;
}

export function saveNexusPolicies(tenantId: string, policies: NexusTransversalPolicies): void {
  try {
    localStorage.setItem(`${LS_NEXUS_POLICIES}_${tenantId}`, JSON.stringify(policies));
  } catch {
    // Ignorar límites de localStorage
  }
}

export function loadNexusConnectors(tenantId: string): NexusEntityConnector[] {
  const fallback = seedConnectors();
  try {
    const raw = localStorage.getItem(`${LS_NEXUS_CONNECTORS}_${tenantId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as NexusEntityConnector[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
    localStorage.setItem(`${LS_NEXUS_CONNECTORS}_${tenantId}`, JSON.stringify(fallback));
  } catch {
    // Fallback en memoria
  }
  return fallback;
}

export function saveNexusConnectors(tenantId: string, list: NexusEntityConnector[]): void {
  try {
    localStorage.setItem(`${LS_NEXUS_CONNECTORS}_${tenantId}`, JSON.stringify(list));
  } catch {
    // Ignorar límites
  }
}

export async function loadNexusAuditRecords(params: {
  tenantId: string;
  branchId: string | null;
  branchName: string;
}): Promise<NexusAuthorizationAuditRecord[]> {
  const fallback = seedAudits(params.tenantId, params.branchId, params.branchName);
  let stored: NexusAuthorizationAuditRecord[] = fallback;
  try {
    const raw = localStorage.getItem(`${LS_NEXUS_AUDITS}_${params.tenantId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as NexusAuthorizationAuditRecord[];
      if (Array.isArray(parsed) && parsed.length > 0) stored = parsed;
    } else {
      localStorage.setItem(`${LS_NEXUS_AUDITS}_${params.tenantId}`, JSON.stringify(fallback));
    }
  } catch {
    stored = fallback;
  }

  // Cruzar también admisiones reales de Supabase para auditarlas transversalmente con Nexus
  const { data: realAdmissions } = await supabase
    .from('admissions')
    .select(
      'id, admission_number, authorization_number, branch_id, created_at, patients(first_name, last_name, document_number)',
    )
    .eq('tenant_id', params.tenantId)
    .order('created_at', { ascending: false })
    .limit(12);

  if (Array.isArray(realAdmissions) && realAdmissions.length > 0) {
    const validUntil = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    const existingAdmissionIds = new Set(stored.map(s => s.admission_id).filter(Boolean));
    const mappedFromDb: NexusAuthorizationAuditRecord[] = realAdmissions
      .filter(row => !existingAdmissionIds.has(String(row.id)))
      .map(row => {
        const pat = (row.patients as unknown as {
          first_name?: string;
          last_name?: string;
          document_number?: string;
        } | null) || null;
        const authNum = String(row.authorization_number || '').trim();
        const hasAuth = Boolean(authNum);
        const acc = row.admission_number
          ? `ACC-${String(row.admission_number)}`
          : `ACC-${String(row.id).slice(0, 6).toUpperCase()}`;

        return {
          id: `nx-db-${String(row.id)}`,
          tenant_id: params.tenantId,
          branch_id: (row.branch_id as string | null) || params.branchId,
          branch_name: params.branchName || 'Sede Principal',
          admission_id: String(row.id),
          accession_number: acc,
          patient_doc: pat?.document_number ? `CC ${pat.document_number}` : 'CC REGISTRADO',
          patient_name: pat
            ? `${(pat.last_name || '').toUpperCase()}^${(pat.first_name || '').toUpperCase()}`
            : 'PACIENTE^ADMISION',
          payer_name: 'Convenio Institucional EPS',
          payer_type: 'eps_contributivo',
          cups_code: '881202',
          procedure_name: 'Ecocardiograma Transtorácico Modo M, 2D y Doppler',
          clinical_order_number: `ORD-${String(row.id).slice(0, 6).toUpperCase()}`,
          authorization_number: authNum,
          authorization_valid_until: validUntil,
          eligibility_active: true,
          contract_valid: true,
          consent_signed: true,
          designated_device_ae: 'IE33_ECO01',
          designated_device_name: 'Philips iE33 · Ecocardiografía 1',
          nexus_audit_code: hasAuth ? `NX-VER-${authNum.slice(-5)}` : `NX-PND-${acc.slice(-4)}`,
          decision: hasAuth ? 'approved' : 'pending_authorization',
          gate_stage: hasAuth ? 'ready_for_confirmation' : 'pending_verification',
          audited_at: String(row.created_at || new Date().toISOString()),
          audited_by: hasAuth ? 'Nexus Pre-Audit · Admisiones' : 'Pendiente Autorización Nexus',
        };
      });

    if (mappedFromDb.length > 0) {
      stored = [...mappedFromDb, ...stored];
    }
  }

  return stored;
}

export function saveNexusAuditRecords(
  tenantId: string,
  records: NexusAuthorizationAuditRecord[],
): void {
  try {
    localStorage.setItem(`${LS_NEXUS_AUDITS}_${tenantId}`, JSON.stringify(records));
  } catch {
    // Ignorar límites
  }
}
