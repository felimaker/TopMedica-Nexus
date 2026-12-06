import { supabase } from '../../../lib/supabase';
import { DEFAULT_NEXUS_SYNC_CONFIGS, NEXUS_23_CAPABILITIES } from './engineRegistry';
import type {
  NexusCapabilityKey,
  NexusChannelProtocol,
  NexusDataHubRecord,
  NexusEntityRecord,
  NexusEntityType,
  NexusOperationLog,
  NexusOperationOutcome,
  NexusRevenueFindingItem,
  NexusSyncMode,
  NexusSyncPolicyConfig,
  NexusTenantConnection,
} from './types';

export type NexusPersistenceMode = 'postgresql' | 'local_staging';

export interface ReuseConnectSummary {
  bridgesCount: number;
  inboundSourcesCount: number;
  agreementsCount: number;
  clientsCount: number;
  bridges: Array<{ id: string; code: string; name: string; status: string; runtime: string }>;
  agreements: Array<{ id: string; name: string; clientName: string }>;
}

const LS_ENTITIES = 'tm_nexus_v2_entities';
const LS_CONNECTIONS = 'tm_nexus_v2_connections';
const LS_SYNC = 'tm_nexus_v2_sync';
const LS_OPS = 'tm_nexus_v2_operations';
const LS_RECORDS = 'tm_nexus_v2_records';
const LS_FINDINGS = 'tm_nexus_v2_findings';

const BASE_INSTITUTIONAL_CATALOG: NexusEntityRecord[] = [
  {
    id: 'nx-ent-adres',
    entity_code: 'ADRES_BDUA',
    name: 'ADRES · Base de Datos Única de Afiliados (BDUA)',
    short_name: 'ADRES',
    entity_type: 'government',
    country_code: 'CO',
    official_nit: '901037916-1',
    superhealth_code: 'GOV-ADRES',
    regime_scope: 'both',
    supported_channels: ['rest', 'file_batch'],
    operational_status: 'pilot',
    is_global_catalog: true,
    supported_capabilities: ['affiliation.lookup', 'eligibility.validate', 'coverage.lookup'],
  },
  {
    id: 'nx-ent-sanitas',
    entity_code: 'EPS_SANITAS',
    name: 'EPS Sanitas S.A.S. (Keralty)',
    short_name: 'Sanitas',
    entity_type: 'eps',
    country_code: 'CO',
    official_nit: '800251440-6',
    superhealth_code: 'EPS005',
    regime_scope: 'contributivo',
    supported_channels: ['rest', 'fhir_r4', 'rpa_playwright'],
    operational_status: 'pilot',
    is_global_catalog: true,
    supported_capabilities: [
      'affiliation.lookup',
      'eligibility.validate',
      'coverage.lookup',
      'copayments.lookup',
      'orders.authenticate',
      'orders.lookup',
      'authorizations.lookup',
      'authorizations.validate',
      'authorizations.balance',
      'providers.validate',
      'documents.download',
    ],
  },
  {
    id: 'nx-ent-nuevaeps',
    entity_code: 'NUEVA_EPS',
    name: 'Nueva EPS S.A.',
    short_name: 'Nueva EPS',
    entity_type: 'eps',
    country_code: 'CO',
    official_nit: '900156264-2',
    superhealth_code: 'EPS037',
    regime_scope: 'both',
    supported_channels: ['soap', 'rest', 'rpa_playwright', 'sftp'],
    operational_status: 'pilot',
    is_global_catalog: true,
    supported_capabilities: [
      'affiliation.lookup',
      'eligibility.validate',
      'orders.lookup',
      'authorizations.lookup',
      'authorizations.validate',
      'authorizations.sync',
      'providers.validate',
    ],
  },
  {
    id: 'nx-ent-sura',
    entity_code: 'EPS_SURA',
    name: 'EPS Suramericana S.A. & Póliza Salud',
    short_name: 'Sura',
    entity_type: 'insurer',
    country_code: 'CO',
    official_nit: '800088702-2',
    superhealth_code: 'EPS010',
    regime_scope: 'poliza_prepagada',
    supported_channels: ['rest', 'fhir_r4', 'webhook'],
    operational_status: 'pilot',
    is_global_catalog: true,
    supported_capabilities: [
      'affiliation.lookup',
      'eligibility.validate',
      'coverage.lookup',
      'copayments.lookup',
      'orders.authenticate',
      'authorizations.lookup',
      'authorizations.validate',
      'authorizations.request',
      'authorizations.status',
      'documents.download',
      'documents.verify',
    ],
  },
  {
    id: 'nx-ent-emssanar',
    entity_code: 'EMSSANAR_EPS',
    name: 'Emssanar EPS S.A.S.',
    short_name: 'Emssanar',
    entity_type: 'eps',
    country_code: 'CO',
    official_nit: '901021565-8',
    superhealth_code: 'ESS118',
    regime_scope: 'subsidiado',
    supported_channels: ['rest', 'rpa_playwright', 'file_batch'],
    operational_status: 'pilot',
    is_global_catalog: true,
    supported_capabilities: [
      'affiliation.lookup',
      'eligibility.validate',
      'authorizations.lookup',
      'authorizations.validate',
      'providers.validate',
    ],
  },
  {
    id: 'nx-ent-positiva',
    entity_code: 'ARL_POSITIVA',
    name: 'Positiva Compañía de Seguros ARL',
    short_name: 'Positiva ARL',
    entity_type: 'arl',
    country_code: 'CO',
    official_nit: '860011153-6',
    superhealth_code: 'ARL-1423',
    regime_scope: 'especial',
    supported_channels: ['rest', 'sftp'],
    operational_status: 'pilot',
    is_global_catalog: true,
    supported_capabilities: [
      'eligibility.validate',
      'authorizations.lookup',
      'authorizations.validate',
      'transactions.submit',
      'transactions.track',
    ],
  },
  {
    id: 'nx-ent-his-bridge',
    entity_code: 'HIS_CONNECT_BRIDGE',
    name: 'Sistemas HIS / Clínicas Remitentes (vía TopMedica Connect)',
    short_name: 'HIS Bridge',
    entity_type: 'his_erp',
    country_code: 'CO',
    regime_scope: 'not_applicable',
    supported_channels: ['connect_bridge', 'hl7_v2', 'rest'],
    operational_status: 'active',
    is_global_catalog: true,
    supported_capabilities: [
      'orders.lookup',
      'orders.sync',
      'authorizations.lookup',
      'documents.download',
    ],
  },
];

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // Ignorar errores de almacenamiento local
  }
  return fallback;
}

