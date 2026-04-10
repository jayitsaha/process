import Card from '../ui/Card';
import Badge from '../ui/Badge';
import Skeleton from '../ui/Skeleton';
import { formatCurrency, formatDate } from '../../lib/formatters';

function InfoRow({ label, value, mono = false }) {
  return (
    <div className="flex items-start justify-between py-1.5 border-b border-dark-800 last:border-0">
      <span className="text-xs text-dark-500">{label}</span>
      <span className={`text-sm text-dark-200 text-right ${mono ? 'font-mono' : ''}`}>
        {value || '-'}
      </span>
    </div>
  );
}

export default function OmniOCRResults({ data, loading }) {
  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-12">
        <p className="text-sm text-dark-500">OCR results not available yet</p>
        <p className="text-xs text-dark-600 mt-1">Results will appear once AI processing completes</p>
      </div>
    );
  }

  const patient = data.patientInfo || data.patient || {};
  const clinical = data.clinicalInfo || data.clinical || {};
  const financial = data.financialInfo || data.financial || {};
  const lineItems = financial.lineItems || data.lineItems || data.items || [];

  return (
    <div className="space-y-5">
      {/* Patient Info */}
      <div>
        <h4 className="text-sm font-semibold text-dark-200 mb-3 flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-accent-teal" />
          Patient Information
        </h4>
        <div className="glass p-4 space-y-0.5">
          <InfoRow label="Name" value={patient.name} />
          <InfoRow label="Age / Gender" value={[patient.age, patient.gender].filter(Boolean).join(' / ')} />
          <InfoRow label="Policy Number" value={patient.policyNumber} mono />
          <InfoRow label="Member ID" value={patient.memberId} mono />
          <InfoRow label="Admission Date" value={formatDate(patient.admissionDate || clinical.admissionDate)} />
          <InfoRow label="Discharge Date" value={formatDate(patient.dischargeDate || clinical.dischargeDate)} />
          <InfoRow label="Hospital" value={patient.hospital || data.hospital} />
        </div>
      </div>

      {/* Clinical Info */}
      <div>
        <h4 className="text-sm font-semibold text-dark-200 mb-3 flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-accent-violet" />
          Clinical Information
        </h4>
        <div className="glass p-4 space-y-0.5">
          <InfoRow label="Diagnosis" value={clinical.diagnosis || clinical.primaryDiagnosis} />
          <InfoRow label="ICD Code" value={clinical.icdCode} mono />
          <InfoRow label="Procedure" value={clinical.procedure || clinical.treatmentType} />
          <InfoRow label="Room Type" value={clinical.roomType} />
          <InfoRow label="Days of Stay" value={clinical.daysOfStay || clinical.los} />
          <InfoRow label="Treating Doctor" value={clinical.doctor || clinical.treatingDoctor} />
          {clinical.complications && (
            <InfoRow label="Complications" value={clinical.complications} />
          )}
        </div>
      </div>

      {/* Line Items Table */}
      {lineItems.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-dark-200 mb-3 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            Extracted Line Items
            <Badge variant="amber">{lineItems.length} items</Badge>
          </h4>
          <div className="glass overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-dark-700">
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-dark-400 uppercase">Description</th>
                    <th className="px-4 py-2.5 text-right text-xs font-medium text-dark-400 uppercase">Qty</th>
                    <th className="px-4 py-2.5 text-right text-xs font-medium text-dark-400 uppercase">Rate</th>
                    <th className="px-4 py-2.5 text-right text-xs font-medium text-dark-400 uppercase">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {lineItems.map((item, i) => (
                    <tr key={i} className="border-b border-dark-800 last:border-0">
                      <td className="px-4 py-2 text-sm text-dark-200">{item.description || item.name}</td>
                      <td className="px-4 py-2 text-sm text-dark-300 text-right font-mono">{item.quantity || item.qty || 1}</td>
                      <td className="px-4 py-2 text-sm text-dark-300 text-right font-mono">{formatCurrency(item.rate || item.unitPrice)}</td>
                      <td className="px-4 py-2 text-sm text-dark-200 text-right font-mono font-medium">{formatCurrency(item.amount || item.total)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-dark-600">
                    <td colSpan={3} className="px-4 py-2.5 text-sm font-semibold text-dark-300 text-right">Total</td>
                    <td className="px-4 py-2.5 text-sm font-bold text-dark-100 text-right font-mono">
                      {formatCurrency(lineItems.reduce((sum, item) => sum + (item.amount || item.total || 0), 0))}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Raw confidence */}
      {data.confidence && (
        <div className="flex items-center gap-2 pt-2">
          <span className="text-xs text-dark-500">OCR Confidence:</span>
          <div className="flex-1 h-1.5 bg-dark-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-accent-teal to-emerald-400 rounded-full transition-all"
              style={{ width: `${data.confidence}%` }}
            />
          </div>
          <span className="text-xs text-dark-400 font-mono">{data.confidence}%</span>
        </div>
      )}
    </div>
  );
}
