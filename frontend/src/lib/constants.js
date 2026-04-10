export const ROLES = {
  INSURER_ADMIN: 'insurer_admin',
  TPA_INTAKE: 'tpa_intake',
  TPA_PROCESSOR: 'tpa_processor',
  TPA_MANAGER: 'tpa_manager',
};

export const CLAIM_STATUSES = {
  INTAKE: 'intake',
  AI_PROCESSING: 'ai_processing',
  PENDING_DOCS: 'pending_docs',
  READY_FOR_REVIEW: 'ready_for_review',
  IN_REVIEW: 'in_review',
  QUERY_RAISED: 'query_raised',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  ESCALATED: 'escalated',
  PRE_AUTH_APPROVED: 'pre_auth_approved',
  SETTLED: 'settled',
};

export const CLAIM_PHASES = {
  PRE_AUTH: 'pre_auth',
  FINAL_CLAIM: 'final_claim',
};

export const STATUS_COLORS = {
  intake: { bg: 'bg-gray-500/20', text: 'text-gray-400', label: 'Intake' },
  ai_processing: { bg: 'bg-blue-500/20', text: 'text-blue-400', label: 'AI Processing' },
  pending_docs: { bg: 'bg-amber-500/20', text: 'text-amber-400', label: 'Pending Docs' },
  ready_for_review: { bg: 'bg-teal-500/20', text: 'text-teal-400', label: 'Ready for Review' },
  in_review: { bg: 'bg-indigo-500/20', text: 'text-indigo-400', label: 'In Review' },
  query_raised: { bg: 'bg-yellow-500/20', text: 'text-yellow-400', label: 'Query Raised' },
  approved: { bg: 'bg-emerald-500/20', text: 'text-emerald-400', label: 'Approved' },
  rejected: { bg: 'bg-rose-500/20', text: 'text-rose-400', label: 'Rejected' },
  escalated: { bg: 'bg-orange-500/20', text: 'text-orange-400', label: 'Escalated' },
  pre_auth_approved: { bg: 'bg-green-500/20', text: 'text-green-400', label: 'Pre-Auth Approved' },
  settled: { bg: 'bg-emerald-600/20', text: 'text-emerald-300', label: 'Settled' },
};

export const PHASE_LABELS = {
  pre_auth: 'Pre-Auth',
  final_claim: 'Final Claim',
};
