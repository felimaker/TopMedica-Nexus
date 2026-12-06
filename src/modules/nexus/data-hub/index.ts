import { NEXUS_18_ENGINES } from '../core/engineRegistry';
import { loadNexusDataHubRecords } from '../core/nexusStore';

export const NEXUS_DATA_HUB_ENGINE = NEXUS_18_ENGINES.find(e => e.slug === 'data-hub')!;
export { loadNexusDataHubRecords };
