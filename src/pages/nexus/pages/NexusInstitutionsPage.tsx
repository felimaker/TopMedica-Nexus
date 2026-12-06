import { useCallback, useEffect, useMemo, useState } from 'react';
import { Building2, Plus, Search, X } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { useNotify } from '../../../contexts/NotificationContext';
import { InfoTip } from '../../../shared/components/InfoTip';
import { NEXUS_23_CAPABILITIES } from '../../../modules/nexus/core/engineRegistry';
import { loadNexusEntities, registerNexusEntity } from '../../../modules/nexus/hub';
import type {
  NexusCapabilityKey,
  NexusChannelProtocol,
  NexusEntityRecord,
  NexusEntityType,
} from '../../../modules/nexus/core/types';

const ENTITY_TYPE_LABELS: Record<NexusEntityType, string> = {
  eps: 'EPS',
  ips: 'IPS Externa',
  arl: 'ARL',
  insurer: 'Aseguradora / Póliza',
  government: 'Entidad Gubernamental',
  it_operator: 'Operador Tecnológico',
  his_erp: 'Sistema HIS / ERP',
};

export default function NexusInstitutionsPage() {
  const { currentTenant, tenants } = useAuth();
  const { notify } = useNotify();
  const tenantId = currentTenant?.id ?? tenants[0]?.id ?? null;

  const [entities, setEntities] = useState<NexusEntityRecord[]>([]);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState<{
    entity_code: string;
    name: string;
    short_name: string;
    entity_type: NexusEntityType;
    official_nit: string;
    superhealth_code: string;
    regime_scope: NexusEntityRecord['regime_scope'];
    supported_channels: NexusChannelProtocol[];
    supported_capabilities: NexusCapabilityKey[];
  }>({
    entity_code: '',
    name: '',
    short_name: '',
    entity_type: 'eps',
    official_nit: '',
    superhealth_code: '',
    regime_scope: 'both',
    supported_channels: ['rest'],
    supported_capabilities: ['affiliation.lookup', 'eligibility.validate', 'authorizations.validate'],
  });

  const reload = useCallback(async () => {
    const res = await loadNexusEntities(tenantId);
    setEntities(res.entities);
  }, [tenantId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entities.filter(e => {
      if (filterType !== 'all' && e.entity_type !== filterType) return false;
      if (!q) return true;
      return (
        e.name.toLowerCase().includes(q) ||
        e.entity_code.toLowerCase().includes(q) ||
        (e.official_nit || '').toLowerCase().includes(q) ||
        (e.superhealth_code || '').toLowerCase().includes(q)
      );
    });
  }, [entities, search, filterType]);

  function toggleChannel(ch: NexusChannelProtocol) {
    setForm(prev => ({
      ...prev,
      supported_channels: prev.supported_channels.includes(ch)
        ? prev.supported_channels.filter(c => c !== ch)
        : [...prev.supported_channels, ch],
    }));
  }

  function toggleCapability(cap: NexusCapabilityKey) {
    setForm(prev => ({
      ...prev,
      supported_capabilities: prev.supported_capabilities.includes(cap)
        ? prev.supported_capabilities.filter(c => c !== cap)
        : [...prev.supported_capabilities, cap],
    }));
  }

  async function handleCreateEntity(e: React.FormEvent) {
    e.preventDefault();
    if (!form.entity_code.trim() || !form.name.trim()) return;
    const created = await registerNexusEntity(tenantId, form);
    setEntities(prev => [created, ...prev.filter(item => item.entity_code !== created.entity_code)]);
    setShowModal(false);
    setForm({
      entity_code: '',
      name: '',
      short_name: '',
      entity_type: 'eps',
      official_nit: '',
      superhealth_code: '',
      regime_scope: 'both',
      supported_channels: ['rest'],
      supported_capabilities: ['affiliation.lookup', 'eligibility.validate', 'authorizations.validate'],
    });
    notify({
      type: 'success',
      title: 'Entidad incorporada en Nexus Hub',
      message: `${created.name} quedó disponible dinámicamente sin modificar el frontend.`,
    });
  }

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <span className="text-[11px] font-mono font-bold uppercase text-indigo-600 dark:text-indigo-400">
            Motor 01 · Nexus Hub · Catálogo Institucional Dinámico
          </span>
          <div className="flex items-center gap-2">
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
              Directorio Universal de Instituciones del Sistema de Salud
            </h1>
            <InfoTip
              size="md"
              title="¿Para qué sirve Instituciones (Nexus Hub)?"
              description="Es el catálogo maestro donde registras EPS, ARL, aseguradoras, entidades de gobierno (ADRES) y sistemas HIS externos."
              tips={[
                'Registrar una entidad aquí no requiere programar pantallas nuevas.',
                'Después de registrar la entidad, ve a Integraciones para conectar sus credenciales y elegir capacidades.',
              ]}
            />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Incorpora EPS, IPS, ARL, aseguradoras, entidades públicas, operadores TI y sistemas HIS/ERP mediante metadatos declarativos.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm active:scale-[0.97] transition-[transform,background-color]"
        >
          <Plus className="w-4 h-4" /> Registrar Entidad Institucional
        </button>
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Buscar por nombre, código SuperSalud o NIT..."
            className="form-input pl-9 text-xs"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { key: 'all', label: 'Todas' },
            { key: 'eps', label: 'EPS' },
            { key: 'insurer', label: 'Aseguradoras' },
            { key: 'arl', label: 'ARL' },
            { key: 'government', label: 'Gobierno' },
            { key: 'his_erp', label: 'HIS / ERP' },
          ].map(f => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilterType(f.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                filterType === f.key
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tarjetas de entidades */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(ent => (
          <div
            key={ent.id}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-4"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-mono font-bold text-indigo-600 dark:text-indigo-400">
                      {ent.entity_code}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                      {ent.name}
                    </h3>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-600 dark:text-slate-300 shrink-0">
                  {ENTITY_TYPE_LABELS[ent.entity_type]}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                {ent.superhealth_code && <span>Cód: {ent.superhealth_code}</span>}
                {ent.official_nit && <span>· NIT {ent.official_nit}</span>}
                <span>· Régimen: {ent.regime_scope}</span>
              </div>

              <div className="flex flex-wrap gap-1">
                {ent.supported_channels.map(ch => (
                  <span
                    key={ch}
                    className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-mono font-semibold text-slate-700 dark:text-slate-300 uppercase"
                  >
                    {ch}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-500 tabular-nums">
                <strong>{ent.supported_capabilities.length}</strong> capacidades declaradas
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  ent.operational_status === 'active'
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                    : 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                }`}
              >
                {ent.operational_status === 'active' ? 'Activa' : 'Piloto Habilitable'}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Modal Alta Dinámica de Entidad */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Registrar Nueva Entidad en Nexus Hub
              </h2>
              <button type="button" onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateEntity} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="form-label">Código único (ej. EPS_COMPENSAR)</label>
                  <input
                    required
                    value={form.entity_code}
                    onChange={e => setForm(f => ({ ...f, entity_code: e.target.value }))}
                    placeholder="EPS_COMPENSAR"
                    className="form-input font-mono text-xs uppercase"
                  />
                </div>
                <div>
                  <label className="form-label">Tipo de institución</label>
                  <select
                    value={form.entity_type}
                    onChange={e => setForm(f => ({ ...f, entity_type: e.target.value as NexusEntityType }))}
                    className="form-select text-xs"
                  >
                    {Object.entries(ENTITY_TYPE_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="form-label">Nombre oficial de la entidad</label>
                  <input
                    required
                    value={form.name}
                    onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                    placeholder="Compensar Entidad Promotora de Salud"
                    className="form-input text-xs"
                  />
                </div>
                <div>
                  <label className="form-label">NIT oficial (opcional)</label>
                  <input
                    value={form.official_nit}
                    onChange={e => setForm(f => ({ ...f, official_nit: e.target.value }))}
                    placeholder="860066942-7"
                    className="form-input font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="form-label">Código SuperSalud / Habilitación</label>
                  <input
                    value={form.superhealth_code}
                    onChange={e => setForm(f => ({ ...f, superhealth_code: e.target.value }))}
                    placeholder="EPS008"
                    className="form-input font-mono text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="form-label">Canales técnicos soportados</label>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {(['rest', 'soap', 'hl7_v2', 'fhir_r4', 'rpa_playwright', 'sftp', 'webhook', 'connect_bridge'] as NexusChannelProtocol[]).map(ch => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => toggleChannel(ch)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border ${
                        form.supported_channels.includes(ch)
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {ch}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="form-label">Capacidades iniciales soportadas</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto p-2 rounded-xl border border-slate-200 dark:border-slate-800">
                  {NEXUS_23_CAPABILITIES.map(cap => (
                    <label key={cap.key} className="flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.supported_capabilities.includes(cap.key)}
                        onChange={() => toggleCapability(cap.key)}
                        className="rounded border-slate-300 text-indigo-600"
                      />
                      <span className="truncate">{cap.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                >
                  Incorporar al Catálogo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
