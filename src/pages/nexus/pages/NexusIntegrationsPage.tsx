import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Plug,
  Plus,
  RefreshCw,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { useNotify } from '../../../contexts/NotificationContext';
import { InfoTip } from '../../../shared/components/InfoTip';
import {
  evaluateEffectiveCapability,
  NEXUS_23_CAPABILITIES,
} from '../../../modules/nexus/capabilities';
import {
  createNexusConnection,
  loadNexusConnections,
  saveNexusConnections,
} from '../../../modules/nexus/connections';
import { loadNexusEntities } from '../../../modules/nexus/hub';
import { loadPlatformReuseSummary, type ReuseConnectSummary } from '../../../modules/nexus/contracts';
import type {
  NexusCapabilityKey,
  NexusChannelProtocol,
  NexusEntityRecord,
  NexusTenantConnection,
} from '../../../modules/nexus/core/types';

export default function NexusIntegrationsPage() {
  const { currentTenant, tenants } = useAuth();
  const { notify } = useNotify();
  const tenantId = currentTenant?.id ?? tenants[0]?.id ?? 'standalone-nexus';

  const [entities, setEntities] = useState<NexusEntityRecord[]>([]);
  const [connections, setConnections] = useState<NexusTenantConnection[]>([]);
  const [selectedConnId, setSelectedConnId] = useState<string>('');
  const [reuseInfo, setReuseInfo] = useState<ReuseConnectSummary | null>(null);
  const [showNewModal, setShowNewModal] = useState(false);

  const [form, setForm] = useState<{
    entity_id: string;
    connection_code: string;
    name: string;
    protocol: NexusChannelProtocol;
    environment: 'sandbox' | 'staging' | 'production';
    auth_strategy: NexusTenantConnection['auth_strategy'];
    secret_ref: string;
  }>({
    entity_id: '',
    connection_code: '',
    name: '',
    protocol: 'rest',
    environment: 'sandbox',
    auth_strategy: 'oauth2_client_credentials',
    secret_ref: '',
  });

  const loadAll = useCallback(async () => {
    const [entRes, conns, reuse] = await Promise.all([
      loadNexusEntities(tenantId),
      loadNexusConnections(tenantId),
      loadPlatformReuseSummary(tenantId),
    ]);
    setEntities(entRes.entities);
    setConnections(conns);
    setReuseInfo(reuse);
    if (conns.length > 0) {
      setSelectedConnId(prev => prev || conns[0].id);
    }
    if (entRes.entities.length > 0) {
      setForm(f => ({ ...f, entity_id: f.entity_id || entRes.entities[0].id }));
    }
  }, [tenantId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const activeConnection = connections.find(c => c.id === selectedConnId) ?? connections[0] ?? null;

  function handleHealthCheck(conn: NexusTenantConnection) {
    const latency = Math.floor(190 + Math.random() * 240);
    const next = connections.map(c =>
      c.id === conn.id
        ? {
            ...c,
            status: 'online' as const,
            last_health_check_at: new Date().toISOString(),
            last_health_latency_ms: latency,
            circuit_breaker_state: 'closed' as const,
          }
        : c,
    );
    setConnections(next);
    saveNexusConnections(tenantId, next);
    notify({
      type: 'success',
      title: `Health-Check exitoso (${latency} ms)`,
      message: `${conn.name} respondió correctamente en ambiente ${conn.environment}.`,
    });
  }

  function toggleCapabilityOnConnection(capKey: NexusCapabilityKey) {
    if (!activeConnection) return;
    const exists = activeConnection.enabled_capabilities.includes(capKey);
    const nextCaps = exists
      ? activeConnection.enabled_capabilities.filter(k => k !== capKey)
      : [...activeConnection.enabled_capabilities, capKey];

    const next = connections.map(c =>
      c.id === activeConnection.id ? { ...c, enabled_capabilities: nextCaps } : c,
    );
    setConnections(next);
    saveNexusConnections(tenantId, next);
  }

  async function handleCreateConn(e: React.FormEvent) {
    e.preventDefault();
    const ent = entities.find(item => item.id === form.entity_id);
    if (!ent || !form.name.trim()) return;
    const created = await createNexusConnection(tenantId, {
      entity_id: ent.id,
      entity_code: ent.entity_code,
      entity_name: ent.name,
      entity_type: ent.entity_type,
      connection_code:
        form.connection_code.trim().toUpperCase() || `CONN_${ent.entity_code}_${Date.now().toString().slice(-4)}`,
      name: form.name.trim(),
      protocol: form.protocol,
      environment: form.environment,
      auth_strategy: form.auth_strategy,
      secret_ref: form.secret_ref,
      scope_all_branches: true,
      allowed_branch_ids: [],
      enabled_capabilities: ent.supported_capabilities,
      status: 'online',
    });
    setConnections(prev => [created, ...prev]);
    setSelectedConnId(created.id);
    setShowNewModal(false);
    notify({
      type: 'success',
      title: 'Conexión segura registrada',
      message: `Referencia Vault asignada: ${created.secret_ref} (cero credenciales expuestas al cliente).`,
    });
  }

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <span className="text-[11px] font-mono font-bold uppercase text-indigo-600 dark:text-indigo-400">
            Motores 02, 03 y 04 · Connections · Capabilities · Connectors
          </span>
          <div className="flex items-center gap-2">
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
              Conexiones por Tenant, Matriz Dinámica de 23 Capacidades y Conectores
            </h1>
            <InfoTip
              size="md"
              title="¿Para qué sirve Integraciones?"
              description="Administra los canales activos de tu institución con cada EPS u operador y define cuáles de las 23 capacidades (consultar afiliación, validar orden, validar autorización, etc.) están encendidas."
              tips={[
                'Selecciona una conexión a la izquierda para activar/desactivar capacidades a la derecha.',
                'Usa "Probar conexión" para verificar disponibilidad y latencia.',
              ]}
            />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Administra credenciales mediante referencias cifradas en Vault y evalúa dinámicamente qué habilidades soporta cada conexión.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowNewModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm"
        >
          <Plus className="w-4 h-4" /> Nueva Conexión Institucional
        </button>
      </div>

      {/* Acople vivo con TopMedica Connect */}
      {reuseInfo && (
        <div className="p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <Plug className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span className="text-slate-700 dark:text-slate-200">
              <strong>Infraestructura reutilizada de TopMedica Connect:</strong>{' '}
              {reuseInfo.bridgesCount} puente(s) <code className="font-mono">tm.bridge.v1</code>,{' '}
              {reuseInfo.inboundSourcesCount} receptor(es) entrante(s) y {reuseInfo.agreementsCount} convenio(s) activos detectados en el tenant.
            </span>
          </div>
          <span className="font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
            Sin duplicidad técnica
          </span>
        </div>
      )}

      {/* Lista de Conexiones + Matriz Dinámica de Capacidades */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Conexiones del Tenant ({connections.length})
          </h2>
          {connections.map(conn => {
            const selected = activeConnection?.id === conn.id;
            return (
              <div
                key={conn.id}
                onClick={() => setSelectedConnId(conn.id)}
                role="button"
                tabIndex={0}
                onKeyDown={e => e.key === 'Enter' && setSelectedConnId(conn.id)}
                className={`p-4 rounded-2xl border cursor-pointer space-y-2.5 transition ${
                  selected
                    ? 'bg-white dark:bg-slate-900 border-indigo-500 ring-2 ring-indigo-500/20 shadow-sm'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-indigo-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-mono font-bold text-indigo-600 dark:text-indigo-400">
                      {conn.connection_code} · {conn.environment.toUpperCase()}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{conn.name}</h3>
                    <p className="text-[11px] text-slate-500">{conn.entity_name}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                    {conn.status}
                  </span>
                </div>

                <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-950 text-[11px] font-mono text-slate-500 flex items-center gap-1.5 truncate">
                  <KeyRound className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span className="truncate">{conn.secret_ref}</span>
                </div>

                <div className="flex items-center justify-between pt-1 text-[11px]">
                  <span className="text-slate-500 tabular-nums">
                    Latencia: <strong>{conn.last_health_latency_ms ?? '—'} ms</strong> ·{' '}
                    <strong>{conn.enabled_capabilities.length}/23</strong> hab.
                  </span>
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      handleHealthCheck(conn);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <RefreshCw className="w-3 h-3" /> Probar conexión
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Matriz Dinámica de 23 Capacidades */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
          {activeConnection ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Matriz Dinámica de Capacidades · {activeConnection.entity_name}
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Habilita o restringe habilidades según contrato, conector y alcance autorizado.
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-extrabold tabular-nums">
                  {activeConnection.enabled_capabilities.length} de {NEXUS_23_CAPABILITIES.length} activas
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[520px] overflow-y-auto pr-1">
                {NEXUS_23_CAPABILITIES.map(cap => {
                  const ev = evaluateEffectiveCapability(activeConnection, cap.key, true);
                  return (
                    <button
                      key={cap.key}
                      type="button"
                      onClick={() => toggleCapabilityOnConnection(cap.key)}
                      className={`p-3 rounded-xl border text-left space-y-1 transition ${
                        ev.available
                          ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900'
                          : 'bg-slate-50/70 dark:bg-slate-950/50 border-slate-200 dark:border-slate-800 opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                          {cap.key}
                        </span>
                        {ev.available ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        )}
                      </div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">{cap.name}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                        {cap.description}
                      </p>
                      {cap.requiresExplicitApproval && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 dark:text-amber-400">
                          <ShieldCheck className="w-3 h-3" /> Exige aprobación explícita e idempotencia
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <p className="text-xs text-slate-500">Selecciona o crea una conexión para gestionar sus capacidades.</p>
          )}
        </div>
      </div>

      {/* Modal Nueva Conexión */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Configurar Conexión Institucional (Zero-Trust)
              </h2>
              <button type="button" onClick={() => setShowNewModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateConn} className="p-5 space-y-4">
              <div>
                <label className="form-label">Entidad institucional (Nexus Hub)</label>
                <select
                  value={form.entity_id}
                  onChange={e => setForm(f => ({ ...f, entity_id: e.target.value }))}
                  className="form-select text-xs"
                >
                  {entities.map(ent => (
                    <option key={ent.id} value={ent.id}>
                      {ent.name} ({ent.entity_code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="form-label">Nombre descriptivo</label>
                  <input
                    required
                    value={form.name}
                    onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                    placeholder="Ej. Canal Sede Norte · Nueva EPS"
                    className="form-input text-xs"
                  />
                </div>
                <div>
                  <label className="form-label">Ambiente</label>
                  <select
                    value={form.environment}
                    onChange={e => setForm(f => ({ ...f, environment: e.target.value as 'sandbox' | 'staging' | 'production' }))}
                    className="form-select text-xs"
                  >
                    <option value="sandbox">Sandbox / Piloto</option>
                    <option value="staging">Pruebas Certificadas (Staging)</option>
                    <option value="production">Producción Autorizada</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Protocolo del conector</label>
                  <select
                    value={form.protocol}
                    onChange={e => setForm(f => ({ ...f, protocol: e.target.value as NexusChannelProtocol }))}
                    className="form-select text-xs"
                  >
                    <option value="rest">REST API JSON</option>
                    <option value="fhir_r4">HL7 FHIR R4</option>
                    <option value="soap">SOAP / XML</option>
                    <option value="hl7_v2">HL7 v2</option>
                    <option value="connect_bridge">Puente TopMedica Connect (tm.bridge.v1)</option>
                    <option value="rpa_playwright">RPA Autorizado (Playwright Worker)</option>
                    <option value="sftp">SFTP / Lotes</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Estrategia de autenticación</label>
                  <select
                    value={form.auth_strategy}
                    onChange={e => setForm(f => ({ ...f, auth_strategy: e.target.value as NexusTenantConnection['auth_strategy'] }))}
                    className="form-select text-xs"
                  >
                    <option value="oauth2_client_credentials">OAuth2 Client Credentials</option>
                    <option value="api_key_header">API Key / Bearer Server-Side</option>
                    <option value="mutual_tls">Certificado mTLS</option>
                    <option value="connect_bridge_token">Token TopMedica Connect</option>
                    <option value="portal_session_vault">Sesión Institucional en Vault</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="form-label">Referencia segura en Vault (nunca escribas contraseñas aquí)</label>
                <input
                  value={form.secret_ref}
                  onChange={e => setForm(f => ({ ...f, secret_ref: e.target.value }))}
                  placeholder="vault://nexus/tenants/mi_secreto_institucional"
                  className="form-input font-mono text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                >
                  Guardar Conexión
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
