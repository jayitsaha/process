import { cn } from '../../lib/utils';
import { HiUser, HiSparkles, HiDocument } from 'react-icons/hi';

function formatTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

function ChatBubble({ message }) {
  const isAI = message.role === 'assistant';
  const isSystem = message.role === 'system';

  if (isSystem) {
    return (
      <div className="flex justify-center my-3">
        <div className="px-4 py-1.5 rounded-full bg-dark-800 border border-dark-700 text-xs text-dark-400">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className={cn('flex gap-3 mb-4 animate-fade-in', isAI ? 'justify-start' : 'justify-end')}>
      {isAI && (
        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-gradient-to-br from-accent-teal to-teal-600 flex items-center justify-center shadow-lg">
          <HiSparkles className="w-4 h-4 text-white" />
        </div>
      )}
      <div
        className={cn(
          'max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed',
          isAI
            ? 'bg-dark-800/60 backdrop-blur-md border border-white/[0.05] text-dark-200 rounded-tl-sm shadow-glass'
            : 'bg-gradient-to-r from-accent-teal/80 to-teal-600/80 backdrop-blur-sm text-white rounded-tr-sm shadow-glow-teal'
        )}
      >
        {message.content && message.content !== '__PROCESSING__' && message.content.includes('**') ? (
          <div className="whitespace-pre-wrap">
            {message.content.split(/(\*\*[^*]+\*\*)/).map((part, i) =>
              part.startsWith('**') && part.endsWith('**')
                ? <strong key={i} className="text-accent-teal font-semibold">{part.slice(2, -2)}</strong>
                : <span key={i}>{part}</span>
            )}
          </div>
        ) : message.content === '__PROCESSING__' ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-accent-teal font-medium">
              <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Extracting policy rules...
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs text-dark-400">
                <div className="w-1.5 h-1.5 rounded-full bg-accent-teal animate-pulse" />
                Reading document structure
              </div>
              <div className="flex items-center gap-2 text-xs text-dark-400">
                <div className="w-1.5 h-1.5 rounded-full bg-accent-teal animate-pulse" style={{animationDelay: '0.5s'}} />
                Identifying coverage rules, sub-limits, exclusions
              </div>
              <div className="flex items-center gap-2 text-xs text-dark-400">
                <div className="w-1.5 h-1.5 rounded-full bg-accent-teal animate-pulse" style={{animationDelay: '1s'}} />
                Building policy configuration
              </div>
            </div>
            <div className="w-full bg-dark-800 rounded-full h-1.5 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-accent-teal to-accent-violet rounded-full animate-pulse" style={{width: '60%', animation: 'processingBar 3s ease-in-out infinite'}} />
            </div>
            <style>{`@keyframes processingBar { 0% { width: 20%; } 50% { width: 80%; } 100% { width: 20%; } }`}</style>
          </div>
        ) : message.content && (
          <div className="whitespace-pre-wrap">{message.content}</div>
        )}
        {message.files && message.files.length > 0 && (
          <div className="mt-2 space-y-1.5">
            {message.files.map((file, i) => (
              <div key={i} className={cn(
                'flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs',
                isAI ? 'bg-dark-800/60' : 'bg-white/10'
              )}>
                <HiDocument className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="truncate">{file.name || file}</span>
              </div>
            ))}
          </div>
        )}
        {message.timestamp && (
          <p className={cn('text-[10px] mt-1.5', isAI ? 'text-dark-500' : 'text-white/50')}>
            {formatTime(message.timestamp)}
          </p>
        )}
      </div>
      {!isAI && (
        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-dark-700 border border-dark-600 flex items-center justify-center">
          <HiUser className="w-4 h-4 text-dark-300" />
        </div>
      )}
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex gap-3 mb-4">
      <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-gradient-to-br from-accent-teal to-teal-600 flex items-center justify-center">
        <HiSparkles className="w-4 h-4 text-white" />
      </div>
      <div className="bg-glass-medium backdrop-blur-md border border-white/5 rounded-2xl rounded-tl-sm px-5 py-3">
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-dark-400 animate-bounce" style={{ animationDelay: '0ms' }} />
          <div className="w-2 h-2 rounded-full bg-dark-400 animate-bounce" style={{ animationDelay: '150ms' }} />
          <div className="w-2 h-2 rounded-full bg-dark-400 animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
  );
}

export default function OnboardingChatMessages({ messages, isTyping }) {
  return (
    <div className="space-y-1">
      {messages.map((msg, i) => (
        <ChatBubble key={msg.id || i} message={msg} />
      ))}
      {isTyping && <TypingIndicator />}
    </div>
  );
}
