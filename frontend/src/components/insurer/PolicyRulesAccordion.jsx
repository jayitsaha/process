import { useState } from 'react';
import { HiChevronDown, HiChevronRight, HiPencil } from 'react-icons/hi';
import { cn } from '../../lib/utils';
import RuleReviewCard from './RuleReviewCard';
import Button from '../ui/Button';

const categoryLabels = {
  sumInsuredTiers: 'Sum Insured Tiers',
  roomRentLimits: 'Room Rent Limits',
  coPay: 'Co-Pay Rules',
  waitingPeriods: 'Waiting Periods',
  exclusions: 'Exclusions',
  subLimits: 'Sub-Limits',
  daycareProcedures: 'Daycare Procedures',
  preAuthRequirements: 'Pre-Auth Requirements',
  claimDocumentChecklist: 'Document Checklist',
  coverage: 'Coverage Rules',
  limits: 'Sum Insured & Limits',
  waiting_period: 'Waiting Periods',
  copay: 'Co-pay & Deductibles',
  sub_limits: 'Sub-Limits',
  room_rent: 'Room Rent Limits',
  other: 'Other Rules',
};

const categoryColors = {
  sumInsuredTiers: 'from-amber-500/20 to-transparent',
  roomRentLimits: 'from-cyan-500/20 to-transparent',
  coPay: 'from-violet-500/20 to-transparent',
  waitingPeriods: 'from-blue-500/20 to-transparent',
  exclusions: 'from-rose-500/20 to-transparent',
  subLimits: 'from-orange-500/20 to-transparent',
  daycareProcedures: 'from-pink-500/20 to-transparent',
  preAuthRequirements: 'from-indigo-500/20 to-transparent',
  claimDocumentChecklist: 'from-emerald-500/20 to-transparent',
  coverage: 'from-emerald-500/20 to-transparent',
  other: 'from-gray-500/20 to-transparent',
};

function AccordionSection({ category, rules, onEdit }) {
  const [open, setOpen] = useState(false);
  const label = categoryLabels[category] || category.replace(/_/g, ' ');
  const gradientColor = categoryColors[category] || categoryColors.other;

  return (
    <div className="glass overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          'w-full flex items-center justify-between px-5 py-4 text-left',
          'hover:bg-glass-medium transition-all duration-200',
          open && `bg-gradient-to-r ${gradientColor}`
        )}
      >
        <div className="flex items-center gap-3">
          {open
            ? <HiChevronDown className="w-5 h-5 text-accent-teal transition-transform" />
            : <HiChevronRight className="w-5 h-5 text-dark-400 transition-transform" />
          }
          <div>
            <h3 className="text-sm font-semibold text-dark-200">{label}</h3>
            <p className="text-xs text-dark-500 mt-0.5">{rules.length} rule{rules.length !== 1 ? 's' : ''}</p>
          </div>
        </div>
        {onEdit && (
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => { e.stopPropagation(); onEdit(category); }}
            className="opacity-0 group-hover:opacity-100"
          >
            <HiPencil className="w-4 h-4" />
            Edit
          </Button>
        )}
      </button>
      {open && (
        <div className="px-5 pb-4 pt-2 space-y-3 animate-fade-in">
          {rules.map((rule, i) => (
            <RuleReviewCard key={rule.id || i} rule={rule} />
          ))}
          {rules.length === 0 && (
            <p className="text-sm text-dark-500 py-4 text-center">No rules defined in this category</p>
          )}
        </div>
      )}
    </div>
  );
}

export default function PolicyRulesAccordion({ rulesByCategory = {}, onEditCategory }) {
  const categories = Object.keys(rulesByCategory);

  if (categories.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-dark-400">No policy rules configured yet</p>
        <p className="text-xs text-dark-500 mt-1">Rules will appear here after onboarding is complete</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {categories.map((cat) => (
        <AccordionSection
          key={cat}
          category={cat}
          rules={rulesByCategory[cat]}
          onEdit={onEditCategory}
        />
      ))}
    </div>
  );
}
