import { DEFAULT_NEXUS_SYNC_CONFIGS, NEXUS_18_ENGINES } from '../core/engineRegistry';
import { loadNexusSyncConfigs, saveNexusSyncConfigs, triggerManualSyncRun } from '../core/nexusStore';

export const NEXUS_SYNC_ENGINE = NEXUS_18_ENGINES.find(e => e.slug === 'sync')!;
export { DEFAULT_NEXUS_SYNC_CONFIGS, loadNexusSyncConfigs, saveNexusSyncConfigs, triggerManualSyncRun };
