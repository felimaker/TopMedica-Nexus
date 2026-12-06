import { NEXUS_18_ENGINES } from '../core/engineRegistry';

export const NEXUS_TRANSACTIONS_ENGINE = NEXUS_18_ENGINES.find(e => e.slug === 'transactions')!;
