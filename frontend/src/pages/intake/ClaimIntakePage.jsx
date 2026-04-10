import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/ui/Button';
import ClaimIntakeForm from '../../components/intake/ClaimIntakeForm';
import { useNavigate } from 'react-router-dom';
import { HiArrowLeft } from 'react-icons/hi';

export default function ClaimIntakePage() {
  const navigate = useNavigate();

  return (
    <div style={{ animation: 'fadeUp 0.5s ease-out' }}>
      <PageHeader
        title="Submit New Claim"
        description="Upload claim documents and submit to the AI processing pipeline"
        actions={
          <Button variant="ghost" onClick={() => navigate('/intake')}>
            <HiArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Button>
        }
      />

      {/* Progress hint */}
      <div className="mb-8 glass p-4 flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-accent-teal/20 border border-accent-teal/50 flex items-center justify-center text-xs font-bold text-accent-teal shadow-glow-teal">1</div>
          <span className="text-sm text-dark-200 font-medium">Select Details</span>
        </div>
        <div className="w-8 h-0.5 bg-dark-600 rounded-full" />
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-dark-700 border border-dark-600 flex items-center justify-center text-xs font-bold text-dark-400">2</div>
          <span className="text-sm text-dark-400 font-medium">Upload Documents</span>
        </div>
        <div className="w-8 h-0.5 bg-dark-600 rounded-full" />
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-dark-700 border border-dark-600 flex items-center justify-center text-xs font-bold text-dark-400">3</div>
          <span className="text-sm text-dark-400 font-medium">Submit to Pipeline</span>
        </div>
      </div>

      <ClaimIntakeForm />
    </div>
  );
}
