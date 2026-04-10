import { useState } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Select from '../ui/Select';

export default function EscalationDialog({ open, onClose, onConfirm, claim, loading }) {
  const [reason, setReason] = useState('');
  const [priority, setPriority] = useState('normal');
  const [notes, setNotes] = useState('');

  const reasonOptions = [
    { value: 'high_value', label: 'High value claim - exceeds authority limit' },
    { value: 'fraud_suspected', label: 'Suspected fraud - needs investigation' },
    { value: 'complex_case', label: 'Complex case - needs senior review' },
    { value: 'policy_ambiguity', label: 'Policy ambiguity - needs clarification' },
    { value: 'sla_breach', label: 'SLA breach risk - needs immediate attention' },
    { value: 'insurer_escalation', label: 'Insurer-specific escalation' },
    { value: 'multiple_discrepancies', label: 'Multiple discrepancies found' },
    { value: 'other', label: 'Other' },
  ];

  const priorityOptions = [
    { value: 'low', label: 'Low - Can wait for regular review' },
    { value: 'normal', label: 'Normal - Standard escalation' },
    { value: 'high', label: 'High - Needs attention soon' },
    { value: 'urgent', label: 'Urgent - Immediate action needed' },
  ];

  const handleConfirm = () => {
    onConfirm({
      reason,
      priority,
      notes: notes.trim(),
    });
  };

  return (
    <Modal open={open} onClose={onClose} title="Escalate Claim" size="md">
      <div className="space-y-4">
        {/* Reason */}
        <Select
          label="Escalation Reason"
          options={reasonOptions}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Select a reason..."
        />

        {/* Priority */}
        <Select
          label="Priority Level"
          options={priorityOptions}
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
        />

        {/* Notes */}
        <div>
          <label className="block text-sm text-dark-400 mb-1">Additional Notes</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={4}
            className="w-full px-4 py-2.5 bg-dark-800 border border-dark-600 rounded-lg text-sm text-dark-100 placeholder-dark-500 focus:outline-none focus:border-accent-teal focus:ring-1 focus:ring-accent-teal resize-none"
            placeholder="Provide context for the escalation..."
          />
        </div>

        {/* Warning */}
        <div className="p-3 rounded-lg bg-orange-500/10 border border-orange-500/20">
          <p className="text-xs text-orange-400">
            This claim will be reassigned to a TPA Manager for review. You will no longer be the primary reviewer.
          </p>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button
            variant="outline"
            onClick={handleConfirm}
            disabled={loading || !reason}
            className="border-orange-500/30 text-orange-400 hover:bg-orange-500/10"
          >
            {loading ? 'Escalating...' : 'Confirm Escalation'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
