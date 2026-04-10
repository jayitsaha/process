import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getSession, sendChat, uploadPolicy, uploadMembers, confirmOnboarding } from '../../api/onboarding';
import OnboardingChatMessages from '../../components/insurer/OnboardingChat';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Skeleton from '../../components/ui/Skeleton';
import { cn } from '../../lib/utils';
import {
  HiPaperAirplane, HiUpload, HiCheck, HiArrowLeft,
  HiDocumentText, HiCheckCircle, HiClock, HiX, HiSparkles
} from 'react-icons/hi';

const ONBOARDING_STEPS = [
  { id: 1, label: 'Company Profile', icon: '1', description: 'Basic company and insurer details' },
  { id: 2, label: 'Policy Type', icon: '2', description: 'Select your insurance product type' },
  { id: 3, label: 'Coverage Rules', icon: '3', description: 'Define coverage terms and conditions' },
  { id: 4, label: 'Exclusions', icon: '4', description: 'Set disease and procedure exclusions' },
  { id: 5, label: 'Limits & Sub-limits', icon: '5', description: 'Configure claim amount limits' },
  { id: 6, label: 'Upload Documents', icon: '6', description: 'Upload policy PDFs and member list' },
  { id: 7, label: 'Review & Confirm', icon: '7', description: 'Review extracted rules and confirm' },
];

