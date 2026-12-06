import type { User } from '@supabase/supabase-js';
import type { Tenant } from './supabase';
import type { EffectivePermissions, Role } from './permissions';
import { isTenantModuleEnabled } from '../master/config/subscriptionPlans';

export type EcosystemUnitKey = 'app' | 'remote' | 'nexus' | 'lab' | 'account';

export interface UserEcosystemAccess {
  canAccessApp: boolean;
  canAccessRemote: boolean;
  canAccessNexus: boolean;
  canAccessLab: boolean;
  isNexusOnly: boolean;
  allowedApps: EcosystemUnitKey[];
  defaultEntryPath: string;
}

const CLINICAL_APP_MODULES = [
  'patients',
  'schedule',
  'admissions',
  'clinical',
  'results',
  'imaging',
  'control',
  'billing',
  'commercial',
  'settings',
] as const;

/**
 * Determina a qué unidades estratégicas del ecosistema TopMedica tiene acceso el usuario
 * y detecta si se trata de un usuario exclusivo de TopMedica Nexus (para redirigirlo
 * directamente a `/nexus` sin obligarlo a pasar por módulos asistenciales de App).
 */
export function resolveUserEcosystemAccess(params: {
  user: User | null;
  tenants: Tenant[];
  currentTenant: Tenant | null;
  userRoles: Role[];
  effectivePermissions: EffectivePermissions;
  isAdmin: boolean;
  membershipAllowedApps?: string[] | null;
}): UserEcosystemAccess {
  const {
    user,
    tenants,
    currentTenant,
    userRoles,
    effectivePermissions,
    isAdmin,
    membershipAllowedApps,
  } = params;

  if (!user) {
    return {
      canAccessApp: false,
      canAccessRemote: false,
      canAccessNexus: false,
      canAccessLab: false,
      isNexusOnly: false,
      allowedApps: [],
      defaultEntryPath: '/login',
    };
  }

  // 1. Evaluar metadatos explícitos en el usuario o membresía (ej. ['nexus'])
  const metaAppsRaw =
    (Array.isArray(membershipAllowedApps) && membershipAllowedApps.length > 0
      ? membershipAllowedApps
      : null) ??
    (Array.isArray(user.app_metadata?.allowed_apps) ? (user.app_metadata.allowed_apps as string[]) : null) ??
    (Array.isArray(user.user_metadata?.allowed_apps) ? (user.user_metadata.allowed_apps as string[]) : null);

  if (metaAppsRaw && metaAppsRaw.length > 0) {
    const normalized = new Set(metaAppsRaw.map(a => String(a).toLowerCase()));
    const onlyNexus = normalized.has('nexus') && !normalized.has('app');
    if (onlyNexus) {
      return {
        canAccessApp: false,
        canAccessRemote: normalized.has('remote'),
        canAccessNexus: true,
        canAccessLab: normalized.has('lab'),
        isNexusOnly: true,
        allowedApps: [
          'nexus',
          'account',
          ...(normalized.has('remote') ? (['remote'] as const) : []),
          ...(normalized.has('lab') ? (['lab'] as const) : []),
        ],
        defaultEntryPath: '/nexus/dashboard',
      };
    }
  }

  // 2. Evaluar si el rol asignado es exclusivo de Nexus (ej. "Nexus Operador", "Solo Nexus", code "nexus_only")
  const hasRolesLoaded = userRoles.length > 0;
  const allRolesAreNexusScoped =
    hasRolesLoaded &&
    !isAdmin &&
    userRoles.every(r => {
      const code = (r.code || '').toLowerCase();
      const name = (r.name || '').toLowerCase();
      return code.startsWith('nexus') || (name.includes('nexus') && !name.includes('admin global'));
    });

  // 3. Evaluar permisos efectivos RBAC cuando ya cargaron
  const nexusPermRead =
    Boolean(effectivePermissions.nexus?.can_read) || Boolean(effectivePermissions.hub?.can_read);
  const anyAppCorePermRead = CLINICAL_APP_MODULES.some(m => Boolean(effectivePermissions[m]?.can_read));

  const tenant = currentTenant ?? tenants[0] ?? null;
  const tenantNexusOnly = Boolean(
    (tenant as unknown as { module_settings?: { nexus_only?: boolean } } | null)?.module_settings?.nexus_only,
  );

  if (tenantNexusOnly || allRolesAreNexusScoped || (!isAdmin && hasRolesLoaded && nexusPermRead && !anyAppCorePermRead)) {
    return {
      canAccessApp: false,
      canAccessRemote: false,
      canAccessNexus: true,
      canAccessLab: false,
      isNexusOnly: true,
      allowedApps: ['nexus', 'account'],
      defaultEntryPath: '/nexus/dashboard',
    };
  }

  const remoteEnabledOnTenant = tenant ? isTenantModuleEnabled(tenant, 'remote') : true;
  const nexusEnabledOnTenant = tenant ? isTenantModuleEnabled(tenant, 'nexus') : true;
  const labEnabledOnTenant = tenant ? isTenantModuleEnabled(tenant, 'lab') : true;

  const canAccessRemote =
    tenants.length === 0 || isAdmin || Boolean(effectivePermissions.remote?.can_read) || remoteEnabledOnTenant;
  const canAccessNexus =
    tenants.length === 0 || isAdmin || nexusPermRead || nexusEnabledOnTenant;
  const canAccessLab =
    tenants.length === 0 || isAdmin || Boolean(effectivePermissions.lab?.can_read) || labEnabledOnTenant;

  const allowedApps: EcosystemUnitKey[] = ['app', 'account'];
  if (canAccessRemote) allowedApps.push('remote');
  if (canAccessNexus) allowedApps.push('nexus');
  if (canAccessLab) allowedApps.push('lab');

  return {
    canAccessApp: true,
    canAccessRemote,
    canAccessNexus,
    canAccessLab,
    isNexusOnly: false,
    allowedApps,
    defaultEntryPath: '/select',
  };
}