function writeJson<T>(key: string, val: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // Ignorar límites de almacenamiento
  }
}

export async function loadNexusEntities(tenantId?: string | null): Promise<{
  entities: NexusEntityRecord[];
  mode: NexusPersistenceMode;
}> {
  const { data, error } = await supabase
    .from('nexus_entities')
    .select('*')
    .order('name', { ascending: true });

  if (!error && Array.isArray(data) && data.length > 0) {
    const mapped: NexusEntityRecord[] = data.map((row: Record<string, unknown>) => ({
      id: String(row.id),
      entity_code: String(row.entity_code),
      name: String(row.name),
      short_name: String(row.short_name || row.name),
      entity_type: (row.entity_type as NexusEntityType) || 'eps',
      country_code: String(row.country_code || 'CO'),
      official_nit: row.official_nit ? String(row.official_nit) : undefined,
      superhealth_code: row.superhealth_code ? String(row.superhealth_code) : undefined,
      regime_scope: (row.regime_scope as NexusEntityRecord['regime_scope']) || 'both',
      supported_channels: Array.isArray(row.supported_channels)
        ? (row.supported_channels as NexusChannelProtocol[])
        : ['rest'],
      operational_status: (row.operational_status as NexusEntityRecord['operational_status']) || 'pilot',
      is_global_catalog: Boolean(row.is_global_catalog),
      supported_capabilities: Array.isArray((row.metadata as { capabilities?: string[] } | null)?.capabilities)
        ? ((row.metadata as { capabilities: NexusCapabilityKey[] }).capabilities)
        : ['affiliation.lookup', 'eligibility.validate', 'authorizations.validate'],
    }));
    return { entities: mapped, mode: 'postgresql' };
  }

  const key = tenantId ? `${LS_ENTITIES}_${tenantId}` : LS_ENTITIES;
  const custom = readJson<NexusEntityRecord[]>(key, []);
  const existingCodes = new Set(custom.map(c => c.entity_code));
  const merged = [...custom, ...BASE_INSTITUTIONAL_CATALOG.filter(b => !existingCodes.has(b.entity_code))];
  return { entities: merged, mode: 'local_staging' };
}

