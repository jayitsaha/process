import { HiCheck, HiClock, HiExclamation, HiLightningBolt } from 'react-icons/hi';
import { cn } from '../../lib/utils';

const PIPELINE_STEPS = [
  { key: 'upload', label: 'Upload' },
  { key: 'ocr', label: 'OCR Extraction' },
  { key: 'classification', label: 'Document Classification' },
  { key: 'validation', label: 'AI Validation' },
  { key: 'ready', label: 'Ready for Review' },
];

function getStepIcon(stepStatus) {
  switch (stepStatus) {
    case 'completed':
      return <HiCheck className="w-3.5 h-3.5" />;
    case 'processing':
      return <HiLightningBolt className="w-3.5 h-3.5 animate-pulse" />;
    case 'error':
      return <HiExclamation className="w-3.5 h-3.5" />;
    default:
      return <HiClock className="w-3.5 h-3.5" />;
  }
}

function getStepColors(stepStatus) {
  switch (stepStatus) {
    case 'completed':
      return {
        circle: 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400',
        line: 'bg-emerald-500/40',
        label: 'text-emerald-400',
      };
    case 'processing':
      return {
        circle: 'bg-accent-teal/20 border-accent-teal/50 text-accent-teal',
        line: 'bg-dark-600',
        label: 'text-accent-teal',
      };
    case 'error':
      return {
        circle: 'bg-rose-500/20 border-rose-500/50 text-rose-400',
        line: 'bg-dark-600',
        label: 'text-rose-400',
      };
    default:
      return {
        circle: 'bg-dark-700 border-dark-600 text-dark-500',
        line: 'bg-dark-600',
        label: 'text-dark-500',
      };
  }
}

export default function PipelineStatusIndicator({ pipelineStatus = {}, className }) {
  const steps = PIPELINE_STEPS.map((step) => ({
    ...step,
    status: pipelineStatus[step.key] || 'pending',
  }));

  return (
    <div className={cn('flex items-center gap-1', className)}>
      {steps.map((step, index) => {
        const colors = getStepColors(step.status);
        return (
          <div key={step.key} className="flex items-center">
            <div className="flex flex-col items-center gap-1">
              <div
                className={cn(
                  'w-7 h-7 rounded-full border flex items-center justify-center transition-all duration-300',
                  colors.circle
                )}
                title={`${step.label}: ${step.status}`}
              >
                {getStepIcon(step.status)}
              </div>
              <span className={cn('text-[10px] font-medium whitespace-nowrap', colors.label)}>
                {step.label}
              </span>
            </div>
            {index < steps.length - 1 && (
              <div className={cn('w-6 h-0.5 rounded-full mb-4 mx-0.5', colors.line)} />
            )}
          </div>
        );
      })}
    </div>
  );
}

export function PipelineStatusCompact({ status, className }) {
  const statusConfig = {
    intake: { color: 'text-gray-400 bg-gray-500/15', label: 'Queued' },
    ai_processing: { color: 'text-blue-400 bg-blue-500/15', label: 'AI Processing' },
    pending_docs: { color: 'text-amber-400 bg-amber-500/15', label: 'Docs Needed' },
    ready_for_review: { color: 'text-teal-400 bg-teal-500/15', label: 'AI Complete' },
    in_review: { color: 'text-indigo-400 bg-indigo-500/15', label: 'Under Review' },
    query_raised: { color: 'text-yellow-400 bg-yellow-500/15', label: 'Query Raised' },
    approved: { color: 'text-emerald-400 bg-emerald-500/15', label: 'Approved' },
    rejected: { color: 'text-rose-400 bg-rose-500/15', label: 'Rejected' },
  };

  const config = statusConfig[status] || { color: 'text-dark-400 bg-dark-700', label: status };

  return (
    <span className={cn('inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium', config.color, className)}>
      {(status === 'ai_processing') && (
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-400" />
        </span>
      )}
      {config.label}
    </span>
  );
}
