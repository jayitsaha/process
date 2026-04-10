import { useState } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Badge from '../ui/Badge';
import { formatCurrency } from '../../lib/formatters';
import { HiExclamation, HiShieldCheck } from 'react-icons/hi';

export default function OverrideDialog({ open, onClose, claim, onConfirm, loading = false }) {
  const [overrideType, setOverrideType] = useState('');
  const [reason, setReason] = useState('');
  const [amount, setAmount] = useState('');
  const [errors, setErrors] = useState({});

  const validate = () => {
    const errs = {};
    if (!overrideType) errs.overrideType = 'Select an override action';
    if (!reason.trim()) errs.reason = 'Reason is required for audit trail';
    if (reason.trim().length < 10) errs.reason = 'Please provide a detailed reason (min 10 characters)';
    if (overrideType === 'approve' && amount && isNaN(Number(amount))) errs.amount = 'Invalid amount';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleConfirm = () => {
    if (!validate()) return;
    onConfirm({
      type: overrideType,
      reason: reason.trim(),
      amount: amount ? Number(amount) : undefined,
      override: true,
    });
  };

  const handleClose = () => {
    setOverrideType('');
    setReason('');
    setAmount('');
    setErrors({});
    onClose();
  };

  const processorDecision = claim?.decision || claim?.processorRecommendation;
  const claimedAmount = claim?.claimedAmount || claim?.amount;

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Manager Override"
      description="Override the processor's recommendation with your decision"
      size="md"
    >
      <div className="space-y-5 mt-4">
        {/* Warning banner */}
        <div className="flex items-start gap-3 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
          <HiExclamation className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-amber-400">Override Action</p>
            <p className="text-xs text-dark-400 mt-0.5">
              This action overrides the processor&apos;s decision and will be recorded in the audit trail.
              A detailed reason is required for compliance.
            </p>
          </div>
        </div>

        {/* Current state */}
        {(processorDecision || claimedAmount) && (
          <div className="glass p-4">
            <p className="text-xs text-dark-500 uppercase tracking-wider mb-3">Current State</p>
            <div className="grid grid-cols-2 gap-3">
              {claim?.claimNumber && (
                <div>
                  <p className="text-xs text-dark-500">Claim #</p>
                  <p className="text-sm font-mono text-dark-200">{claim.claimNumber}</p>
                </div>
              )}
              {claimedAmount && (
                <div>
                  <p className="text-xs text-dark-500">Claimed Amount</p>
                  <p className="text-sm font-semibold text-dark-200">{formatCurrency(claimedAmount)}</p>
                </div>
              )}
              {processorDecision && (
                <div>
                  <p className="text-xs text-dark-500">Processor Decision</p>
                  <Badge variant={processorDecision === 'approve' ? 'emerald' : processorDecision === 'reject' ? 'rose' : 'amber'}>
                    {processorDecision}
                  </Badge>
                </div>
              )}
              {claim?.status && (
                <div>
                  <p className="text-xs text-dark-500">Status</p>
                  <p className="text-sm text-dark-200 capitalize">{claim.status.replace(/_/g, ' ')}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Override type */}
        <Select
          label="Override Action"
          value={overrideType}
          onChange={(e) => { setOverrideType(e.target.value); setErrors(prev => ({ ...prev, overrideType: undefined })); }}
          placeholder="Select override action..."
          options={[
            { value: 'approve', label: 'Approve (Override to Approve)' },
            { value: 'reject', label: 'Reject (Override to Reject)' },
            { value: 'adjust', label: 'Approve with Adjusted Amount' },
          ]}
          error={errors.overrideType}
        />

        {/* Adjusted amount */}
        {overrideType === 'adjust' && (
          <Input
            label="Adjusted Amount (INR)"
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Enter approved amount..."
            error={errors.amount}
          />
        )}

        {/* Reason */}
        <div className="space-y-1">
          <label className="block text-sm text-dark-400">
            Override Reason <span className="text-rose-400">*</span>
          </label>
          <textarea
            value={reason}
            onChange={(e) => { setReason(e.target.value); setErrors(prev => ({ ...prev, reason: undefined })); }}
            placeholder="Provide a detailed reason for this override (min 10 characters)..."
            rows={3}
            className="w-full px-4 py-2.5 bg-dark-800 border border-dark-600 rounded-lg text-dark-100 placeholder-dark-500 focus:outline-none focus:ring-1 focus:border-accent-teal focus:ring-accent-teal transition-colors resize-none"
          />
          {errors.reason && <p className="text-xs text-rose-400">{errors.reason}</p>}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between pt-2 border-t border-dark-700">
          <div className="flex items-center gap-1.5 text-xs text-dark-500">
            <HiShieldCheck className="w-4 h-4" />
            <span>This override is audit-logged</span>
          </div>
          <div className="flex gap-3">
            <Button variant="secondary" onClick={handleClose}>Cancel</Button>
            <Button
              variant={overrideType === 'reject' ? 'danger' : 'primary'}
              onClick={handleConfirm}
              disabled={loading}
            >
              {loading ? 'Processing...' : `Override: ${overrideType || 'Select Action'}`}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