export async function registerNexusEntity(
  tenantId: string | null,
  input: {
    entity_code: string;
    name: string;
    short_name: string;
    entity_type: NexusEntityType;
    official_nit?: string;
    superhealth_code?: string;
    regime_scope: NexusEntityRecord['regime_scope'];
    supported_channels: NexusChannelProtocol[];
    supported_capabilities: NexusCapabilityKey[];
  },
): Promise<NexusEntityRecord> {
  const created: NexusEntityRecord = {
    id: `nx-ent-${Date.now()}`,
    entity_code: input.entity_code.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_'),
    name: input.name.trim(),
    short_name: input.short_name.trim() || input.name.trim(),
    entity_type: input.entity_type,
    country_code: 'CO',
    official_nit: input.official_nit?.trim() || undefined,
    superhealth_code: input.superhealth_code?.trim() || undefined,
    regime_scope: input.regime_scope,
    supported_channels: input.supported_channels.length > 0 ? input.supported_channels : ['rest'],
    operational_status: 'pilot',
    is_global_catalog: false,
    supported_capabilities: input.supported_capabilities,
  };

  if (tenantId) {
    const { data, error } = await supabase
      .from('nexus_entities')
      .insert({
        entity_code: created.entity_code,
        name: created.name,
        short_name: created.short_name,
        entity_type: created.entity_type,
        official_nit: created.official_nit ?? null,
        superhealth_code: created.superhealth_code ?? null,
        regime_scope: created.regime_scope,
        supported_channels: created.supported_channels,
        operational_status: 'pilot',
        is_global_catalog: false,
        owner_tenant_id: tenantId,
        metadata: { capabilities: created.supported_capabilities },
      })
      .select('id')
      .maybeSingle();

    if (!error && data?.id) {
      created.id = String(data.id);
      return created;
    }
  }

  const key = tenantId ? `${LS_ENTITIES}_${tenantId}` : LS_ENTITIES;
  const prev = readJson<NexusEntityRecord[]>(key, []);
  writeJson(key, [created, ...prev.filter(e => e.entity_code !== created.entity_code)]);
  return created;
}

export async function loadNexusConnections(tenantId: string): Promise<NexusTenantConnection[]> {
  if (!tenantId) return [];
  const key = `${LS_CONNECTIONS}_${tenantId}`;
  const existing = readJson<NexusTenantConnection[] | null>(key, null);
  if (existing && existing.length > 0) return existing;

  const seeded: NexusTenantConnection[] = [
    {
      id: 'nx-conn-pilot-01',
      tenant_id: tenantId,
      entity_id: 'nx-ent-sanitas',
      entity_code: 'EPS_SANITAS',
      entity_name: 'EPS Sanitas S.A.S. (Keralty)',
      entity_type: 'eps',
      connection_code: 'CONN_SANITAS_PILOT',
      name: 'Conexión Piloto Autorizada · EPS Sanitas',
      protocol: 'rest',
      environment: 'sandbox',
      auth_strategy: 'oauth2_client_credentials',
      secret_ref: 'vault://nexus/tenants/sanitas_oauth_client',
      scope_all_branches: true,
      allowed_branch_ids: [],
      enabled_capabilities: [
        'affiliation.lookup',
        'eligibility.validate',
        'coverage.lookup',
        'orders.authenticate',
        'orders.lookup',
        'authorizations.lookup',
        'authorizations.validate',
        'providers.validate',
      ],
      status: 'online',
      last_health_check_at: new Date().toISOString(),
      last_health_latency_ms: 340,
      circuit_breaker_state: 'closed',
    },
    {
      id: 'nx-conn-adres-02',
      tenant_id: tenantId,
      entity_id: 'nx-ent-adres',
      entity_code: 'ADRES_BDUA',
      entity_name: 'ADRES · Base de Datos Única de Afiliados (BDUA)',
      entity_type: 'government',
      connection_code: 'CONN_ADRES_BDUA',
      name: 'Consulta Nacional de Derechos ADRES',
      protocol: 'rest',
      environment: 'sandbox',
      auth_strategy: 'api_key_header',
      secret_ref: 'vault://nexus/tenants/adres_api_token',
      scope_all_branches: true,
      allowed_branch_ids: [],
      enabled_capabilities: ['affiliation.lookup', 'eligibility.validate', 'coverage.lookup'],
      status: 'online',
      last_health_check_at: new Date().toISOString(),
      last_health_latency_ms: 265,
      circuit_breaker_state: 'closed',
    },
  ];
  writeJson(key, seeded);
  return seeded;
}

