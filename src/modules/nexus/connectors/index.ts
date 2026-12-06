import { NEXUS_18_ENGINES } from '../core/engineRegistry';
import type { NexusCapabilityKey, NexusChannelProtocol } from '../core/types';

export const NEXUS_CONNECTORS_ENGINE = NEXUS_18_ENGINES.find(e => e.slug === 'connectors')!;

/**
 * Contrato estándar obligatorio para cualquier adaptador institucional de Nexus Connectors
 * (ejecutado exclusivamente en Edge Functions / Workers autorizados, nunca con secretos en el cliente).
 */
export interface NexusUniversalConnectorContract {
  readonly connectorCode: string;
  readonly version: string;
  readonly protocol: NexusChannelProtocol;
  authenticate(secretRef: string): Promise<{ authenticated: boolean; expiresAt?: string }>;
  healthCheck(): Promise<{ healthy: boolean; latencyMs: number; detail?: string }>;
  getCapabilities(): NexusCapabilityKey[];
  execute(capability: NexusCapabilityKey, payload: Record<string, unknown>, idempotencyKey: string): Promise<Record<string, unknown>>;
  synchronize(cursorToken: string | null, windowDays: number): Promise<{ items: Record<string, unknown>[]; nextCursor: string | null }>;
  normalize(rawResponse: Record<string, unknown>): Record<string, unknown>;
}
