import { NEXUS_18_ENGINES } from '../core/engineRegistry';
import { loadNexusRevenueFindings } from '../core/nexusStore';

export const NEXUS_REVENUE_ASSURANCE_ENGINE = NEXUS_18_ENGINES.find(e => e.slug === 'revenue-assurance')!;
export { loadNexusRevenueFindings };