export function saveNexusConnections(tenantId: string, list: NexusTenantConnection[]): void {
  if (!tenantId) return;
  writeJson(`${LS_CONNECTIONS}_${tenantId}`, list);
}

export async function createNexusConnection(
  tenantId: string,
  input: Omit<
    NexusTenantConnection,
    'id' | 'tenant_id' | 'last_health_check_at' | 'last_health_latency_ms' | 'circuit_breaker_state'
  >,
): Promise<NexusTenantConnection> {
  const list = await loadNexusConnections(tenantId);
  const created: NexusTenantConnection = {
    ...input,
    id: `nx-conn-${Date.now()}`,
    tenant_id: tenantId,
    secret_ref: input.secret_ref.trim() || `vault://nexus/${tenantId.slice(0, 8)}/${input.connection_code.toLowerCase()}`,
    last_health_check_at: new Date().toISOString(),
    last_health_latency_ms: 290,
    circuit_breaker_state: 'closed',
  };
  saveNexusConnections(tenantId, [created, ...list]);
  return created;
}

export function loadNexusSyncConfigs(tenantId: string): NexusSyncPolicyConfig[] {
  const key = `${LS_SYNC}_${tenantId}`;
  return readJson<NexusSyncPolicyConfig[]>(key, DEFAULT_NEXUS_SYNC_CONFIGS);
}

export function saveNexusSyncConfigs(tenantId: string, configs: NexusSyncPolicyConfig[]): void {
  writeJson(`${LS_SYNC}_${tenantId}`, configs);
}

export function loadNexusOperations(tenantId: string): NexusOperationLog[] {
  return readJson<NexusOperationLog[]>(`${LS_OPS}_${tenantId}`, []);
}

export function loadNexusDataHubRecords(tenantId: string): NexusDataHubRecord[] {
  return readJson<NexusDataHubRecord[]>(`${LS_RECORDS}_${tenantId}`, []);
}

export async function loadPlatformReuseSummary(tenantId: string): Promise<ReuseConnectSummary> {
  if (!tenantId) {
    return {
      bridgesCount: 0,
      inboundSourcesCount: 0,
      agreementsCount: 0,
      clientsCount: 0,
      bridges: [],
      agreements: [],
    };
  }

  const [bridgesRes, inboundRes, agrRes, cliRes] = await Promise.all([
    supabase
      .from('connect_bridges')
      .select('id, bridge_code, name, status, runtime_environment')
      .eq('tenant_id', tenantId)
      .limit(20),
    supabase
      .from('inbound_connector_sources')
      .select('id', { count: 'exact', head: true })
      .eq('tenant_id', tenantId),
    supabase
      .from('agreements')
      .select('id, name, clients(name)')
      .eq('tenant_id', tenantId)
      .limit(25),
    supabase
      .from('clients')
      .select('id', { count: 'exact', head: true })
      .eq('tenant_id', tenantId),
  ]);

  const bridges = Array.isArray(bridgesRes.data)
    ? bridgesRes.data.map((b: Record<string, unknown>) => ({
        id: String(b.id),
        code: String(b.bridge_code || ''),
        name: String(b.name || ''),
        status: String(b.status || 'active'),
        runtime: String(b.runtime_environment || 'windows_agent'),
      }))
    : [];

  const agreements = Array.isArray(agrRes.data)
    ? agrRes.data.map((a: Record<string, unknown>) => ({
        id: String(a.id),
        name: String(a.name || 'Convenio'),
        clientName: String((a.clients as { name?: string } | null)?.name || 'Entidad pagadora'),
      }))
    : [];

  return {
    bridgesCount: bridges.length,
    inboundSourcesCount: inboundRes.count ?? 0,
    agreementsCount: agreements.length,
    clientsCount: cliRes.count ?? 0,
    bridges,
    agreements,
  };
}

