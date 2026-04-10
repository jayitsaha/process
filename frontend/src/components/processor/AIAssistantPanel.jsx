import { useState, useRef, useEffect } from 'react';
import { HiX, HiLightningBolt, HiPaperAirplane } from 'react-icons/hi';
import { assistantChat } from '../../api/claims';
import { cn } from '../../lib/utils';
import Button from '../ui/Button';

function MessageBubble({ message }) {
  const isUser = message.role === 'user';
  return (
    <div className={cn('flex gap-2.5', isUser ? 'flex-row-reverse' : 'flex-row')}>
      <div className={cn(
        'w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold',
        isUser ? 'bg-accent-teal/20 text-accent-teal' : 'bg-accent-violet/20 text-accent-violet'
      )}>
        {isUser ? 'You' : 'AI'}
      </div>
      <div className={cn(
        'max-w-[80%] px-3.5 py-2.5 rounded-xl text-sm leading-relaxed',
        isUser
          ? 'bg-accent-teal/15 text-dark-100 rounded-tr-sm'
          : 'bg-dark-700 text-dark-200 rounded-tl-sm'
      )}>
        {message.content}
      </div>
    </div>
  );
}

export default function AIAssistantPanel({ open, onClose, claimId }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'Hi! I\'m your AI claims assistant. I can help you understand the AI analysis, policy details, or any aspect of this claim. What would you like to know?',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (open && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  const handleSend = async () => {
    if (!input.trim() || sending) return;

    const userMessage = { role: 'user', content: input.trim() };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setSending(true);

    try {
      const res = await assistantChat({ claimId, message: userMessage.content });
      const reply = res.data?.reply || res.reply || res.data?.message || res.message || 'I apologize, I could not process that request. Please try again.';
      setMessages(prev => [...prev, { role: 'assistant', content: reply }]);
    } catch (err) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
      }]);
    } finally {
      setSending(false);
    }
  };

  const quickQuestions = [
    'Summarize the AI findings',
    'What are the fraud risks?',
    'Is this policy eligible?',
    'Explain the settlement amount',
  ];

  return (
    <>
      {/* Overlay */}
      {open && (
        <div
          className="fixed inset-0 bg-black/30 z-40"
          onClick={onClose}
        />
      )}

      {/* Panel */}
      <div className={cn(
        'fixed right-0 top-0 bottom-0 w-[400px] max-w-[90vw] z-50 bg-dark-800 border-l border-dark-600 flex flex-col transition-transform duration-300',
        open ? 'translate-x-0' : 'translate-x-full'
      )}>
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-dark-700">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-accent-violet/20">
              <HiLightningBolt className="w-4 h-4 text-accent-violet" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-dark-100">AI Assistant</h3>
              <p className="text-[10px] text-dark-500">Powered by ClaimFlow AI</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
          >
            <HiX className="w-5 h-5" />
          </button>
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg, i) => (
            <MessageBubble key={i} message={msg} />
          ))}
          {sending && (
            <div className="flex gap-2.5">
              <div className="w-7 h-7 rounded-full bg-accent-violet/20 flex items-center justify-center flex-shrink-0 text-xs font-bold text-accent-violet">
                AI
              </div>
              <div className="bg-dark-700 rounded-xl rounded-tl-sm px-3.5 py-2.5">
                <div className="flex gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-dark-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-dark-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-dark-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Quick questions */}
        {messages.length <= 2 && (
          <div className="px-4 pb-2">
            <p className="text-[10px] text-dark-500 mb-1.5 uppercase tracking-wider">Quick questions</p>
            <div className="flex flex-wrap gap-1.5">
              {quickQuestions.map((q) => (
                <button
                  key={q}
                  onClick={() => setInput(q)}
                  className="px-2.5 py-1 rounded-lg bg-dark-700 border border-dark-600 text-[11px] text-dark-400 hover:text-dark-200 hover:border-dark-500 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        <div className="p-4 border-t border-dark-700">
          <div className="flex gap-2">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Ask about this claim..."
              className="flex-1 px-4 py-2.5 bg-dark-900 border border-dark-600 rounded-lg text-sm text-dark-100 placeholder-dark-500 focus:outline-none focus:border-accent-violet focus:ring-1 focus:ring-accent-violet"
              disabled={sending}
            />
            <Button
              variant="primary"
              size="icon"
              onClick={handleSend}
              disabled={!input.trim() || sending}
              className="bg-gradient-to-r from-accent-violet to-violet-600 flex-shrink-0"
            >
              <HiPaperAirplane className="w-4 h-4 rotate-90" />
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
