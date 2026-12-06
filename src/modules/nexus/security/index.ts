import { NEXUS_18_ENGINES } from '../core/engineRegistry';

export const NEXUS_SECURITY_ENGINE = NEXUS_18_ENGINES.find(e => e.slug === 'security')!;
export const NEXUS_SECURITY_GUARDRAILS = [
  'Aislamiento estricto por tenant_id y sede mediante políticas PostgreSQL RLS',
  'Referencias secret_ref en Vault; cero credenciales institucionales en texto plano o bundle cliente',
  'Protección SSRF, límites de tasa y prohibición absoluta de evadir CAPTCHAs o MFA institucionales',
] as const;