export async function loadNexusRevenueFindings(tenantId: string): Promise<NexusRevenueFindingItem[]> {
  if (!tenantId) return [];
  const stored = readJson<NexusRevenueFindingItem[]>(`${LS_FINDINGS}_${tenantId}`, []);

  const { data: admissions } = await supabase
    .from('admissions')
    .select('id, admission_number, authorization_number, payment_type, insurer_name, created_at, patients(first_name, last_name)')
    .eq('tenant_id', tenantId)
    .order('created_at', { ascending: false })
    .limit(20);

  if (!Array.isArray(admissions) || admissions.length === 0) {
    return stored;
  }

  const existingIds = new Set(stored.map(s => s.id));
  const derived: NexusRevenueFindingItem[] = [];

  for (const row of admissions) {
    const paymentType = String(row.payment_type || 'convenio').toLowerCase();
    const authNum = String(row.authorization_number || '').trim();
    const idKey = `nx-rf-adm-${String(row.id)}`;
    if (paymentType !== 'particular' && !authNum && !existingIds.has(idKey)) {
      const pat = (row.patients as { first_name?: string; last_name?: string } | null) || null;
      derived.push({
        id: idKey,
        tenant_id: tenantId,
        admission_number: String(row.admission_number || String(row.id).slice(0, 8)),
        patient_name: pat ? `${pat.first_name || ''} ${pat.last_name || ''}`.trim() : 'Paciente en admisión',
        payer_name: String(row.insurer_name || 'Convenio EPS'),
        cups_code: '881202',
        risk_severity: 'high',
        finding_type: 'missing_authorization',
        estimated_at_risk_amount: 185000,
        description: 'Ingreso por convenio sin número de autorización registrado antes de facturación.',
        status: 'open',
        detected_at: String(row.created_at || new Date().toISOString()),
      });
    }
  }

  const merged = [...derived, ...stored];
  if (derived.length > 0) {
    writeJson(`${LS_FINDINGS}_${tenantId}`, merged);
  }
  return merged;
}

/**
 * Ejecuta una operación trazable e idempotente en el Orquestador de Nexus (Flujo Piloto / Sandbox Técnico),
 * diferenciando explícitamente fallas técnicas de red frente a respuestas institucionales negativas.
 */
