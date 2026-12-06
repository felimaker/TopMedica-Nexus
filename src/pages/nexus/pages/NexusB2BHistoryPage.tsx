import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  FileCheck2,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { useNotify } from '../../../contexts/NotificationContext';
import { InfoTip } from '../../../shared/components/InfoTip';
import {
  loadNexusB2BCertificates,
  type NexusB2BConsultationCertificate,
  type NexusB2BServiceChannel,
} from '../../../modules/nexus/services/nexusB2BSubscriptionService';

const CHANNEL_LABELS: Record<NexusB2BServiceChannel, string> = {
  quick_user_lookup: 'Consulta Rápida Usuario',
  single_order_eval: 'Orden Médica 1 a 1',
  eps_group_batch: 'Lote Misma EPS',
  system_api_gateway: 'Conexión Sistema / API',
};

export default function NexusB2BHistoryPage() {
  const { currentTenant, tenants } = useAuth();
  const { notify } = useNotify();
  const tenantId = currentTenant?.id ?? tenants[0]?.id ?? 'standalone-nexus';

  const [certificates] = useState<NexusB2BConsultationCertificate[]>(() =>
    loadNexusB2BCertificates(tenantId),
  );
  const [search, setSearch] = useState('');
  const [channelFilter, setChannelFilter] = useState<string>('all');
  const [selectedCert, setSelectedCert] = useState<NexusB2BConsultationCertificate | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return certificates.filter(c => {
      if (channelFilter !== 'all' && c.serviceChannel !== channelFilter) return false;
      if (!q) return true;
      return (
        c.patientFullName.toLowerCase().includes(q) ||
        c.patientDocumentNumber.toLowerCase().includes(q) ||
        c.payerName.toLowerCase().includes(q) ||
        c.certificateCode.toLowerCase().includes(q) ||
        (c.cupsCode || '').toLowerCase().includes(q)
      );
    });
  }, [certificates, search, channelFilter]);

  function copyJson(cert: NexusB2BConsultationCertificate) {
    void navigator.clipboard.writeText(JSON.stringify(cert.responsePayload, null, 2));
    notify({
      type: 'success',
      title: 'JSON del certificado copiado',
      message: `Certificado ${cert.certificateCode} copiado al portapapeles.`,
    });
  }

  function downloadJson(cert: NexusB2BConsultationCertificate) {
    const blob = new Blob([JSON.stringify(cert.responsePayload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${cert.certificateCode.toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-2">
        <div className="flex items-center gap-2">
          <FileCheck2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Historial de Consultas y Certificados B2B
          </h1>
          <InfoTip
            title="Historial de Consultas B2B"
            description="Aquí quedan respaldadas todas las validaciones realizadas por tu empresa tanto desde el portal web (Validar Usuarios) como desde la conexión de tu sistema (Saludtools / API)."
            tips={[
              'Cada consulta genera un código único de certificado auditable ante facturación o auditoría.',
              'Haz clic en "Ver JSON" en cualquier fila para copiar o descargar el soporte estructurado.',
            ]}
          />
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Respaldo verificable de todas las consultas consumidas en tu suscripción corporativa, listas para soporte de admisión, auditoría o integración.
        </p>
      </div>

      {/* Filtros */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Buscar por documento, paciente, EPS, CUPS o certificado..."
            className="form-input pl-9 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: 'all', label: 'Todos los canales' },
            { key: 'quick_user_lookup', label: 'Consulta Rápida' },
            { key: 'single_order_eval', label: 'Orden 1 a 1' },
            { key: 'eps_group_batch', label: 'Lote EPS' },
            { key: 'system_api_gateway', label: 'Sistema / API' },
          ].map(opt => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setChannelFilter(opt.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                channelFilter === opt.key
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tabla de certificados */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 uppercase text-[10px] tracking-wider">
              <tr>
                <th className="px-4 py-3">Certificado / Fecha</th>
                <th className="px-4 py-3">Usuario Consultado</th>
                <th className="px-4 py-3">Entidad / Cobertura</th>
                <th className="px-4 py-3">Canal de Servicio</th>
                <th className="px-4 py-3">Resultado</th>
                <th className="px-4 py-3 text-right">Soporte JSON</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map(item => (
                <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3">
                    <p className="font-mono font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                      {item.certificateCode}
                    </p>
                    <p className="text-[11px] text-slate-400 tabular-nums">
                      {new Date(item.createdAt).toLocaleString('es-CO')}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900 dark:text-white">{item.patientFullName}</p>
                    <p className="text-[11px] font-mono text-slate-500 tabular-nums">
                      {item.patientDocumentType} {item.patientDocumentNumber}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-800 dark:text-slate-200">{item.payerName}</p>
                    <p className="text-[11px] text-slate-500 truncate max-w-[230px]">
                      {item.cupsCode ? `[${item.cupsCode}] ${item.procedureName || ''}` : item.regimeLabel}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-bold">
                      {CHANNEL_LABELS[item.serviceChannel]}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                        item.verdictStatus === 'approved'
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                          : item.verdictStatus === 'observed'
                          ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                          : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {item.verdictStatus === 'approved' ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : item.verdictStatus === 'observed' ? (
                        <AlertTriangle className="w-3 h-3" />
                      ) : (
                        <XCircle className="w-3 h-3" />
                      )}
                      {item.verdictStatus === 'approved'
                        ? `Válido (${item.scorePct}%)`
                        : item.verdictStatus === 'observed'
                        ? `Con observación (${item.scorePct}%)`
                        : `Alerta glosa (${item.scorePct}%)`}
                    </span>
                    <p className="text-[10px] text-slate-500 mt-1 max-w-[250px] leading-snug">
                      {item.summaryMessage}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedCert(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <Code2 className="w-3.5 h-3.5" /> Ver JSON
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadJson(item)}
                        className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400"
                        title="Descargar JSON"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal visor de JSON del certificado */}
      {selectedCert && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <p className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400">
                  {selectedCert.certificateCode}
                </p>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Certificado JSON de Consulta — {selectedCert.patientFullName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCert(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <pre className="p-4 rounded-xl bg-slate-950 text-emerald-300 text-[11px] font-mono overflow-x-auto max-h-80">
                {JSON.stringify(selectedCert.responsePayload, null, 2)}
              </pre>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => copyJson(selectedCert)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200"
                >
                  <Copy className="w-3.5 h-3.5" /> Copiar JSON
                </button>
                <button
                  type="button"
                  onClick={() => downloadJson(selectedCert)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                >
                  <Download className="w-3.5 h-3.5" /> Descargar .json
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
