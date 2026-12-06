import { NEXUS_18_ENGINES } from '../core/engineRegistry';
import { loadPlatformReuseSummary, type ReuseConnectSummary } from '../core/nexusStore';

export const NEXUS_CONTRACTS_ENGINE = NEXUS_18_ENGINES.find(e => e.slug === 'contracts')!;
export { loadPlatformReuseSummary, type ReuseConnectSummary };