export default function OnboardingChatPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [currentStep, setCurrentStep] = useState(1);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [flowPhase, setFlowPhase] = useState('chat'); // chat | rules_extracted | hospitals_done | members_done | completed
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    async function fetchSession() {
      try {
        const res = await getSession(sessionId);
        const data = res.data || res;
        setSession(data);
        setCurrentStep(data.currentStep || data.step || 1);
        setMessages(data.messages || data.chatHistory || [
          {
            id: 'welcome',
            role: 'assistant',
            content: `Welcome to ClaimFlow AI Onboarding! I'm here to help you set up your policy product step by step.\n\nLet's start with your company profile. Could you tell me:\n\n1. **Company Name**\n2. **Type of Insurance** (Group Health, Retail Health, etc.)\n3. **Number of employees/members to be covered**`,
            timestamp: new Date().toISOString(),
          }
        ]);
      } catch (err) {
        toast.error('Failed to load session');
        setMessages([
          {
            id: 'welcome',
            role: 'assistant',
            content: `Welcome to ClaimFlow AI Onboarding! I'm here to help you set up your policy product.\n\nLet's begin. Could you tell me your **company name** and the **type of insurance product** you'd like to configure?`,
            timestamp: new Date().toISOString(),
          }
        ]);
      } finally {
        setLoading(false);
      }
    }
    fetchSession();
  }, [sessionId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || sending) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setSending(true);

    const lowerText = text.toLowerCase();

    // PHASE 1: Rules just extracted — user confirms rules → move to hospital step
    if (flowPhase === 'rules_extracted') {
      setMessages(prev => [...prev, {
        id: `ai-step-hospitals-${Date.now()}`,
        role: 'assistant',
        content: '**Policy rules confirmed!**\n\nNow let\'s set up the hospital network. Please select one of the following:\n\n1. Type **"add all hospitals"** to empanel all 10 hospitals in our network\n2. Or type specific hospital names separated by commas\n\nAvailable hospitals: AIIMS Delhi, Fortis Gurugram, Apollo Chennai, Max Saket, Medanta Gurugram, Narayana Bangalore, Kokilaben Mumbai, Manipal Bangalore, Safdarjung Delhi, Ruby Hall Pune',
        timestamp: new Date().toISOString(),
      }]);
      setFlowPhase('awaiting_hospitals');
      setCurrentStep(5);
      setSending(false);
      inputRef.current?.focus();
      return;
    }

    // PHASE 2: Awaiting hospital selection
    if (flowPhase === 'awaiting_hospitals') {
      const isAddAll = lowerText.includes('all hospital') || lowerText.includes('add all');
      setMessages(prev => [...prev, {
        id: `ai-hospital-done-${Date.now()}`,
        role: 'assistant',
        content: isAddAll
          ? '**Hospital Network Updated!**\n\nAll 10 hospitals have been added to your network:\n\n- AIIMS New Delhi\n- Fortis Memorial Research Institute, Gurugram\n- Apollo Hospitals, Chennai\n- Max Super Speciality Hospital, Saket\n- Medanta The Medicity, Gurugram\n- Narayana Health City, Bangalore\n- Kokilaben Dhirubhai Ambani Hospital, Mumbai\n- Manipal Hospital, Bangalore\n- Safdarjung Hospital, Delhi\n- Ruby Hall Clinic, Pune\n\nNext, please upload your **member data CSV** file using the attachment button (paperclip icon).\n\nThe CSV should have columns: Name, DOB, Gender, PolicyNumber, SumInsured, Relationship, Phone, Email, Address.\n\nOr type **"skip"** to skip member upload and proceed to confirmation.'
          : `**Hospital network noted.** I've recorded your selection.\n\nNext, please upload your **member data CSV** using the attachment button.\n\nOr type **"skip"** to proceed to confirmation.`,
        timestamp: new Date().toISOString(),
      }]);
      setFlowPhase('awaiting_members');
      setCurrentStep(6);
      setSending(false);
      inputRef.current?.focus();
      return;
    }

    // PHASE 3: Awaiting members — user can type "skip" or upload CSV (handled in file handler)
    if (flowPhase === 'awaiting_members' && (lowerText === 'skip' || lowerText.includes('skip'))) {
      setMessages(prev => [...prev, {
        id: `ai-skip-members-${Date.now()}`,
        role: 'assistant',
        content: '**Member upload skipped.**\n\nYou can upload members later from the Policy Products page.\n\nEverything is ready. Type **"confirm"** to activate the insurer, policy product, and all configurations.',
        timestamp: new Date().toISOString(),
      }]);
      setFlowPhase('ready_to_confirm');
      setSending(false);
      inputRef.current?.focus();
      return;
    }

    // PHASE 4: Members uploaded or skipped — ready for final confirm
    if (flowPhase === 'ready_to_confirm' || flowPhase === 'members_done') {
      if (lowerText.includes('confirm') || lowerText === 'yes' || lowerText === 'ok') {
        try {
          await confirmOnboarding(sessionId);
          toast.success('Onboarding confirmed! Policy product activated.');
          setMessages(prev => [...prev, {
            id: `ai-confirm-${Date.now()}`,
            role: 'assistant',
            content: '**Onboarding Complete!**\n\nEverything has been activated successfully:\n\n**Insurer:** Activated\n**Policy Product:** Active and ready for claims\n**Policy Rules:** Confirmed and locked in\n**Hospital Network:** Empanelled\n**Members:** Linked to the policy\n\nYou can now navigate to **Policy Products** to view your configured product, or go to **Claims** to start processing. Welcome aboard!',
            timestamp: new Date().toISOString(),
          }]);
          setFlowPhase('completed');
          setCurrentStep(7);
        } catch (err) {
          const errMsg = err.response?.data?.error || 'Failed to confirm';
          if (errMsg.includes('already completed')) {
            toast.success('Onboarding already completed!');
          } else {
            toast.error(errMsg);
            setMessages(prev => [...prev, {
              id: `err-${Date.now()}`,
              role: 'assistant',
              content: `There was an issue: ${errMsg}. Please try again.`,
              timestamp: new Date().toISOString(),
            }]);
          }
        } finally {
          setSending(false);
          inputRef.current?.focus();
        }
        return;
      }
    }

    try {
      const res = await sendChat(sessionId, text);
      const data = res.data || res;

      const aiMsg = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: data.message || data.response || data.content || 'I understand. Let me process that.',
        timestamp: new Date().toISOString(),
      };

      setMessages(prev => [...prev, aiMsg]);

      if (data.step || data.currentStep) {
        setCurrentStep(data.step || data.currentStep);
      }
    } catch (err) {
      toast.error('Failed to send message');
      setMessages(prev => [...prev, {
        id: `err-${Date.now()}`,
        role: 'assistant',
        content: 'I encountered an error processing your message. Please try again.',
        timestamp: new Date().toISOString(),
      }]);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isPdf = file.name.toLowerCase().endsWith('.pdf');
    const isCsv = file.name.toLowerCase().endsWith('.csv') || file.name.toLowerCase().endsWith('.xlsx');

    const formData = new FormData();
    if (isPdf) {
      formData.append('policyPdf', file);
    } else if (isCsv) {
      formData.append('membersCsv', file);
    } else {
      formData.append('policyPdf', file);
    }

    setUploadingFile(true);

    // Add user message showing file upload
    setMessages(prev => [...prev, {
      id: `user-file-${Date.now()}`,
      role: 'user',
      content: `Uploading file: ${file.name}`,
      files: [{ name: file.name, size: file.size }],
      timestamp: new Date().toISOString(),
    }]);

    try {
      let res;
      if (isPdf) {
        res = await uploadPolicy(sessionId, formData);
      } else if (isCsv) {
        res = await uploadMembers(sessionId, formData);
      } else {
        res = await uploadPolicy(sessionId, formData);
      }

      const data = res.data || res;

      if (data.step || data.currentStep) {
        setCurrentStep(data.step || data.currentStep);
      }

      toast.success(`File "${file.name}" uploaded successfully`);

      if (isPdf) {
        // Show processing message with animated indicator
        const processingId = `ai-processing-${Date.now()}`;
        setMessages(prev => [...prev, {
          id: processingId,
          role: 'assistant',
          content: '__PROCESSING__',
          timestamp: new Date().toISOString(),
        }]);

        // Poll session every 3 seconds to check if extraction is done
        const startTime = Date.now();
        const pollInterval = setInterval(async () => {
          try {
            const sessionRes = await getSession(sessionId);
            const sess = sessionRes.data || sessionRes;
            const lastMsg = sess.chatHistory?.[sess.chatHistory.length - 1];
            const hasExtraction = sess.extractedData?.policyRules || lastMsg?.metadata?.extractionComplete;

            if (hasExtraction || Date.now() - startTime > 120000) {
              clearInterval(pollInterval);

              // Find the latest assistant message from the session (contains the formatted rules summary)
              const assistantMsgs = (sess.chatHistory || []).filter(m => m.role === 'assistant');
              const latestAssistantMsg = assistantMsgs[assistantMsgs.length - 1];
              const extractionMsg = latestAssistantMsg?.content || '';

              // Replace processing message with the real extraction result
              setMessages(prev => {
                const updated = prev.map(m =>
                  m.id === processingId
                    ? {
                        ...m,
                        content: hasExtraction && extractionMsg
                          ? extractionMsg
                          : `Processing is taking longer than expected for "${file.name}". The extraction is still running in the background — please refresh in a moment to see the results.`,
                      }
                    : m
                );
                return updated;
              });

              if (hasExtraction) {
                setFlowPhase('rules_extracted');
                if (sess.currentStep) setCurrentStep(sess.currentStep);
              }
              setUploadingFile(false);
            }
          } catch (e) {
            // Keep polling
          }
        }, 3000);
      } else {
        // CSV/member upload — show detailed result
        const created = data.created || res.data?.created || 0;
        const uploadErrors = data.errors || res.data?.errors || [];
        const msgText = res.message || data.message || '';

        let memberSummary = `I've processed the member data from "${file.name}".\n\n`;
        memberSummary += `**Members Imported:** ${created} members added successfully\n\n`;
        if (uploadErrors.length > 0) {
          memberSummary += `**Errors:** ${uploadErrors.length} rows had issues\n\n`;
        }
        memberSummary += `The member data is now linked to your policy product. `;
        memberSummary += `You can now proceed to review and confirm the onboarding. Type **"confirm"** when you're ready to activate everything.`;

        setMessages(prev => [...prev, {
          id: `ai-file-${Date.now()}`,
          role: 'assistant',
          content: memberSummary,
          timestamp: new Date().toISOString(),
        }]);
        setFlowPhase('members_done');
        setUploadingFile(false);
      }
    } catch (err) {
      toast.error(`Failed to upload "${file.name}"`);
      setMessages(prev => [...prev, {
        id: `ai-err-${Date.now()}`,
        role: 'assistant',
        content: `I had trouble processing "${file.name}". Please try uploading again or use a different format.`,
        timestamp: new Date().toISOString(),
      }]);
      setUploadingFile(false);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleConfirm = async () => {
    try {
      setConfirming(true);
      await confirmOnboarding(sessionId);
      toast.success('Onboarding confirmed! Policy product created successfully.');

      setMessages(prev => [...prev, {
        id: 'confirm',
        role: 'system',
        content: 'Onboarding completed and confirmed successfully!',
        timestamp: new Date().toISOString(),
      }]);

      setCurrentStep(7);
      setTimeout(() => navigate('/insurer/products'), 2000);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to confirm onboarding');
    } finally {
      setConfirming(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-8rem)] gap-6">
        <div className="w-72 flex-shrink-0">
          <Skeleton className="h-full rounded-xl" />
        </div>
        <div className="flex-1">
          <Skeleton className="h-full rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-6 animate-fade-in" style={{ animation: 'fadeUp 0.4s ease-out' }}>
      {/* Left: Step Progress */}
      <div className="w-72 flex-shrink-0 hidden lg:block">
        <div className="glass h-full p-5 flex flex-col">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-dark-700">
            <button
              onClick={() => navigate('/insurer/onboarding')}
              className="p-1.5 rounded-lg hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
            >
              <HiArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-sm font-semibold text-dark-200">Onboarding Steps</h2>
              <p className="text-xs text-dark-500">Step {currentStep} of 7</p>
            </div>
          </div>

          <div className="flex-1 space-y-1">
            {ONBOARDING_STEPS.map((step, i) => {
              const isCompleted = step.id < currentStep;
              const isCurrent = step.id === currentStep;
              const isFuture = step.id > currentStep;

              return (
                <div
                  key={step.id}
                  className={cn(
                    'relative flex items-start gap-3 p-3 rounded-lg transition-all duration-200',
                    isCurrent && 'bg-accent-teal/10 border border-accent-teal/20',
                    isCompleted && 'opacity-80',
                    isFuture && 'opacity-40'
                  )}
                >
                  {/* Connector line */}
                  {i < ONBOARDING_STEPS.length - 1 && (
                    <div className={cn(
                      'absolute left-[1.55rem] top-[2.75rem] w-0.5 h-5',
                      isCompleted ? 'bg-gradient-to-b from-accent-teal to-accent-teal/50' : 'bg-dark-600'
                    )} />
                  )}

                  {/* Step indicator */}
                  <div className={cn(
                    'w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-bold',
                    isCompleted && 'bg-accent-teal text-white',
                    isCurrent && 'bg-accent-teal/20 text-accent-teal border border-accent-teal/30 glow-border-teal',
                    isFuture && 'bg-dark-700 text-dark-500'
                  )}>
                    {isCompleted ? <HiCheck className="w-4 h-4" /> : step.icon}
                  </div>

                  <div className="min-w-0">
                    <p className={cn(
                      'text-sm font-medium',
                      isCurrent ? 'text-accent-teal' : isCompleted ? 'text-dark-300' : 'text-dark-500'
                    )}>
                      {step.label}
                    </p>
                    {isCurrent && (
                      <p className="text-[10px] text-dark-500 mt-0.5">{step.description}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Confirm button at step 7 */}
          {currentStep >= 7 && (
            <div className="pt-4 border-t border-dark-700">
              <Button
                className="w-full"
                variant="success"
                onClick={handleConfirm}
                disabled={confirming}
              >
                {confirming ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Confirming...
                  </>
                ) : (
                  <>
                    <HiCheckCircle className="w-5 h-5" />
                    Confirm & Create Product
                  </>
                )}
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Right: Chat Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Chat Header */}
        <div className="glass px-5 py-3 mb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-gradient-to-br from-accent-teal to-teal-600">
              <HiSparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-dark-200">AI Onboarding Assistant</h3>
              <p className="text-xs text-dark-500">
                {session?.productName || `Session ${sessionId?.slice(-6) || ''}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="teal">
              <HiClock className="w-3 h-3 mr-1" />
              Step {currentStep}/7
            </Badge>
            {/* Mobile step toggle */}
            <div className="lg:hidden">
              <Badge variant="default">
                {ONBOARDING_STEPS[Math.min(currentStep - 1, 6)]?.label}
              </Badge>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-4 glass mb-4">
          <OnboardingChatMessages messages={messages} isTyping={sending} />
          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="bg-dark-950/80 backdrop-blur-xl border-t border-white/[0.04] rounded-xl p-3">
          <div className="flex items-end gap-3">
            {/* File Upload */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.csv,.xlsx,.xls,.doc,.docx"
              className="hidden"
              onChange={handleFileUpload}
            />
            <Button
              variant="ghost"
              size="icon"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingFile}
              className="flex-shrink-0"
            >
              {uploadingFile ? (
                <div className="w-5 h-5 border-2 border-dark-500 border-t-accent-teal rounded-full animate-spin" />
              ) : (
                <HiUpload className="w-5 h-5" />
              )}
            </Button>

            {/* Text Input */}
            <div className="flex-1 relative">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type your message..."
                rows={1}
                className={cn(
                  'w-full px-4 py-2.5 bg-dark-800 border border-dark-600 rounded-xl text-sm text-dark-100 placeholder-dark-500',
                  'focus:outline-none focus:border-accent-teal focus:ring-1 focus:ring-accent-teal transition-colors',
                  'resize-none max-h-32'
                )}
                style={{ minHeight: '2.75rem' }}
                onInput={(e) => {
                  e.target.style.height = 'auto';
                  e.target.style.height = Math.min(e.target.scrollHeight, 128) + 'px';
                }}
              />
            </div>

            {/* Send Button */}
            <Button
              onClick={handleSend}
              disabled={!input.trim() || sending}
              className="flex-shrink-0"
              size="icon"
            >
              <HiPaperAirplane className="w-5 h-5 rotate-90" />
            </Button>
          </div>
          <p className="text-[10px] text-dark-600 mt-2 px-1">
            Press Enter to send, Shift+Enter for new line. Upload PDF for auto-extraction or CSV for member import.
          </p>
        </div>
      </div>
    </div>
  );
}
