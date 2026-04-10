import { useState } from 'react';
import {
  HiChevronDown, HiChevronUp, HiCheck, HiX, HiExclamation,
  HiClock, HiDocumentText, HiChat, HiLightningBolt, HiUser,
  HiUpload, HiArrowRight
} from 'react-icons/hi';
import { cn } from '../../lib/utils';
import { formatDateTime } from '../../lib/formatters';
import Badge from '../ui/Badge';
import Skeleton from '../ui/Skeleton';

const activityIcons = {
  created: HiDocumentText,
  submitted: HiUpload,
  ai_processing: HiLightningBolt,
  ai_complete: HiLightningBolt,
  assigned: HiUser,
  status_change: HiArrowRight,
  comment: HiChat,
  decision: HiCheck,
  approved: HiCheck,
  rejected: HiX,
  query_raised: HiExclamation,
  query_responded: HiChat,
  escalated: HiExclamation,
  document_uploaded: HiUpload,
  default: HiClock,
};

const activityColors = {
  created: 'bg-blue-500/20 text-blue-400',
  submitted: 'bg-teal-500/20 text-teal-400',
  ai_processing: 'bg-violet-500/20 text-violet-400',
  ai_complete: 'bg-violet-500/20 text-violet-400',
  assigned: 'bg-blue-500/20 text-blue-400',
  status_change: 'bg-dark-600 text-dark-300',
  comment: 'bg-dark-600 text-dark-300',
  approved: 'bg-emerald-500/20 text-emerald-400',
  rejected: 'bg-rose-500/20 text-rose-400',
  decision: 'bg-emerald-500/20 text-emerald-400',
  query_raised: 'bg-amber-500/20 text-amber-400',
  query_responded: 'bg-teal-500/20 text-teal-400',
  escalated: 'bg-orange-500/20 text-orange-400',
  document_uploaded: 'bg-blue-500/20 text-blue-400',
  default: 'bg-dark-700 text-dark-400',
};

function TimelineEntry({ activity }) {
  const type = activity.type || activity.action || 'default';
  const Icon = activityIcons[type] || activityIcons.default;
  const colorClass = activityColors[type] || activityColors.default;

  return (
    <div className="flex gap-3 group">
      {/* Icon + line */}
      <div className="flex flex-col items-center">
        <div className={cn('w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0', colorClass)}>
          <Icon className="w-3.5 h-3.5" />
        </div>
        <div className="w-px flex-1 bg-dark-700 group-last:bg-transparent" />
      </div>

      {/* Content */}
      <div className="pb-5 flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm text-dark-200">{activity.description || activity.message || activity.text}</span>
          {activity.user && (
            <span className="text-xs text-dark-500">by {activity.user.name || activity.user}</span>
          )}
        </div>
        {activity.detail && (
          <p className="text-xs text-dark-400 mt-0.5">{activity.detail}</p>
        )}
        <span className="text-[10px] text-dark-600 mt-1 block">
          {formatDateTime(activity.createdAt || activity.timestamp || activity.date)}
        </span>
      </div>
    </div>
  );
}

export default function ActivityTimeline({ activities = [], loading }) {
  const [expanded, setExpanded] = useState(false);

  if (loading) {
    return (
      <div className="space-y-3 p-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="flex gap-3">
            <Skeleton className="w-7 h-7 rounded-full flex-shrink-0" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  const visibleActivities = expanded ? activities : activities.slice(0, 5);

  return (
    <div className="glass p-4">
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between mb-4"
      >
        <h3 className="text-sm font-semibold text-dark-200 uppercase tracking-wider flex items-center gap-2">
          <HiClock className="w-4 h-4 text-dark-400" />
          Activity Timeline
          <Badge variant="default">{activities.length}</Badge>
        </h3>
        {activities.length > 5 && (
          <span className="flex items-center gap-1 text-xs text-dark-400 hover:text-dark-200 transition-colors">
            {expanded ? 'Collapse' : `Show all (${activities.length})`}
            {expanded ? <HiChevronUp className="w-3 h-3" /> : <HiChevronDown className="w-3 h-3" />}
          </span>
        )}
      </button>

      {/* Timeline entries */}
      {visibleActivities.length > 0 ? (
        <div className="space-y-0">
          {visibleActivities.map((activity, i) => (
            <TimelineEntry key={activity._id || activity.id || i} activity={activity} />
          ))}
        </div>
      ) : (
        <p className="text-sm text-dark-500 text-center py-4">No activity yet</p>
      )}
    </div>
  );
}
