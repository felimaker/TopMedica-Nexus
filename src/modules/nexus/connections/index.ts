import { NEXUS_18_ENGINES } from '../core/engineRegistry';
import { createNexusConnection, loadNexusConnections, saveNexusConnections } from '../core/nexusStore';

export const NEXUS_CONNECTIONS_ENGINE = NEXUS_18_ENGINES.find(e => e.slug === 'connections')!;
export { createNexusConnection, loadNexusConnections, saveNexusConnections };
