import { NEXUS_18_ENGINES } from '../core/engineRegistry';

export const NEXUS_DEVELOPERS_ENGINE = NEXUS_18_ENGINES.find(e => e.slug === 'developers')!;

export const NEXUS_INTERNAL_API_CONTRACT = {
  version: 'nexus.api.v1',
  basePath: '/api/v1/nexus',
  scopes: [
    'nexus:eligibility:read',
    'nexus:orders:read',
    'nexus:authorizations:read',
    'nexus:authorizations:write',
    'nexus:documents:read',
    'nexus:transactions:write',
  ],
} as const;
