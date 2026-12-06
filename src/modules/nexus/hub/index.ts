import { NEXUS_18_ENGINES } from '../core/engineRegistry';
import { loadNexusEntities, registerNexusEntity } from '../core/nexusStore';

export const NEXUS_HUB_ENGINE = NEXUS_18_ENGINES.find(e => e.slug === 'hub')!;
export { loadNexusEntities, registerNexusEntity };
