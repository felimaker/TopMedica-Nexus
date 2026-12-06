// ============================================================================
// TopMedica Nexus — Contratos Canónicos y Tipos del Dominio (18 Motores)
// ============================================================================

export type NexusArchitecturalLayer =
  | 'integration_management'
  | 'data_intelligence'
  | 'healthcare_operations'
  | 'financial_operations'
  | 'governance_security'
  | 'developer_platform';

export type NexusWorkspaceSectionKey =
  | 'dashboard'
  | 'gateway'
  | 'evaluator'
  | 'history'
  | 'subscription'
  | 'institutions'
  | 'integrations'
  | 'operations'
  | 'data-center'
  | 'transactions'
  | 'monitoring'
  | 'settings'
  | 'support';

export type NexusPriorityTier = 'P0' | 'P1' | 'P2' | 'P3';

export type NexusImplementationStage =
  | 'operational_mvp'
  | 'pilot_ready'
  | 'progressive_stage';

export type NexusEntityType =
  | 'eps'
  | 'ips'
  | 'arl'
  | 'insurer'
  | 'government'
  | 'it_operator'
  | 'his_erp';

export type NexusChannelProtocol =
  | 'rest'
  | 'soap'
  | 'hl7_v2'
  | 'fhir_r4'
  | 'rpa_playwright'
  | 'sftp'
  | 'webhook'
  | 'file_batch'
  | 'connect_bridge';

export type NexusCapabilityKey =
  | 'affiliation.lookup'
  | 'eligibility.validate'
  | 'coverage.lookup'
  | 'copayments.lookup'
  | 'orders.authenticate'
  | 'orders.lookup'
  | 'orders.list'
  | 'orders.sync'
  | 'authorizations.lookup'
  | 'authorizations.validate'
  | 'authorizations.list'
  | 'authorizations.sync'
  | 'authorizations.request'
  | 'authorizations.status'
  | 'authorizations.balance'
  | 'authorizations.consume'
  | 'authorizations.cancel'
  | 'providers.validate'
  | 'documents.download'
  | 'documents.verify'
  | 'transactions.submit'
  | 'transactions.track'
  | 'transactions.responses';

export type NexusSyncMode =
  | 'historical'
  | 'incremental'
  | 'predictive'
  | 'nightly'
  | 'live'
  | 'event_driven';

export type NexusOperationOutcome =
  | 'pending'
  | 'verified_positive'
  | 'institutional_negative'
  | 'record_not_found'
  | 'stale_local_used'
  | 'technical_failure'
  | 'quarantined';

export interface NexusEngineSpec {
  id: number;
  slug: string;
  name: string;
  layer: NexusArchitecturalLayer;
  layerLabel: string;
  workspaceSection: NexusWorkspaceSectionKey;
  priority: NexusPriorityTier;
  stage: NexusImplementationStage;
  summary: string;
  responsibilities: string[];
  requiredPermissionModule: 'nexus' | 'hub' | 'billing' | 'audit' | 'settings';
  reusedPlatformComponents: string[];
  openSpecPath: string;
}

export interface NexusCapabilityDefinition {
  key: NexusCapabilityKey;
  domainGroup: 'eligibility' | 'orders' | 'authorizations' | 'contracts' | 'documents' | 'transactions';
  name: string;
  description: string;
  schemaVersion: string;
  mutatesExternalState: boolean;
  requiresExplicitApproval: boolean;
}

export interface NexusEntityRecord {
  id: string;
  entity_code: string;
  name: string;
  short_name: string;
  entity_type: NexusEntityType;
  country_code: string;
  official_nit?: string;
  superhealth_code?: string;
  regime_scope: 'contributivo' | 'subsidiado' | 'especial' | 'poliza_prepagada' | 'both' | 'not_applicable';
  supported_channels: NexusChannelProtocol[];
  operational_status: 'active' | 'pilot' | 'degraded' | 'maintenance' | 'inactive';
  is_global_catalog: boolean;
  supported_capabilities: NexusCapabilityKey[];
}

export interface NexusTenantConnection {
  id: string;
  tenant_id: string;
  entity_id: string;
  entity_code: string;
  entity_name: string;
  entity_type: NexusEntityType;
  connection_code: string;
  name: string;
  protocol: NexusChannelProtocol;
  environment: 'sandbox' | 'staging' | 'production';
  auth_strategy:
    | 'oauth2_client_credentials'
    | 'api_key_header'
    | 'mutual_tls'
    | 'hmac_signature'
    | 'portal_session_vault'
    | 'connect_bridge_token';
  secret_ref: string;
  scope_all_branches: boolean;
  allowed_branch_ids: string[];
  connect_bridge_id?: string | null;
  inbound_source_id?: string | null;
  enabled_capabilities: NexusCapabilityKey[];
  status: 'online' | 'configured' | 'degraded' | 'paused' | 'auth_error';
  last_health_check_at: string | null;
  last_health_latency_ms: number | null;
  circuit_breaker_state: 'closed' | 'half_open' | 'open';
}

export interface NexusSyncPolicyConfig {
  mode: NexusSyncMode;
  label: string;
  description: string;
  enabled: boolean;
  windowDays?: number;
  intervalMinutes?: number;
  scheduleHint: string;
  lastRunAt: string | null;
  recordsProcessedToday: number;
}

export interface NexusOperationLog {
  id: string;
  tenant_id: string;
  branch_id: string | null;
  entity_code: string;
  entity_name: string;
  capability_key: NexusCapabilityKey;
  idempotency_key: string;
  consumer_module: string;
  execution_strategy: 'cache_only' | 'cache_first_then_live' | 'live_mandatory' | 'async_queued';
  outcome_category: NexusOperationOutcome;
  status: 'queued' | 'running' | 'succeeded' | 'failed_retryable' | 'quarantined';
  patient_document: string;
  patient_name: string;
  cups_code?: string;
  authorization_number?: string;
  evidence_code: string;
  latency_ms: number;
  attempts_count: number;
  detail_message: string;
  created_at: string;
}

export interface NexusDataHubRecord {
  id: string;
  tenant_id: string;
  entity_name: string;
  record_domain: 'eligibility' | 'order' | 'authorization' | 'coverage' | 'contract';
  external_record_id: string;
  patient_document: string;
  patient_name: string;
  verification_state: 'verified' | 'pending' | 'inconsistent' | 'stale' | 'unavailable';
  source_queried_at: string;
  valid_until: string;
  current_version: number;
  summary: string;
}

export interface NexusRevenueFindingItem {
  id: string;
  tenant_id: string;
  admission_number: string;
  patient_name: string;
  payer_name: string;
  cups_code: string;
  risk_severity: 'low' | 'medium' | 'high' | 'critical';
  finding_type:
    | 'missing_authorization'
    | 'expired_authorization'
    | 'cups_mismatch'
    | 'branch_not_authorized'
    | 'missing_clinical_order'
    | 'missing_signed_consent'
    | 'eligibility_suspended';
  estimated_at_risk_amount: number;
  description: string;
  status: 'open' | 'resolved' | 'accepted_override';
  detected_at: string;
}
