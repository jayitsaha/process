import { cn } from '../../lib/utils';
import Badge from '../ui/Badge';
import { HiCheckCircle, HiXCircle, HiInformationCircle } from 'react-icons/hi';

function formatValue(value) {
  if (value === null || value === undefined) return '-';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') {
    if (value >= 1000) return `Rs ${value.toLocaleString('en-IN')}`;
    return String(value);
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return 'None';
    if (typeof value[0] === 'string') return value.join(', ');
    return `${value.length} items`;
  }
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

// Human-readable labels for common field names
const fieldLabels = {
  tierName: 'Tier',
  minAmount: 'Min Amount',
  maxAmount: 'Max Amount',
  limitType: 'Limit Type',
  value: 'Value',
  icuMultiplier: 'ICU Multiplier',
  condition: 'Condition',
  percentage: 'Percentage',
  durationMonths: 'Duration (Months)',
  details: 'Details',
  code: 'Code',
  description: 'Description',
  category: 'Category',
  procedureCategory: 'Procedure',
  name: 'Name',
  mandatory: 'Mandatory',
  docType: 'Document Type',
  mandatoryForAll: 'Mandatory for All',
  bypassThreshold: 'Bypass Threshold',
  documentsRequired: 'Documents Required',
};

// Skip internal/noisy fields
const skipFields = ['_id', '__v', 'id'];

export default function RuleReviewCard({ rule, className }) {
  if (!rule || typeof rule !== 'object') return null;

  // Extract a display title from common fields
  const title = rule.tierName || rule.condition || rule.procedureCategory
    || rule.code || rule.name || rule.docType || null;

  // Extract a subtitle/description
  const subtitle = rule.description || rule.details || null;

  // Get all displayable key-value pairs
  const entries = Object.entries(rule).filter(
    ([key]) => !skipFields.includes(key) && key !== 'description' && key !== 'details'
  );

  return (
    <div className={cn(
      'glass p-4 hover:bg-glass-medium transition-all duration-200',
      className
    )}>
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-lg bg-dark-800 flex-shrink-0">
          <HiInformationCircle className="w-4 h-4 text-accent-teal" />
        </div>
        <div className="flex-1 min-w-0">
          {title && (
            <div className="flex items-center gap-2 mb-1">
              <h4 className="text-sm font-medium text-dark-200">{title}</h4>
              <Badge variant="teal" className="flex-shrink-0">rule</Badge>
            </div>
          )}
          {subtitle && (
            <p className="text-xs text-dark-400 mb-2">{subtitle}</p>
          )}
          <div className="space-y-1">
            {entries.map(([key, val]) => {
              // Skip the title field since we already show it
              if (val === title && (key === 'tierName' || key === 'condition' || key === 'procedureCategory' || key === 'code' || key === 'name' || key === 'docType')) return null;

              const label = fieldLabels[key] || key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase());

              return (
                <div key={key} className="flex items-center justify-between text-xs gap-4">
                  <span className="text-dark-500">{label}</span>
                  <span className="text-dark-300 font-medium text-right">{formatValue(val)}</span>
                </div>
              );
            }).filter(Boolean)}
          </div>
        </div>
      </div>
    </div>
  );
}
