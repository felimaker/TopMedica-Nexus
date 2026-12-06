import { supabase } from '../../lib/supabase';

export type BillingModelKey =
  | 'monthly_fixed'
  | 'annual_fixed'
  | 'per_study'
  | 'percentage_billing'
  | 'hybrid';

export interface AppModuleDef {
  key: string;
  label: string;
  desc: string;
  addon_monthly_fee?: number;
}

export const SALES_WHATSAPP_NUMBER = '14695596166';
export const SALES_WHATSAPP_DISPLAY = '+1 469 559 6166';

export const APP_MODULES: AppModuleDef[] = [
  { key: 'patients', label: 'Pacientes e Historia', desc: 'Directorio de pacientes, antecedentes y portal', addon_monthly_fee: 0 },
  { key: 'admissions', label: 'Asistencial (Admisiones y Sala)', desc: 'Admisiones, sala de espera, triage e ingresos activos', addon_monthly_fee: 0 },
  { key: 'results', label: 'Resultados Clínicos PDF', desc: 'Tablero, plantillas, firma digital e informe HTML/PDF', addon_monthly_fee: 0 },
  { key: 'imaging', label: 'Centro de Imágenes (PACS / DICOM)', desc: 'Worklist, Orthanc por tenant, visor Cornerstone3D y conciliación', addon_monthly_fee: 140000 },
  { key: 'hub', label: 'TopMedica Hub (Connect & Motores)', desc: 'Gateways locales, iPacks, Bridges tm.bridge.v1 y equipos biomédicos', addon_monthly_fee: 95000 },
  { key: 'remote', label: 'TopMedica Remote (Escritorio Remoto & IT)', desc: 'Aplicación unificada TopMedicaRemote-Setup-x64.exe, administración de dispositivos, sesiones simultáneas y soporte seguro', addon_monthly_fee: 85000 },
  { key: 'nexus', label: 'TopMedica Nexus (Interoperabilidad)', desc: 'Hub institucional EPS/ARL/aseguradoras, órdenes, autorizaciones y sincronización anticipada', addon_monthly_fee: 120000 },
  { key: 'lab', label: 'TopMedica Lab (I+D Científico)', desc: 'Predict, Digital Heart 3D y Heart Age con gobernanza científica', addon_monthly_fee: 0 },
  { key: 'billing', label: 'Facturación y Cartera', desc: 'Cola financiera, producción, facturas, glosas y conglomerados', addon_monthly_fee: 70000 },
  { key: 'control', label: 'Control de Jornada', desc: 'Turnos, apertura, pendientes y cierre diario', addon_monthly_fee: 40000 },
  { key: 'schedule', label: 'Agendamiento', desc: 'Agenda médica, cupos por especialista y reprogramación', addon_monthly_fee: 70000 },
  { key: 'commercial', label: 'Comercial y Convenios', desc: 'Clientes, convenios, negocios, tarifas y servicios', addon_monthly_fee: 65000 },
  { key: 'rips', label: 'RIPS (Res. 2275)', desc: 'Generación, validación y descarga JSON RIPS', addon_monthly_fee: 90000 },
  { key: 'chat', label: 'Chat Interno y WhatsApp/SMS', desc: 'Chat en vivo entre equipo médico, dock lateral y mensajería a pacientes', addon_monthly_fee: 55000 },
  { key: 'reports', label: 'Reportes Generales', desc: 'Indicadores ejecutivos y exportación CSV', addon_monthly_fee: 45000 },
  { key: 'devices', label: 'Dispositivos e Inventario', desc: 'Equipos médicos, traslados y documentos', addon_monthly_fee: 65000 },
  { key: 'audit', label: 'Depurador / Auditoría', desc: 'Consolidación de archivos Excel y reglas de limpieza', addon_monthly_fee: 60000 },
];

export const BILLING_MODELS: Array<{ value: BillingModelKey; label: string; desc: string }> = [
  { value: 'monthly_fixed', label: 'Mensual fijo', desc: 'Cuota fija mensual por entidad / clínica' },
  { value: 'annual_fixed', label: 'Anual fijo', desc: 'Pago anual anticipado con descuento' },
  { value: 'per_study', label: 'Por estudio / atención', desc: 'Cobro variable por cada estudio o admisión' },
  { value: 'percentage_billing', label: '% sobre facturación (Hospital Integrado)', desc: 'Comisión porcentual sobre lo facturado en el hospital' },
  { value: 'hybrid', label: 'Híbrido (Base + por estudio)', desc: 'Cargo básico mensual más tarifa por estudio' },
];

export interface SubscriptionPlanConfig {
  code: string;
  name: string;
  description: string;
  badge?: string;
  recommended?: boolean;
  billing_model: BillingModelKey;
  base_amount: number;
  setup_fee: number;
  extra_user_fee: number;
  ai_included_credits: number;
  ai_extra_unit_fee: number;
  annual_discount_pct: number;
  per_study_fee: number;
  percentage_fee: number;
  max_branches: number;
  max_users: number;
  enabled_modules: Record<string, boolean>;
  is_active: boolean;
}

const allModules = (overrides: Record<string, boolean> = {}): Record<string, boolean> => {
  const base: Record<string, boolean> = {};
  for (const m of APP_MODULES) base[m.key] = true;
  return { ...base, ...overrides };
};

