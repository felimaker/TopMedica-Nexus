import { NEXUS_18_ENGINES } from '../core/engineRegistry';

export const NEXUS_ORDERS_ENGINE = NEXUS_18_ENGINES.find(e => e.slug === 'orders')!;
export const NEXUS_AUTHORIZATIONS_ENGINE = NEXUS_18_ENGINES.find(e => e.slug === 'authorizations')!;
