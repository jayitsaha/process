import { useNavigate } from 'react-router-dom';
import { HiArrowLeft } from 'react-icons/hi';
import Badge from '../ui/Badge';
import StatusBadge from '../ui/StatusBadge';
import Button from '../ui/Button';
import SLACountdown from './SLACountdown';
import { PHASE_LABELS } from '../../lib/constants';

export default function ClaimReviewHeader({ claim }) {
  const navigate = useNavigate();

  if (!claim) return null;

  const phaseBadgeVariant = claim.phase === 'pre_auth' ? 'violet' : 'blue';

  return (
    <div className="glass-heavy px-6 py-4 flex items-center gap-4 flex-wrap">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => navigate(-1)}
        className="flex-shrink-0"
      >
        <HiArrowLeft className="w-5 h-5" />
      </Button>

      <div className="flex items-center gap-3 flex-wrap flex-1 min-w-0">
        {/* Claim Number */}
        <h1 className="text-lg font-bold text-dark-100 font-mono">
          {claim.claimNumber || 'N/A'}
        </h1>

        {/* Phase */}
        <Badge variant={phaseBadgeVariant}>
          {PHASE_LABELS[claim.phase] || claim.phase}
        </Badge>

        {/* Status */}
        <StatusBadge status={claim.status} />

        {/* Divider */}
        <div className="w-px h-6 bg-dark-600 hidden sm:block" />

        {/* Meta info */}
        <div className="flex items-center gap-4 text-sm text-dark-400 flex-wrap">
          {claim.insurer?.name && (
            <span>
              <span className="text-dark-500">Insurer:</span>{' '}
              <span className="text-dark-200">{claim.insurer.name}</span>
            </span>
          )}
          {claim.hospital?.name && (
            <span>
              <span className="text-dark-500">Hospital:</span>{' '}
              <span className="text-dark-200">{claim.hospital.name}</span>
            </span>
          )}
          {claim.patient?.name && (
            <span>
              <span className="text-dark-500">Patient:</span>{' '}
              <span className="text-dark-200">{claim.patient.name}</span>
            </span>
          )}
          {claim.policyNumber && (
            <span>
              <span className="text-dark-500">Policy:</span>{' '}
              <span className="text-dark-200 font-mono">{claim.policyNumber}</span>
            </span>
          )}
        </div>
      </div>

      {/* SLA Timer for pre-auth */}
      {claim.phase === 'pre_auth' && claim.slaDeadline && (
        <SLACountdown deadline={claim.slaDeadline} />
      )}
    </div>
  );
}
