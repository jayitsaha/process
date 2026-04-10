import { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Select from '../ui/Select';
import Avatar from '../ui/Avatar';
import Badge from '../ui/Badge';
import { getProcessorWorkload } from '../../api/reports';

export default function ReassignDialog({ open, onClose, claims = [], onConfirm, loading = false }) {
  const [processors, setProcessors] = useState([]);
  const [selectedProcessor, setSelectedProcessor] = useState('');
  const [fetchLoading, setFetchLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSelectedProcessor('');
    const loadProcessors = async () => {
      setFetchLoading(true);
      try {
        const res = await getProcessorWorkload();
        setProcessors(res.data || res.processors || res || []);
      } catch (err) {
        console.error('Failed to load processors:', err);
      } finally {
        setFetchLoading(false);
      }
    };
    loadProcessors();
  }, [open]);

  const selectedInfo = processors.find(p => p._id === selectedProcessor || p.id === selectedProcessor);

  const handleConfirm = () => {
    if (!selectedProcessor) return;
    onConfirm(selectedProcessor, claims);
  };

  const claimCount = Array.isArray(claims) ? claims.length : 1;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Reassign Claims"
      description={`Reassign ${claimCount} claim${claimCount !== 1 ? 's' : ''} to a different processor`}
      size="md"
    >
      <div className="space-y-5 mt-4">
        {/* Claims being reassigned */}
        <div>
          <label className="block text-xs text-dark-500 uppercase tracking-wider mb-2">
            Claims to reassign
          </label>
          <div className="glass p-3 max-h-32 overflow-y-auto space-y-1.5">
            {(Array.isArray(claims) ? claims : [claims]).map((claim, i) => (
              <div key={i} className="flex items-center justify-between text-sm">
                <span className="text-dark-200 font-mono">{claim?.claimNumber || claim}</span>
                {claim?.patient?.name && (
                  <span className="text-xs text-dark-500">{claim.patient.name}</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Processor selection */}
        <div>
          <label className="block text-xs text-dark-500 uppercase tracking-wider mb-2">
            Assign to processor
          </label>
          {fetchLoading ? (
            <div className="h-10 bg-dark-700 rounded-lg animate-pulse" />
          ) : (
            <Select
              value={selectedProcessor}
              onChange={(e) => setSelectedProcessor(e.target.value)}
              placeholder="Select processor..."
              options={processors.map(p => ({
                value: p._id || p.id,
                label: `${p.name} (${p.activeClaims || 0} active)`,
              }))}
            />
          )}
        </div>

        {/* Selected processor info */}
        {selectedInfo && (
          <div className="glass p-4">
            <div className="flex items-center gap-3">
              <Avatar name={selectedInfo.name} src={selectedInfo.avatar} size="md" />
              <div className="flex-1">
                <p className="text-sm font-medium text-dark-100">{selectedInfo.name}</p>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant={selectedInfo.activeClaims >= 12 ? 'rose' : selectedInfo.activeClaims >= 8 ? 'amber' : 'teal'}>
                    {selectedInfo.activeClaims || 0} active claims
                  </Badge>
                  {selectedInfo.slaCritical > 0 && (
                    <Badge variant="rose">{selectedInfo.slaCritical} SLA-critical</Badge>
                  )}
                </div>
              </div>
            </div>
            {/* Load bar */}
            <div className="mt-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-dark-500">Current load</span>
                <span className="text-xs text-dark-400">
                  {selectedInfo.activeClaims || 0} / {selectedInfo.capacity || 15}
                </span>
              </div>
              <div className="h-1.5 bg-dark-700 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    (selectedInfo.activeClaims || 0) >= 12 ? 'bg-rose-500' :
                    (selectedInfo.activeClaims || 0) >= 8 ? 'bg-amber-500' : 'bg-teal-500'
                  }`}
                  style={{ width: `${Math.min(100, ((selectedInfo.activeClaims || 0) / (selectedInfo.capacity || 15)) * 100)}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-2 border-t border-dark-700">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button
            onClick={handleConfirm}
            disabled={!selectedProcessor || loading}
          >
            {loading ? 'Reassigning...' : `Reassign ${claimCount} Claim${claimCount !== 1 ? 's' : ''}`}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
