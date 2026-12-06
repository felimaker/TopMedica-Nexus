import { NEXUS_18_ENGINES } from '../core/engineRegistry';
import {
  evaluateNexusChecklist,
  loadNexusAuditRecords,
  loadNexusPolicies,
  saveNexusAuditRecords,
  saveNexusPolicies,
} from '../services/nexusTransversalService';

export const NEXUS_AUTHORIZATIONS_ENGINE = NEXUS_18_ENGINES.find(e => e.slug === 'authorizations')!;
export {
  evaluateNexusChecklist,
  loadNexusAuditRecords,
  loadNexusPolicies,
  saveNexusAuditRecords,
  saveNexusPolicies,
};
