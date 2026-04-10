import { useState } from 'react';
import { HiCheck, HiX, HiExclamation, HiQuestionMarkCircle, HiArrowUp, HiChat } from 'react-icons/hi';
import Button from '../ui/Button';
import { cn } from '../../lib/utils';

export default function ActionBar({ claim, onApprove, onAdjust, onReject, onQuery, onEscalate, onComment, loading }) {
  const [comment, setComment] = useState('');
  const [showComment, setShowComment] = useState(false);

  const handleComment = () => {
    if (!comment.trim()) return;
    onComment?.(comment.trim());
    setComment('');
    setShowComment(false);
  };

  const isReadOnly = ['approved', 'rejected', 'settled'].includes(claim?.status);

  if (isReadOnly) {
    return (
      <div className="fixed bottom-0 left-0 right-0 z-30 backdrop-blur-xl bg-dark-950/80 border-t border-white/[0.04] shadow-[0_-4px_20px_rgba(0,0,0,0.3)] px-6 py-3">
        <div className="max-w-screen-2xl mx-auto flex items-center justify-center">
          <span className="text-sm text-dark-500">
            This claim has been {claim?.status}. No further actions available.
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 z-30 backdrop-blur-xl bg-dark-950/80 border-t border-white/[0.04] shadow-[0_-4px_20px_rgba(0,0,0,0.3)]">
      <div className="max-w-screen-2xl mx-auto px-6 py-3">
        {/* Comment textarea (expandable) */}
        {showComment && (
          <div className="mb-3 flex gap-3 animate-slide-up">
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Add a comment or internal note..."
              rows={2}
              className="flex-1 px-4 py-2.5 bg-dark-800 border border-dark-600 rounded-lg text-sm text-dark-100 placeholder-dark-500 focus:outline-none focus:border-accent-teal focus:ring-1 focus:ring-accent-teal resize-none"
            />
            <div className="flex flex-col gap-1">
              <Button variant="primary" size="sm" onClick={handleComment} disabled={!comment.trim()}>
                Send
              </Button>
              <Button variant="ghost" size="sm" onClick={() => { setShowComment(false); setComment(''); }}>
                Cancel
              </Button>
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* Left: Comment toggle */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowComment(!showComment)}
            className={cn(showComment && 'text-accent-teal')}
          >
            <HiChat className="w-4 h-4" />
            Comment
          </Button>

          <div className="flex-1" />

          {/* Right: Action buttons */}
          <Button
            variant="warning"
            size="sm"
            onClick={onQuery}
            disabled={loading}
          >
            <HiQuestionMarkCircle className="w-4 h-4" />
            Raise Query
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={onEscalate}
            disabled={loading}
            className="border-orange-500/30 text-orange-400 hover:bg-orange-500/10"
          >
            <HiArrowUp className="w-4 h-4" />
            Escalate
          </Button>

          <Button
            variant="danger"
            size="sm"
            onClick={onReject}
            disabled={loading}
          >
            <HiX className="w-4 h-4" />
            Reject
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={onAdjust}
            disabled={loading}
            className="bg-blue-600/20 text-blue-400 border-blue-500/30 hover:bg-blue-500/20"
          >
            <HiCheck className="w-4 h-4" />
            Adjust & Approve
          </Button>

          <Button
            variant="success"
            size="md"
            onClick={onApprove}
            disabled={loading}
          >
            <HiCheck className="w-4 h-4" />
            Approve
          </Button>
        </div>
      </div>
    </div>
  );
}
