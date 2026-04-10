import { HiArrowDown, HiArrowUp, HiMinus } from 'react-icons/hi';
import Badge from '../ui/Badge';
import Skeleton from '../ui/Skeleton';
import { formatCurrency } from '../../lib/formatters';
import { cn } from '../../lib/utils';

export default function SettlementBreakdown({ data, loading }) {
  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-12">
        <p className="text-sm text-dark-500">Settlement breakdown not available yet</p>
        <p className="text-xs text-dark-600 mt-1">Results will appear once AI processing completes</p>
      </div>
    );
  }

  const lineItems = data.lineItems || data.items || data.breakdown || [];
  const totals = data.totals || {};
  const totalClaimed = totals.claimed || data.totalClaimed || lineItems.reduce((s, i) => s + (i.claimed || i.requestedAmount || 0), 0);
  const totalAllowed = totals.allowed || data.totalAllowed || lineItems.reduce((s, i) => s + (i.allowed || i.approvedAmount || 0), 0);
  const coPay = data.coPay || data.coPayAmount || 0;
  const coPayPercent = data.coPayPercent || data.coPayPercentage || 0;
  const deductions = data.deductions || totalClaimed - totalAllowed;
  const netPayable = data.netPayable || totalAllowed - coPay;

  return (
    <div className="space-y-5">
      {/* Line Items Table */}
      {lineItems.length > 0 && (
        <div className="glass overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-dark-700">
                  <th className="px-4 py-3 text-left text-xs font-medium text-dark-400 uppercase">Description</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-dark-400 uppercase">Claimed</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-dark-400 uppercase">Allowed</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-dark-400 uppercase">Reason</th>
                </tr>
              </thead>
              <tbody>
                {lineItems.map((item, i) => {
                  const claimed = item.claimed || item.requestedAmount || 0;
                  const allowed = item.allowed || item.approvedAmount || 0;
                  const diff = allowed - claimed;

                  return (
                    <tr key={i} className="border-b border-dark-800 last:border-0 hover:bg-dark-800/30">
                      <td className="px-4 py-2.5 text-sm text-dark-200">
                        {item.lineItem || item.description || item.name || item.category}
                      </td>
                      <td className="px-4 py-2.5 text-sm text-dark-300 text-right font-mono">
                        {formatCurrency(claimed)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <span className={cn(
                            'text-sm font-mono font-medium',
                            diff < 0 ? 'text-amber-400' : diff > 0 ? 'text-emerald-400' : 'text-dark-200'
                          )}>
                            {formatCurrency(allowed)}
                          </span>
                          {diff < 0 && <HiArrowDown className="w-3 h-3 text-amber-400" />}
                          {diff > 0 && <HiArrowUp className="w-3 h-3 text-emerald-400" />}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-dark-400 max-w-[200px]">
                        {item.reason || item.remark || (diff === 0 ? 'Full amount allowed' : '')}
                        {diff < 0 && !item.reason && (
                          <span className="text-amber-400/80">Reduced by {formatCurrency(Math.abs(diff))}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Totals Summary */}
      <div className="glass p-5 space-y-3">
        <div className="flex items-center justify-between py-1.5 border-b border-dark-700">
          <span className="text-sm text-dark-400">Total Claimed</span>
          <span className="text-sm text-dark-200 font-mono">{formatCurrency(totalClaimed)}</span>
        </div>
        <div className="flex items-center justify-between py-1.5 border-b border-dark-700">
          <span className="text-sm text-dark-400">Total Allowed</span>
          <span className="text-sm text-dark-200 font-mono font-medium">{formatCurrency(totalAllowed)}</span>
        </div>
        {deductions > 0 && (
          <div className="flex items-center justify-between py-1.5 border-b border-dark-700">
            <span className="text-sm text-amber-400">Deductions</span>
            <span className="text-sm text-amber-400 font-mono">-{formatCurrency(deductions)}</span>
          </div>
        )}
        {coPayPercent > 0 && (
          <div className="flex items-center justify-between py-1.5 border-b border-dark-700">
            <span className="text-sm text-dark-400">Co-Pay ({coPayPercent}%)</span>
            <span className="text-sm text-dark-300 font-mono">-{formatCurrency(coPay)}</span>
          </div>
        )}
        <div className="flex items-center justify-between py-2 mt-1 border-t border-dark-600">
          <span className="text-base font-semibold text-dark-200">Net Payable</span>
          <span className="text-lg font-bold text-accent-teal font-mono">{formatCurrency(netPayable)}</span>
        </div>
      </div>

      {/* Savings indicator */}
      {totalClaimed > 0 && deductions > 0 && (
        <div className="flex items-center justify-center gap-2 text-xs text-dark-500">
          <span>Settlement ratio:</span>
          <Badge variant={totalAllowed / totalClaimed > 0.8 ? 'emerald' : totalAllowed / totalClaimed > 0.5 ? 'amber' : 'rose'}>
            {((totalAllowed / totalClaimed) * 100).toFixed(1)}%
          </Badge>
        </div>
      )}
    </div>
  );
}
