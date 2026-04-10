import { useState } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import { formatCurrency } from '../../lib/formatters';

export default function DecisionDialog({ open, onClose, onConfirm, type = 'approve', claim, loading }) {
  const [amount, setAmount] = useState(claim?.aiResult?.approvedAmount || claim?.claimedAmount || '');
  const [remarks, setRemarks] = useState('');
  const [rejectReason, setRejectReason] = useState('');

  const isReject = type === 'reject';
  const isAdjust = type === 'adjust';

  const title = isReject
    ? 'Reject Claim'
    : isAdjust
      ? 'Adjust & Approve Claim'
      : 'Approve Claim';

  const rejectReasons = [
    { value: 'not_covered', label: 'Not covered under policy' },
    { value: 'exclusion', label: 'Policy exclusion applies' },
    { value: 'waiting_period', label: 'Waiting period not met' },
    { value: 'fraud', label: 'Suspected fraud' },
    { value: 'insufficient_docs', label: 'Insufficient documentation' },
    { value: 'policy_lapsed', label: 'Policy lapsed' },
    { value: 'pre_existing', label: 'Pre-existing condition' },
    { value: 'other', label: 'Other' },
  ];

  const handleConfirm = () => {
    const decision = {
      action: isReject ? 'rejected' : isAdjust ? 'adjusted' : 'approved',
      approvedAmount: isReject ? 0 : Number(amount),
      comments: remarks.trim(),
    };
    if (isReject) {
      decision.rejectionReason = rejectReason;
    }
    onConfirm(decision);
  };

  return (
    <Modal open={open} onClose={onClose} title={title} size="md">
      <div className="space-y-4">
        {/* Amount field for approve/adjust */}
        {!isReject && (
          <div>
            <label className="block text-sm text-dark-400 mb-1">Approved Amount</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-dark-500">Rs</span>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-dark-800 border border-dark-600 rounded-lg text-dark-100 font-mono focus:outline-none focus:border-accent-teal focus:ring-1 focus:ring-accent-teal"
                placeholder="Enter amount"
              />
            </div>
            {claim?.claimedAmount && (
              <p className="text-xs text-dark-500 mt-1">
                Claimed: {formatCurrency(claim.claimedAmount)}
                {isAdjust && amount && Number(amount) !== claim.claimedAmount && (
                  <span className={Number(amount) < claim.claimedAmount ? ' text-amber-400' : ' text-emerald-400'}>
                    {' '}({((Number(amount) / claim.claimedAmount) * 100).toFixed(1)}% of claimed)
                  </span>
                )}
              </p>
            )}
          </div>
        )}

        {/* Reject reason */}
        {isReject && (
          <Select
            label="Rejection Reason"
            options={rejectReasons}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Select a reason..."
          />
        )}

        {/* Remarks */}
        <div>
          <label className="block text-sm text-dark-400 mb-1">
            {isReject ? 'Rejection Notes' : 'Remarks'}
          </label>
          <textarea
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            rows={3}
            className="w-full px-4 py-2.5 bg-dark-800 border border-dark-600 rounded-lg text-sm text-dark-100 placeholder-dark-500 focus:outline-none focus:border-accent-teal focus:ring-1 focus:ring-accent-teal resize-none"
            placeholder={isReject ? 'Explain the reason for rejection...' : 'Add any notes for this decision...'}
          />
        </div>

        {/* Warning for reject */}
        {isReject && (
          <div className="flex items-start gap-2 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20">
            <span className="text-rose-400 text-sm font-medium">This action cannot be easily undone. The insurer and hospital will be notified of this rejection.</span>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button
            variant={isReject ? 'danger' : 'success'}
            onClick={handleConfirm}
            disabled={loading || (isReject && !rejectReason) || (!isReject && !amount)}
          >
            {loading ? 'Processing...' : title}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
