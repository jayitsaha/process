import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { startOnboarding, getSessions } from '../../api/onboarding';
import { useAuth } from '../../context/AuthContext';
import PageHeader from '../../components/layout/PageHeader';
import Card, { CardHeader, CardTitle, CardDescription } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Skeleton, { SkeletonCard } from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { cn } from '../../lib/utils';
import {
  HiLightningBolt, HiPlus, HiArrowRight, HiClock, HiCheckCircle,
  HiSparkles, HiCollection, HiDocumentText, HiUserGroup,
  HiChatAlt2, HiChevronRight
} from 'react-icons/hi';

function formatDate(dateStr) {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

const stepLabels = [
  'Company Details',
  'Policy Upload',
  'Rule Review',
  'Configuration',
  'Hospital Network',
  'Member Upload',
  'Confirmation',
];

const stepOrder = {
  'company_details': 1,
  'policy_upload': 2,
  'rule_review': 3,
  'configuration': 4,
  'hospital_network': 5,
  'member_upload': 6,
  'confirmation': 7,
};

function SessionCard({ session, onClick }) {
  const stepValue = session.currentStep || session.step || 'company_details';
  const completedSteps = typeof stepValue === 'number' ? stepValue : (stepOrder[stepValue] || 1);
  const progress = Math.round((completedSteps / 7) * 100);
  const isComplete = session.status === 'completed' || session.status === 'confirmed';
  const isPending = session.status === 'in_progress' || session.status === 'active';

  return (
    <Card hover onClick={onClick} className="group glass-card">
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-4 min-w-0">
          <div className={cn(
            'p-3 rounded-xl flex-shrink-0',
            isComplete ? 'bg-emerald-500/10' : 'bg-accent-teal/10'
          )}>
            {isComplete
              ? <HiCheckCircle className="w-6 h-6 text-emerald-400" />
              : <HiChatAlt2 className="w-6 h-6 text-accent-teal" />
            }
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-base font-semibold text-dark-200 truncate group-hover:text-accent-teal transition-colors">
                {session.productName || session.name || `Session ${(session._id || session.id || '').slice(-6)}`}
              </h3>
              <Badge variant={isComplete ? 'emerald' : isPending ? 'teal' : 'amber'}>
                {isComplete ? 'Complete' : isPending ? 'In Progress' : session.status}
              </Badge>
            </div>
            <p className="text-sm text-dark-400 mb-3">
              Started {formatDate(session.createdAt || session.startedAt)}
            </p>

            {/* Progress bar */}
            {!isComplete && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-dark-500">
                    Step {completedSteps} of 7 — {stepLabels[Math.min(completedSteps, 6)]}
                  </span>
                  <span className="text-dark-400 font-medium">{progress}%</span>
                </div>
                <div className="h-1.5 bg-dark-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-accent-teal to-teal-400 rounded-full transition-all duration-500"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            {isComplete && session.summary && (
              <p className="text-xs text-dark-500 line-clamp-2">{session.summary}</p>
            )}
          </div>
        </div>
        <HiChevronRight className="w-5 h-5 text-dark-500 group-hover:text-accent-teal transition-colors flex-shrink-0 mt-1" />
      </div>
    </Card>
  );
}

export default function OnboardingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    async function fetchSessions() {
      try {
        const insurerId = user?.insurerId?._id || user?.insurerId;
        const params = insurerId ? { insurerId } : {};
        const res = await getSessions(params);
        setSessions(res.data || []);
      } catch (err) {
        // Sessions list might not be available; that's okay
      } finally {
        setLoading(false);
      }
    }
    fetchSessions();
  }, [user]);

  const handleStartOnboarding = async () => {
    try {
      setStarting(true);
      const res = await startOnboarding();
      const sessionId = res.sessionId || res.data?.sessionId || res._id || res.data?._id;
      toast.success('Onboarding session started!');
      navigate(`/insurer/onboarding/${sessionId}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to start onboarding');
    } finally {
      setStarting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-48 w-full rounded-2xl" />
        <div className="grid grid-cols-1 gap-4">
          {Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      </div>
    );
  }

  const inProgress = sessions.filter(s => s.status === 'in_progress' || s.status === 'active');
  const completed = sessions.filter(s => s.status === 'completed' || s.status === 'confirmed');

  return (
    <div className="space-y-6 animate-fade-in" style={{ animation: 'fadeUp 0.5s ease-out' }}>
      {/* Hero Section */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-accent-teal/10 via-dark-950/50 to-accent-violet/10 border border-white/5 scan-overlay">
        {/* Background decoration */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-24 -right-24 w-64 h-64 bg-accent-teal/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-accent-violet/10 rounded-full blur-3xl" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-radial from-accent-teal/5 to-transparent rounded-full" />
        </div>

        <div className="relative px-8 py-10 md:px-12 md:py-14">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 mb-3">
              <div className="p-1.5 rounded-lg bg-accent-teal/20">
                <HiSparkles className="w-5 h-5 text-accent-teal" />
              </div>
              <span className="text-sm font-medium text-accent-teal">AI-Powered Onboarding</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-dark-100 mb-3">
              Onboard Your Company
            </h1>
            <p className="text-base text-dark-300 mb-6 max-w-lg leading-relaxed">
              Our AI assistant will guide you through setting up your policy products. Upload your policy documents and let AI extract the rules, exclusions, and limits automatically.
            </p>

            <div className="flex items-center gap-4">
              <Button size="lg" onClick={handleStartOnboarding} disabled={starting}>
                {starting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Starting...
                  </>
                ) : (
                  <>
                    <HiPlus className="w-5 h-5" />
                    Add Policy Product
                  </>
                )}
              </Button>
              {sessions.length > 0 && (
                <Button variant="ghost" size="lg" onClick={() => document.getElementById('sessions-list')?.scrollIntoView({ behavior: 'smooth' })}>
                  View Sessions
                  <HiArrowRight className="w-4 h-4" />
                </Button>
              )}
            </div>

            {/* Feature highlights */}
            <div className="grid grid-cols-3 gap-4 mt-8">
              {[
                { icon: HiDocumentText, label: 'PDF Upload', desc: 'Auto-extract rules' },
                { icon: HiCollection, label: 'Smart Rules', desc: 'AI-parsed policies' },
                { icon: HiUserGroup, label: 'Bulk Import', desc: 'Member CSV upload' },
              ].map((f) => (
                <div key={f.label} className="flex items-center gap-3 p-3 rounded-xl bg-dark-800/40 backdrop-blur-sm border border-white/5">
                  <f.icon className="w-5 h-5 text-accent-teal flex-shrink-0" />
                  <div>
                    <p className="text-xs font-medium text-dark-200">{f.label}</p>
                    <p className="text-[10px] text-dark-500">{f.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Sessions List */}
      <div id="sessions-list">
        {/* In-Progress Sessions */}
        {inProgress.length > 0 && (
          <div className="space-y-4 mb-8">
            <div className="flex items-center gap-2">
              <HiClock className="w-5 h-5 text-amber-400" />
              <h2 className="text-lg font-semibold text-dark-200">In Progress</h2>
              <Badge variant="amber">{inProgress.length}</Badge>
            </div>
            <div className="space-y-3">
              {inProgress.map((s) => (
                <SessionCard
                  key={s._id || s.id}
                  session={s}
                  onClick={() => navigate(`/insurer/onboarding/${s._id || s.id}`)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Completed Sessions */}
        {completed.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <HiCheckCircle className="w-5 h-5 text-emerald-400" />
              <h2 className="text-lg font-semibold text-dark-200">Completed</h2>
              <Badge variant="emerald">{completed.length}</Badge>
            </div>
            <div className="space-y-3">
              {completed.map((s) => (
                <SessionCard
                  key={s._id || s.id}
                  session={s}
                  onClick={() => navigate(`/insurer/onboarding/${s._id || s.id}`)}
                />
              ))}
            </div>
          </div>
        )}

        {sessions.length === 0 && (
          <EmptyState
            icon={HiLightningBolt}
            title="No onboarding sessions yet"
            description="Click 'Add Policy Product' above to start your first AI-guided onboarding session"
          />
        )}
      </div>
    </div>
  );
}
