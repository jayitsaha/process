import { useState } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Select from '../ui/Select';

export default function QueryDialog({ open, onClose, onConfirm, claim, loading }) {
  const [queryTo, setQueryTo] = useState('hospital');
  const [category, setCategory] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [documentsRequested, setDocumentsRequested] = useState([]);

  const recipientOptions = [
    { value: 'hospital', label: 'Hospital' },
    { value: 'insurer', label: 'Insurer' },
    { value: 'patient', label: 'Patient / Policyholder' },
  ];

  const categoryOptions = [
    { value: 'missing_documents', label: 'Missing Documents' },
    { value: 'clarification', label: 'Clinical Clarification' },
    { value: 'billing_discrepancy', label: 'Billing Discrepancy' },
    { value: 'policy_confirmation', label: 'Policy Confirmation' },
    { value: 'additional_info', label: 'Additional Information Required' },
    { value: 'other', label: 'Other' },
  ];

  const docOptions = [
    { value: 'discharge_summary', label: 'Discharge Summary' },
    { value: 'investigation_report', label: 'Investigation Report' },
    { value: 'itemized_bill', label: 'Itemized Bill' },
    { value: 'medical_certificate', label: 'Medical Certificate' },
    { value: 'prescription', label: 'Prescription' },
    { value: 'diagnostic_report', label: 'Diagnostic Report' },
    { value: 'pre_auth_form', label: 'Pre-Auth Form' },
  ];

  const toggleDoc = (val) => {
    setDocumentsRequested(prev =>
      prev.includes(val) ? prev.filter(d => d !== val) : [...prev, val]
    );
  };

  const handleConfirm = () => {
    onConfirm({
      queryTo,
      category,
      subject: subject.trim(),
      message: message.trim(),
      documentsRequested,
    });
  };

  return (
    <Modal open={open} onClose={onClose} title="Raise Query" size="lg">
      <div className="space-y-4">
        {/* Recipient */}
        <Select
          label="Query To"
          options={recipientOptions}
          value={queryTo}
          onChange={(e) => setQueryTo(e.target.value)}
        />

        {/* Category */}
        <Select
          label="Category"
          options={categoryOptions}
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          placeholder="Select category..."
        />

        {/* Subject */}
        <div>
          <label className="block text-sm text-dark-400 mb-1">Subject</label>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full px-4 py-2.5 bg-dark-800 border border-dark-600 rounded-lg text-sm text-dark-100 placeholder-dark-500 focus:outline-none focus:border-accent-teal focus:ring-1 focus:ring-accent-teal"
            placeholder="Brief description of the query..."
          />
        </div>

        {/* Message */}
        <div>
          <label className="block text-sm text-dark-400 mb-1">Message</label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={4}
            className="w-full px-4 py-2.5 bg-dark-800 border border-dark-600 rounded-lg text-sm text-dark-100 placeholder-dark-500 focus:outline-none focus:border-accent-teal focus:ring-1 focus:ring-accent-teal resize-none"
            placeholder="Describe what information or documents you need..."
          />
        </div>

        {/* Documents Requested (for missing_documents) */}
        {category === 'missing_documents' && (
          <div>
            <label className="block text-sm text-dark-400 mb-2">Documents Requested</label>
            <div className="flex flex-wrap gap-2">
              {docOptions.map((doc) => (
                <button
                  key={doc.value}
                  onClick={() => toggleDoc(doc.value)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all duration-200 ${
                    documentsRequested.includes(doc.value)
                      ? 'bg-accent-teal/20 border-accent-teal/40 text-accent-teal'
                      : 'bg-dark-800 border-dark-600 text-dark-400 hover:border-dark-500'
                  }`}
                >
                  {doc.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Info banner */}
        <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
          <p className="text-xs text-blue-400">
            A query will put the claim on hold until a response is received. The SLA timer will be paused during this period.
          </p>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button
            variant="warning"
            onClick={handleConfirm}
            disabled={loading || !message.trim() || !category}
          >
            {loading ? 'Sending...' : 'Send Query'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
