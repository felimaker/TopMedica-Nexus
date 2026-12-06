import { supabase } from './supabase';

export type KnownPermissionModule =
  | 'patients'
  | 'schedule'
  | 'admissions'
  | 'clinical'
  | 'results'
  | 'imaging'
  | 'control'
  | 'devices'
  | 'supplies'
  | 'billing'
  | 'rips'
  | 'commercial'
  | 'reports'
  | 'audit'
  | 'hub'
  | 'remote'
  | 'nexus'
  | 'lab'
  | 'chat'
  | 'settings';

export type PermissionModule = KnownPermissionModule | (string & {});

export type PermissionAction = 'create' | 'read' | 'edit' | 'delete';

export type ResourceScope = 'tenant' | 'branch' | 'own' | 'none';

export interface PlatformModule {
  code: string;
  name: string;
  category: string;
  description: string | null;
  supports_abac_scope: boolean;
  sort_order: number;
  is_active: boolean;
}

export interface EffectiveModulePermission {
  can_create: boolean;
  can_read: boolean;
  can_edit: boolean;
  can_delete: boolean;
  scope: ResourceScope;
}

export type EffectivePermissions = Record<string, EffectiveModulePermission>;

export interface Role {
  id: string;
  tenant_id: string;
  name: string;
  code?: string | null;
  description: string | null;
  parent_role_id: string | null;
  is_system_role: boolean;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

export const FALLBACK_PLATFORM_MODULES: PlatformModule[] = [
  { code: 'patients',   name: 'Pacientes',              category: 'Asistencial', description: 'Directorio, historia y datos demográficos de pacientes', supports_abac_scope: true,  sort_order: 10,  is_active: true },
  { code: 'schedule',   name: 'Agendamiento',           category: 'Asistencial', description: 'Agenda, registro de citas y configuración de apertura', supports_abac_scope: true,  sort_order: 20,  is_active: true },
  { code: 'admissions', name: 'Admisiones',             category: 'Asistencial', description: 'Ingresos, sala de espera, estudios y consentimientos', supports_abac_scope: true,  sort_order: 30,  is_active: true },
  { code: 'clinical',   name: 'Atención Clínica',       category: 'Clínico',     description: 'Historia clínica, evoluciones y hallazgos médicos', supports_abac_scope: true,  sort_order: 40,  is_active: true },
  { code: 'results',    name: 'Resultados y Estudios',  category: 'Clínico',     description: 'Tablero de estudios, plantillas, reglas IA y firma', supports_abac_scope: true,  sort_order: 50,  is_active: true },
  { code: 'imaging',    name: 'Centro de Imágenes',     category: 'Clínico',     description: 'Worklist, explorador DICOM, conciliación y visor médico', supports_abac_scope: true,  sort_order: 55,  is_active: true },
  { code: 'hub',        name: 'TopMedica Hub',          category: 'Integración', description: 'Nodos DICOM, Gateways, HL7, FHIR, Storage y monitor', supports_abac_scope: true,  sort_order: 58,  is_active: true },
  { code: 'nexus',      name: 'TopMedica Nexus',        category: 'Integración', description: 'Interoperabilidad institucional EPS, IPS, ARL, aseguradoras, órdenes y autorizaciones', supports_abac_scope: true, sort_order: 59, is_active: true },
  { code: 'control',    name: 'Control de Jornada',     category: 'Control',     description: 'Jornada médico-apoyo, apertura, cierre e historial', supports_abac_scope: true,  sort_order: 60,  is_active: true },
  { code: 'devices',    name: 'Dispositivos',           category: 'Entidad',     description: 'Inventario por sede, hoja de vida INVIMA y traslados', supports_abac_scope: true,  sort_order: 70,  is_active: true },
  { code: 'supplies',   name: 'Insumos',                category: 'Entidad',     description: 'Inventario de insumos, movimientos y costeo por procedimiento', supports_abac_scope: true, sort_order: 75, is_active: true },
  { code: 'billing',    name: 'Facturación',            category: 'Facturación', description: 'Cola financiera, facturas, conglomerados, cartera y glosas', supports_abac_scope: true,  sort_order: 80,  is_active: true },
  { code: 'rips',       name: 'RIPS',                   category: 'Facturación', description: 'Generación y validación de archivos RIPS JSON', supports_abac_scope: true,  sort_order: 90,  is_active: true },
  { code: 'commercial', name: 'Comercial',              category: 'Comercial',   description: 'Clientes, convenios, negocios, servicios y proveedores', supports_abac_scope: true,  sort_order: 95,  is_active: true },
  { code: 'reports',    name: 'Reportes',               category: 'Reportes',    description: 'Indicadores operativos, asistenciales y financieros', supports_abac_scope: true,  sort_order: 100, is_active: true },
  { code: 'chat',       name: 'WhatsApp y Comunicación',category: 'Comunicación',description: 'Chats en vivo de WhatsApp, chat interno y mensajería SMS', supports_abac_scope: false, sort_order: 105, is_active: true },
  { code: 'audit',      name: 'Depurador',              category: 'Depurador',   description: 'Motor independiente de packs, depuración y limpieza de datos RIPS', supports_abac_scope: true,  sort_order: 110, is_active: true },
  { code: 'lab',        name: 'TopMedica Lab',          category: 'Investigación', description: 'Investigación científica, modelos predictivos y gemelo digital cardiovascular', supports_abac_scope: false, sort_order: 115, is_active: true },
  { code: 'settings',   name: 'Entidad y Configuración',category: 'Entidad',     description: 'Entidad, parámetros, sucursales, comercial, usuarios y roles', supports_abac_scope: false, sort_order: 120, is_active: true },
];

const DEFAULT_MODULE_PERMISSION: EffectiveModulePermission = {
  can_create: false,
  can_read: false,
  can_edit: false,
  can_delete: false,
  scope: 'none',
};

/** Carga el registro global de módulos activos desde platform_modules */
export async function fetchPlatformModules(): Promise<PlatformModule[]> {
  const { data, error } = await supabase
    .from('platform_modules')
    .select('code, name, category, description, supports_abac_scope, sort_order, is_active')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  if (error || !Array.isArray(data) || data.length === 0) {
    return FALLBACK_PLATFORM_MODULES;
  }
  return data as PlatformModule[];
}

/** Carga los permisos efectivos unificados (RBAC jerárquico + ABAC) del usuario en el tenant */
export async function loadEffectivePermissions(
  _userId: string,
  tenantId: string,
): Promise<EffectivePermissions> {
  const effective: EffectivePermissions = {};
  for (const mod of FALLBACK_PLATFORM_MODULES) {
    effective[mod.code] = { ...DEFAULT_MODULE_PERMISSION };
  }

  const { data, error } = await supabase.rpc('get_all_effective_permissions', {
    p_tenant_id: tenantId,
  });

  if (error || !Array.isArray(data)) {
    return effective;
  }

  for (const row of data as Array<{
    module: string;
    can_create: boolean;
    can_read: boolean;
    can_edit: boolean;
    can_delete: boolean;
    scope: string;
  }>) {
    if (!row.module) continue;
    const validScope: ResourceScope =
      row.scope === 'tenant' || row.scope === 'branch' || row.scope === 'own' || row.scope === 'none'
        ? row.scope
        : 'none';
    effective[row.module] = {
      can_create: Boolean(row.can_create),
      can_read: Boolean(row.can_read),
      can_edit: Boolean(row.can_edit),
      can_delete: Boolean(row.can_delete),
      scope: validScope,
    };
  }

  return effective;
}

/** Carga los roles dinámicos asignados al usuario en un tenant desde user_roles */
export async function loadUserRoles(userId: string, tenantId: string): Promise<Role[]> {
  const { data, error } = await supabase
    .from('user_roles')
    .select('role_id, roles(*)')
    .eq('user_id', userId)
    .eq('tenant_id', tenantId);

  if (error || !Array.isArray(data)) return [];
  return data
    .map(row => (row as unknown as { roles?: Role | null }).roles)
    .filter((r): r is Role => Boolean(r && r.is_active));
}

export function getModulePermission(
  perms: EffectivePermissions,
  module: PermissionModule,
): EffectiveModulePermission {
  return perms[module] ?? DEFAULT_MODULE_PERMISSION;
}

export function canDoAction(
  perms: EffectivePermissions,
  module: PermissionModule,
  action: PermissionAction,
): boolean {
  const mod = getModulePermission(perms, module);
  switch (action) {
    case 'create': return mod.can_create;
    case 'read':   return mod.can_read;
    case 'edit':   return mod.can_edit;
    case 'delete': return mod.can_delete;
    default:       return false;
  }
}

export function getResourceScope(
  perms: EffectivePermissions,
  module: PermissionModule,
): ResourceScope {
  return perms[module]?.scope ?? 'none';
}

export function canReadModule(perms: EffectivePermissions, module: PermissionModule): boolean {
  return canDoAction(perms, module, 'read');
}
