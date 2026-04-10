import { useState } from 'react';
import { HiDocument, HiCheck, HiX, HiEye, HiExclamation } from 'react-icons/hi';
import { cn } from '../../lib/utils';
import Badge from '../ui/Badge';

const docTypeLabels = {
  discharge_summary: 'Discharge Summary',
  hospital_bill: 'Hospital Bill',
  investigation_report: 'Investigation Report',
  prescription: 'Prescription',
  insurance_card: 'Insurance Card',
  id_proof: 'ID Proof',
  claim_form: 'Claim Form',
  pre_auth_form: 'Pre-Auth Form',
  medical_certificate: 'Medical Certificate',
  diagnostic_report: 'Diagnostic Report',
  pharmacy_bill: 'Pharmacy Bill',
  other: 'Other',
};

const requiredDocsByPhase = {
  pre_auth: ['pre_auth_form', 'hospital_bill', 'id_proof'],
  final_claim: ['claim_form', 'hospital_bill', 'discharge_summary', 'id_proof'],
};

export default function DocumentPanel({ documents = [], phase = 'pre_auth', requiredDocTypes, onViewDocument }) {
  const defaultRequired = requiredDocsByPhase[phase] || requiredDocsByPhase.pre_auth;
  const effectiveRequired = requiredDocTypes || defaultRequired;
  const [selectedId, setSelectedId] = useState(null);

  const uploadedTypes = documents.map(d => d.documentType || d.type || d.classification);
  const missingDocs = effectiveRequired.filter(t => !uploadedTypes.includes(t));

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-dark-200 uppercase tracking-wider">Documents</h3>
        <Badge variant={missingDocs.length > 0 ? 'rose' : 'emerald'}>
          {documents.length} uploaded
        </Badge>
      </div>

      {/* Checklist */}
      <div className="space-y-1 mb-4">
        {effectiveRequired.map((type) => {
          const found = documents.find(d => (d.documentType || d.type || d.classification) === type);
          return (
            <div
              key={type}
              className={cn(
                'flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs',
                found ? 'text-dark-300' : 'text-rose-400 bg-rose-500/10 border border-rose-500/20'
              )}
            >
              {found ? (
                <HiCheck className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
              ) : (
                <HiX className="w-3.5 h-3.5 text-rose-400 flex-shrink-0" />
              )}
              <span>{docTypeLabels[type] || type}</span>
              {!found && <span className="ml-auto text-[10px] text-rose-500 font-medium">MISSING</span>}
            </div>
          );
        })}
      </div>

      {/* Document list */}
      <div className="flex-1 overflow-y-auto space-y-1.5">
        {documents.map((doc) => (
          <button
            key={doc._id || doc.id}
            onClick={() => {
              setSelectedId(doc._id || doc.id);
              onViewDocument?.(doc);
            }}
            className={cn(
              'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all duration-200',
              'hover:bg-dark-700/50 group',
              selectedId === (doc._id || doc.id)
                ? 'bg-accent-teal/10 border border-accent-teal/20'
                : 'border border-transparent'
            )}
          >
            <div className="p-1.5 rounded bg-dark-700 group-hover:bg-dark-600">
              <HiDocument className="w-4 h-4 text-dark-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-dark-200 truncate">
                {doc.originalName || doc.fileName || doc.name || 'Document'}
              </p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[10px] text-dark-500 uppercase">
                  {docTypeLabels[doc.documentType || doc.type || doc.classification] || doc.documentType || doc.type || 'Unknown'}
                </span>
                {doc.ocrStatus === 'completed' && (
                  <Badge variant="teal" className="text-[9px] px-1.5 py-0">OCR</Badge>
                )}
              </div>
            </div>
            <HiEye className="w-4 h-4 text-dark-500 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
          </button>
        ))}

        {documents.length === 0 && (
          <div className="flex flex-col items-center py-8 text-center">
            <HiExclamation className="w-8 h-8 text-dark-600 mb-2" />
            <p className="text-sm text-dark-500">No documents uploaded</p>
          </div>
        )}
      </div>

      {/* Missing docs warning */}
      {missingDocs.length > 0 && (
        <div className="mt-3 p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20">
          <div className="flex items-center gap-2 mb-1">
            <HiExclamation className="w-4 h-4 text-rose-400" />
            <span className="text-xs font-medium text-rose-400">
              {missingDocs.length} required document{missingDocs.length > 1 ? 's' : ''} missing
            </span>
          </div>
          <p className="text-[11px] text-rose-400/70">
            {missingDocs.map(t => docTypeLabels[t] || t).join(', ')}
          </p>
        </div>
      )}
    </div>
  );
}