export async function executeNexusOrchestratedOperation(params: {
  tenantId: string;
  branchId: string | null;
  connection: NexusTenantConnection;
  capabilityKey: NexusCapabilityKey;
  consumerModule: string;
  patientDocument: string;
  patientName: string;
  cupsCode?: string;
  orderNumber?: string;
  authorizationNumber?: string;
  simulateScenario?: 'verified_positive' | 'institutional_negative' | 'technical_failure';
}): Promise<{
  operation: NexusOperationLog;
  record: NexusDataHubRecord | null;
  allCapabilitiesMeta: typeof NEXUS_23_CAPABILITIES;
}> {
  const scenario = params.simulateScenario ?? 'verified_positive';
  const idempotencyKey = `${params.connection.connection_code}:${params.capabilityKey}:${params.patientDocument.replace(/\s+/g, '')}:${params.authorizationNumber || params.orderNumber || 'lookup'}`;

  const existingOps = loadNexusOperations(params.tenantId);
  const duplicate = existingOps.find(
    op => op.idempotency_key === idempotencyKey && op.status === 'succeeded' && scenario === 'verified_positive',
  );
  if (duplicate) {
    const existingRecords = loadNexusDataHubRecords(params.tenantId);
    const matchedRec =
      existingRecords.find(r => r.patient_document === params.patientDocument) ?? null;
    return {
      operation: duplicate,
      record: matchedRec,
      allCapabilitiesMeta: NEXUS_23_CAPABILITIES,
    };
  }

  const nowIso = new Date().toISOString();
  const validUntil = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  const evidenceStamp = `EV-SHA256-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;

  let outcome: NexusOperationOutcome = 'verified_positive';
  let status: NexusOperationLog['status'] = 'succeeded';
  let detailMessage = `Verificado exitosamente en ${params.connection.entity_name} (Sandbox Piloto). Evidencia ${evidenceStamp}.`;

  if (scenario === 'technical_failure') {
    outcome = 'technical_failure';
    status = 'failed_retryable';
    detailMessage = `Timeout técnico al conectar con ${params.connection.entity_name}. Regla Nexus activa: NO se interpreta como rechazo de cobertura ni negación de autorización; se encola reintento con backoff exponencial.`;
  } else if (scenario === 'institutional_negative') {
    outcome = 'institutional_negative';
    status = 'succeeded';
    detailMessage = `Respuesta oficial de ${params.connection.entity_name}: autorización vencida o CUPS no cubierto en el plan reportado.`;
  }

  const opLog: NexusOperationLog = {
    id: `nx-op-${Date.now()}`,
    tenant_id: params.tenantId,
    branch_id: params.branchId,
    entity_code: params.connection.entity_code,
    entity_name: params.connection.entity_name,
    capability_key: params.capabilityKey,
    idempotency_key: idempotencyKey,
    consumer_module: params.consumerModule,
    execution_strategy: 'cache_first_then_live',
    outcome_category: outcome,
    status,
    patient_document: params.patientDocument,
    patient_name: params.patientName,
    cups_code: params.cupsCode,
    authorization_number: params.authorizationNumber,
    evidence_code: evidenceStamp,
    latency_ms: scenario === 'technical_failure' ? 15000 : 320,
    attempts_count: scenario === 'technical_failure' ? 3 : 1,
    detail_message: detailMessage,
    created_at: nowIso,
  };

  writeJson(`${LS_OPS}_${params.tenantId}`, [opLog, ...existingOps.slice(0, 99)]);

  let createdRecord: NexusDataHubRecord | null = null;
  if (scenario !== 'technical_failure') {
    const domainMap: Record<string, NexusDataHubRecord['record_domain']> = {
      affiliation: 'eligibility',
      eligibility: 'eligibility',
      coverage: 'coverage',
      copayments: 'coverage',
      orders: 'order',
      authorizations: 'authorization',
      providers: 'contract',
    };
    const prefix = params.capabilityKey.split('.')[0];
    const prevRecords = loadNexusDataHubRecords(params.tenantId);
    createdRecord = {
      id: `nx-rec-${Date.now()}`,
      tenant_id: params.tenantId,
      entity_name: params.connection.entity_name,
      record_domain: domainMap[prefix] ?? 'authorization',
      external_record_id:
        params.authorizationNumber || params.orderNumber || `EXT-${Date.now().toString().slice(-6)}`,
      patient_document: params.patientDocument,
      patient_name: params.patientName,
      verification_state: scenario === 'verified_positive' ? 'verified' : 'inconsistent',
      source_queried_at: nowIso,
      valid_until: validUntil,
      current_version: 1,
      summary: detailMessage,
    };
    writeJson(`${LS_RECORDS}_${params.tenantId}`, [createdRecord, ...prevRecords.slice(0, 99)]);
  }

  return {
    operation: opLog,
    record: createdRecord,
    allCapabilitiesMeta: NEXUS_23_CAPABILITIES,
  };
}

export function triggerManualSyncRun(
  tenantId: string,
  mode: NexusSyncMode,
): NexusSyncPolicyConfig[] {
  const current = loadNexusSyncConfigs(tenantId);
  const nowIso = new Date().toISOString();
  const updated = current.map(item =>
    item.mode === mode
      ? {
          ...item,
          lastRunAt: nowIso,
          recordsProcessedToday: item.recordsProcessedToday + (mode === 'live' ? 1 : 12),
        }
      : item,
  );
  saveNexusSyncConfigs(tenantId, updated);
  return updated;
}
