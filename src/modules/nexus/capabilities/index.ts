import { NEXUS_18_ENGINES, NEXUS_23_CAPABILITIES } from '../core/engineRegistry';
import type { NexusCapabilityKey, NexusTenantConnection } from '../core/types';

export const NEXUS_CAPABILITIES_ENGINE = NEXUS_18_ENGINES.find(e => e.slug === 'capabilities')!;
export { NEXUS_23_CAPABILITIES };

export function evaluateEffectiveCapability(
  connection: NexusTenantConnection,
  capabilityKey: NexusCapabilityKey,
  licenseAuthorized = true,
): { available: boolean; reason: string } {
  if (!licenseAuthorized) {
    return { available: false, reason: 'No incluida en el licenciamiento actual del tenant' };
  }
  if (connection.status === 'paused' || connection.status === 'auth_error') {
    return { available: false, reason: `Conexión en estado ${connection.status}` };
  }
  if (connection.circuit_breaker_state === 'open') {
    return { available: false, reason: 'Circuit breaker abierto temporalmente por fallas técnicas' };
  }
  if (!connection.enabled_capabilities.includes(capabilityKey)) {
    return { available: false, reason: 'No soportada o deshabilitada en este conector institucional' };
  }
  return { available: true, reason: 'Disponible y verificada' };
}
