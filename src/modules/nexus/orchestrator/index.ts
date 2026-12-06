import { NEXUS_18_ENGINES } from '../core/engineRegistry';
import { executeNexusOrchestratedOperation, loadNexusOperations } from '../core/nexusStore';

export const NEXUS_ORCHESTRATOR_ENGINE = NEXUS_18_ENGINES.find(e => e.slug === 'orchestrator')!;
export { executeNexusOrchestratedOperation, loadNexusOperations };
