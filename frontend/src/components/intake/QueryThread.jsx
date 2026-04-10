import { useState } from 'react';
import { HiReply, HiPaperClip, HiUser, HiShieldCheck, HiClock } from 'react-icons/hi';
import { cn } from '../../lib/utils';
import Button from '../ui/Button';
import Badge from '../ui/Badge';

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function QueryMessage({ message, isResponse }) {
  return (
    <div className={cn('flex gap-3', isResponse ? 'flex-row-reverse' : '')}>
      <div className={cn(
        'flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center',
        isResponse ? 'bg-accent-teal/20' : 'bg-violet-500/20'
      )}>
        {isResponse
          ? <HiUser className="w-4 h-4 text-accent-teal" />
          : <HiShieldCheck className="w-4 h-4 text-violet-400" />
        }
      </div>
      <div className={cn(
        'flex-1 max-w-[80%]',
        isResponse ? 'text-right' : ''
      )}>
        <div className={cn(
          'inline-block p-3 rounded-xl text-sm text-dark-200',
          isResponse
            ? 'bg-accent-teal/10 border border-accent-teal/20 rounded-tr-sm'
            : 'bg-dark-700 border border-dark-600 rounded-tl-sm'
        )}>
          {message.message}
        </div>
        {message.attachments?.length > 0 && (
          <div className={cn('mt-1 flex gap-1 flex-wrap', isResponse ? 'justify-end' : '')}>
            {message.attachments.map((att, i) => (
              <span key={i} className="inline-flex items-center gap-1 px-2 py-0.5 bg-dark-700 rounded text-xs text-dark-400">
                <HiPaperClip className="w-3 h-3" />
                {att.name || att.filename || `Attachment ${i + 1}`}
              </span>
            ))}
          </div>
        )}
        <p className={cn('text-[11px] text-dark-500 mt-1', isResponse ? 'text-right' : '')}>
          {message.respondedBy?.name || message.raisedBy?.name || 'System'} -- {formatDate(message.createdAt || message.respondedAt || message.raisedAt)}
        </p>
      </div>
    </div>
  );
}

export default function QueryThread({ query, onReply, loading = false }) {
  const [replyText, setReplyText] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [expanded, setExpanded] = useState(false);

  const handleFileSelect = (e) => {
    const newFiles = Array.from(e.target.files);
    setAttachments((prev) => [...prev, ...newFiles]);
  };

  const removeAttachment = (index) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmitReply = () => {
    if (!replyText.trim() && attachments.length === 0) return;
    onReply({
      message: replyText,
      attachments,
    });
    setReplyText('');
    setAttachments([]);
  };

  const queryTypeBadges = {
    document_request: { variant: 'amber', label: 'Document Request' },
    clarification: { variant: 'blue', label: 'Clarification' },
    information: { variant: 'violet', label: 'Information Needed' },
    correction: { variant: 'rose', label: 'Correction Required' },
  };

  const badge = queryTypeBadges[query.queryType] || { variant: 'gray', label: query.queryType };
  const isResolved = query.status === 'resolved';
  const responses = query.responses || [];

  return (
    <div className="glass glass-card overflow-hidden">
      {/* Query Header */}
      <div
        className="p-4 flex items-start justify-between cursor-pointer hover:bg-dark-800/50 transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-dark-100">
              {query.claimNumber || `Claim #${query.claimId?.slice(-6)}`}
            </span>
            <Badge variant={badge.variant}>{badge.label}</Badge>
            {isResolved && <Badge variant="emerald">Resolved</Badge>}
          </div>
          <p className="text-sm text-dark-300 mt-1 truncate">{query.message}</p>
          <div className="flex items-center gap-3 mt-2 text-xs text-dark-500">
            <span className="flex items-center gap-1">
              <HiClock className="w-3 h-3" />
              {formatDate(query.raisedAt || query.createdAt)}
            </span>
            {query.raisedBy && (
              <span>by {query.raisedBy.name}</span>
            )}
            {responses.length > 0 && (
              <span className="text-dark-400">{responses.length} response{responses.length > 1 ? 's' : ''}</span>
            )}
          </div>
        </div>
        <div className="ml-3 flex-shrink-0">
          <svg
            className={cn('w-5 h-5 text-dark-500 transition-transform duration-200', expanded && 'rotate-180')}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      {/* Expanded Thread */}
      {expanded && (
        <div className="border-t border-dark-700">
          {/* Messages */}
          <div className="p-4 space-y-4 max-h-80 overflow-y-auto">
            {/* Original query */}
            <QueryMessage
              message={{
                message: query.message,
                raisedBy: query.raisedBy,
                createdAt: query.raisedAt || query.createdAt,
                attachments: query.attachments,
              }}
              isResponse={false}
            />

            {/* Responses */}
            {responses.map((resp, i) => (
              <QueryMessage key={i} message={resp} isResponse={true} />
            ))}
          </div>

          {/* Reply Form */}
          {!isResolved && (
            <div className="border-t border-dark-700 p-4 space-y-3">
              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Type your reply..."
                rows={3}
                className="w-full px-4 py-3 bg-dark-900/60 backdrop-blur-sm border border-white/[0.06] rounded-lg text-sm text-dark-100 placeholder-dark-500 focus:outline-none focus:shadow-glow-teal focus:border-accent-teal/40 resize-none transition-colors"
              />

              {/* Attachments preview */}
              {attachments.length > 0 && (
                <div className="flex gap-2 flex-wrap">
                  {attachments.map((file, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-dark-700 rounded-lg text-xs text-dark-300"
                    >
                      <HiPaperClip className="w-3 h-3 text-accent-teal" />
                      {file.name}
                      <button
                        onClick={() => removeAttachment(i)}
                        className="ml-1 text-dark-500 hover:text-rose-400 transition-colors"
                      >
                        x
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between">
                <label className="cursor-pointer">
                  <input
                    type="file"
                    multiple
                    className="hidden"
                    onChange={handleFileSelect}
                  />
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm text-dark-400 hover:text-dark-200 hover:bg-dark-700 rounded-lg transition-colors">
                    <HiPaperClip className="w-4 h-4" />
                    Attach Files
                  </span>
                </label>
                <Button
                  size="sm"
                  onClick={handleSubmitReply}
                  disabled={loading || (!replyText.trim() && attachments.length === 0)}
                >
                  <HiReply className="w-4 h-4" />
                  {loading ? 'Sending...' : 'Reply'}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
