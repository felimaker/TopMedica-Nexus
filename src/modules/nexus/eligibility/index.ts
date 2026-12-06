import { NEXUS_18_ENGINES } from '../core/engineRegistry';

export const NEXUS_ELIGIBILITY_ENGINE = NEXUS_18_ENGINES.find(e => e.slug === 'eligibility')!;