export const DEFAULT_SUBSCRIPTION_PLANS: SubscriptionPlanConfig[] = [
  {
    code: 'mvp_free',
    name: 'Plan 1 · MVP Gratis (Semilla)',
    description: 'Ideal para iniciar sin costo: Admisión, Resultados PDF y Facturación básica.',
    badge: 'Gratis para empezar',
    recommended: false,
    billing_model: 'monthly_fixed',
    base_amount: 0,
    setup_fee: 0,
    extra_user_fee: 0,
    ai_included_credits: 10,
    ai_extra_unit_fee: 1200,
    annual_discount_pct: 0,
    per_study_fee: 0,
    percentage_fee: 0,
    max_branches: 1,
    max_users: 2,
    enabled_modules: allModules({
      nexus: false,
      schedule: false,
      commercial: false,
      rips: false,
      chat: false,
      reports: false,
      devices: false,
      audit: false,
    }),
    is_active: true,
  },
  {
    code: 'pyme',
    name: 'Plan 2 · Clínica Pyme (Sede Única)',
    description: 'Operación completa para IPS y centros de 1 sede con Agenda, RIPS y WhatsApp.',
    badge: 'Más popular',
    recommended: true,
    billing_model: 'monthly_fixed',
    base_amount: 450000,
    setup_fee: 550000,
    extra_user_fee: 35000,
    ai_included_credits: 150,
    ai_extra_unit_fee: 900,
    annual_discount_pct: 10,
    per_study_fee: 0,
    percentage_fee: 0,
    max_branches: 1,
    max_users: 8,
    enabled_modules: allModules({
      devices: false,
      audit: false,
    }),
    is_active: true,
  },
  {
    code: 'enterprise',
    name: 'Plan 3 · Enterprise Total (Multisede)',
    description: 'Suite completa multisede, Conglomerados Hospitalarios, Dispositivos y Auditoría.',
    badge: 'Escala total',
    recommended: false,
    billing_model: 'hybrid',
    base_amount: 1350000,
    setup_fee: 1800000,
    extra_user_fee: 30000,
    ai_included_credits: 500,
    ai_extra_unit_fee: 600,
    annual_discount_pct: 10,
    per_study_fee: 0,
    percentage_fee: 0,
    max_branches: 20,
    max_users: 25,
    enabled_modules: allModules(),
    is_active: true,
  },
];

const STORAGE_KEY = 'itopmedica_subscription_plans_v2';

export function loadSubscriptionPlans(): SubscriptionPlanConfig[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SUBSCRIPTION_PLANS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((p, idx) => ({
        ...DEFAULT_SUBSCRIPTION_PLANS[Math.min(idx, DEFAULT_SUBSCRIPTION_PLANS.length - 1)],
        ...p,
      }));
    }
  } catch {
    // ignore
  }
  return DEFAULT_SUBSCRIPTION_PLANS;
}

export async function fetchSubscriptionPlansFromDb(): Promise<SubscriptionPlanConfig[]> {
  try {
    const { data, error } = await supabase
      .from('platform_subscription_plans')
      .select('*')
      .order('base_amount', { ascending: true });
    if (!error && Array.isArray(data) && data.length > 0) {
      const mapped = data.map((row: Record<string, unknown>) => ({
        code: String(row.code ?? ''),
        name: String(row.name ?? ''),
        description: String(row.description ?? ''),
        badge: typeof row.badge === 'string' ? row.badge : undefined,
        recommended: Boolean(row.recommended),
        billing_model: (row.billing_model ?? 'monthly_fixed') as BillingModelKey,
        base_amount: Number(row.base_amount ?? 0),
        setup_fee: Number(row.setup_fee ?? 0),
        extra_user_fee: Number(row.extra_user_fee ?? 0),
        ai_included_credits: Number(row.ai_included_credits ?? 0),
        ai_extra_unit_fee: Number(row.ai_extra_unit_fee ?? 0),
        annual_discount_pct: Number(row.annual_discount_pct ?? 0),
        per_study_fee: Number(row.per_study_fee ?? 0),
        percentage_fee: Number(row.percentage_fee ?? 0),
        max_branches: Number(row.max_branches ?? 1),
        max_users: Number(row.max_users ?? 5),
        enabled_modules: (row.enabled_modules as Record<string, boolean> | null) ?? allModules(),
        is_active: row.is_active !== false,
      })) as SubscriptionPlanConfig[];
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(mapped));
      } catch {
        // ignore cache error
      }
      return mapped;
    }
  } catch {
    // fallback al cache local
  }
  return loadSubscriptionPlans();
}

export async function saveSubscriptionPlansToDb(plans: SubscriptionPlanConfig[]): Promise<void> {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(plans));
  } catch {
    // ignore
  }
  const rows = plans.map(p => ({
    code: p.code,
    name: p.name,
    description: p.description,
    badge: p.badge ?? null,
    recommended: Boolean(p.recommended),
    billing_model: p.billing_model,
    base_amount: p.base_amount,
    setup_fee: p.setup_fee,
    extra_user_fee: p.extra_user_fee,
    ai_included_credits: p.ai_included_credits,
    ai_extra_unit_fee: p.ai_extra_unit_fee,
    annual_discount_pct: p.annual_discount_pct,
    per_study_fee: p.per_study_fee,
    percentage_fee: p.percentage_fee,
    max_branches: p.max_branches,
    max_users: p.max_users,
    enabled_modules: p.enabled_modules,
    is_active: p.is_active,
    updated_at: new Date().toISOString(),
  }));
  await supabase.from('platform_subscription_plans').upsert(rows, { onConflict: 'code' });
}

export function saveSubscriptionPlans(plans: SubscriptionPlanConfig[]): void {
  void saveSubscriptionPlansToDb(plans);
}

export function isTenantModuleEnabled(tenant: unknown, moduleKey?: string): boolean {
  if (!moduleKey || !tenant || typeof tenant !== 'object') return true;
  const settings = (tenant as { module_settings?: { enabled_modules?: Record<string, boolean> } })
    .module_settings;
  const enabledMap = settings?.enabled_modules;
  if (!enabledMap) return true;
  return enabledMap[moduleKey] !== false;
}
