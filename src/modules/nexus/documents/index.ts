import { NEXUS_18_ENGINES } from '../core/engineRegistry';

export const NEXUS_DOCUMENTS_ENGINE = NEXUS_18_ENGINES.find(e => e.slug === 'documents')!;

export interface NexusDocumentDescriptor {
  id: string;
  category: 'authorization_pdf' | 'medical_order_pdf' | 'eligibility_certificate' | 'filing_receipt' | 'glosa_response_support';
  fileName: string;
  storageBucket: string;
  checksumSha256: string;
  verificationStatus: 'verified' | 'pending_review' | 'mismatch';
}
