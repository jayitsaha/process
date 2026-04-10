import { HiCheckCircle, HiXCircle, HiExclamation, HiInformationCircle } from 'react-icons/hi';
import Badge from '../ui/Badge';
import Skeleton from '../ui/Skeleton';
import { formatCurrency } from '../../lib/formatters';
import { cn } from '../../lib/utils';

function VerdictBadge({ verdict }) {
  if (!verdict) return null;
  const v = verdict.toLowerCase();
  if (v.includes('approve') || v.includes('eligible')) {
    return (
      <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/25">
        <HiCheckCircle className="w-5 h-5 text-emerald-400" />
        <span className="text-sm font-semibold text-emerald-400">{verdict}</span>
      </div>
    );
  }
  if (v.includes('reject') || v.includes('not eligible') || v.includes('deny')) {
    return (
      <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-500/15 border border-rose-500/25">
        <HiXCircle className="w-5 h-5 text-rose-400" />
        <span className="text-sm font-semibold text-rose-400">{verdict}</span>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500/15 border border-amber-500/25">
      <HiExclamation className="w-5 h-5 text-amber-400" />
      <span className="text-sm font-semibold text-amber-400">{verdict}</span>
    </div>
  );
}

function CheckItem({ label, status, detail }) {
  const passed = status === true || status === 'passed' || status === 'met';
  const failed = status === false || status === 'failed' || status === 'not_met';

  return (
    <div className={cn(
      'flex items-start gap-3 px-3 py-2.5 rounded-lg border',
      passed ? 'bg-emerald-500/5 border-emerald-500/15' :
      failed ? 'bg-rose-500/5 border-rose-500/15' :
      'bg-amber-500/5 border-amber-500/15'
    )}>
      {passed ? (
        <HiCheckCircle className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
      ) : failed ? (
        <HiXCircle className="w-4 h-4 text-rose-400 mt-0.5 flex-shrink-0" />
      ) : (
        <HiExclamation className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
      )}
      <div className="flex-1 min-w-0">
        <span className="text-sm text-dark-200">{label}</span>
        {detail && <p className="text-xs text-dark-400 mt-0.5">{detail}</p>}
      </div>
    </div>
  );
}

export default function PolicyBrainResults({ data, loading }) {
  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-12">
        <p className="text-sm text-dark-500">Policy analysis not available yet</p>
        <p className="text-xs text-dark-600 mt-1">Results will appear once AI processing completes</p>
      </div>
    );
  }

  const checks = data.checks || data.policyChecks || [];
  const clauses = data.clauseReferences || data.clauses || [];
  const subLimits = data.applicableSubLimits || data.subLimits || data.sublimits || [];
  const waitingPeriod = data.waitingPeriodCheck || data.waitingPeriod || null;
  const coPay = data.coPayApplicable || data.coPay || null;

  return (
    <div className="space-y-5">
      {/* Verdict */}
      <VerdictBadge verdict={data.verdict || data.decision} />

      {/* Reasoning */}
      {(data.reasoning || data.explanation) && (
        <div>
          <h4 className="text-sm font-semibold text-dark-200 mb-2 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-accent-violet" />
            Reasoning
          </h4>
          <div className="glass p-4">
            {(data.reasoning || data.explanation || '').split('\n').map((line, i) => {
              if (!line.trim()) return <br key={i} />;
              const parts = line.split(/(\*\*[^*]+\*\*)/).map((p, j) =>
                p.startsWith('**') && p.endsWith('**')
                  ? <strong key={j} className="text-dark-100">{p.slice(2, -2)}</strong>
                  : <span key={j}>{p}</span>
              );
              if (line.trim().startsWith('- ')) {
                return <div key={i} className="flex items-start gap-2 ml-2 my-0.5"><span className="w-1 h-1 rounded-full bg-accent-teal mt-2 flex-shrink-0" /><span className="text-sm text-dark-300">{parts}</span></div>;
              }
              return <p key={i} className="text-sm text-dark-300 leading-relaxed">{parts}</p>;
            })}
          </div>
        </div>
      )}

      {/* Clause References */}
      {clauses.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-dark-200 mb-2 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-teal-400" />
            Clause References
          </h4>
          <div className="space-y-2">
            {clauses.map((clause, i) => (
              <div key={i} className="glass p-3 text-sm">
                <span className="text-accent-teal font-medium">{clause.clauseId || clause.id}: </span>
                <span className="text-dark-300">{clause.text || clause.description}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recommended Amount */}
      {data.recommendedAmount > 0 && (
        <div className="glass p-4 flex items-center justify-between">
          <span className="text-sm text-dark-400">Recommended Settlement Amount</span>
          <span className="text-lg font-bold text-accent-teal">{formatCurrency(data.recommendedAmount)}</span>
        </div>
      )}

      {/* Policy Checks */}
      {checks.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-dark-200 mb-2 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-accent-teal" />
            Policy Checks
          </h4>
          <div className="space-y-2">
            {checks.map((check, i) => (
              <CheckItem
                key={i}
                label={check.name || check.check || check.label}
                status={check.status || check.result}
                detail={check.detail || check.reason || check.description}
              />
            ))}
          </div>
        </div>
      )}

      {/* Waiting Period */}
      {waitingPeriod && (
        <div>
          <h4 className="text-sm font-semibold text-dark-200 mb-2 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
            Waiting Period Check
          </h4>
          <div className="glass p-4">
            <CheckItem
              label={`Waiting Period: ${waitingPeriod.passed === true ? 'Passed' : waitingPeriod.passed === false ? 'Failed' : 'Unknown'}`}
              status={waitingPeriod.passed === true ? 'pass' : waitingPeriod.passed === false ? 'fail' : undefined}
              detail={waitingPeriod.details || waitingPeriod.detail || ''}
            />
          </div>
        </div>
      )}

      {/* Co-Pay */}
      {coPay && (
        <div>
          <h4 className="text-sm font-semibold text-dark-200 mb-2 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-violet-400" />
            Co-Pay
          </h4>
          <div className="glass p-4">
            <CheckItem
              label={`Co-Pay: ${coPay.applicable ? coPay.percentage + '%' : 'Not Applicable'}`}
              status={coPay.applicable ? 'warn' : 'pass'}
              detail={coPay.reason || ''}
            />
          </div>
        </div>
      )}

      {/* Sub-Limits */}
      {subLimits.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-dark-200 mb-2 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            Sub-Limits
          </h4>
          <div className="glass overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-dark-700">
                  <th className="px-4 py-2 text-left text-xs font-medium text-dark-400 uppercase">Category</th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-dark-400 uppercase">Limit</th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-dark-400 uppercase">Claimed</th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-dark-400 uppercase">Allowed</th>
                </tr>
              </thead>
              <tbody>
                {subLimits.map((sl, i) => (
                  <tr key={i} className="border-b border-dark-800 last:border-0">
                    <td className="px-4 py-2 text-sm text-dark-200">{sl.category || sl.name}</td>
                    <td className="px-4 py-2 text-sm text-dark-300 text-right font-mono">{formatCurrency(sl.limit || sl.maxAmount)}</td>
                    <td className="px-4 py-2 text-sm text-dark-300 text-right font-mono">{formatCurrency(sl.claimed || sl.requestedAmount)}</td>
                    <td className="px-4 py-2 text-sm text-dark-200 text-right font-mono font-medium">
                      {formatCurrency(sl.allowed || sl.approvedAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Co-pay */}
      {data.coPay != null && (
        <div className="glass p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HiInformationCircle className="w-4 h-4 text-blue-400" />
            <span className="text-sm text-dark-300">Co-Pay Applicable</span>
          </div>
          <span className="text-sm font-semibold text-dark-200 font-mono">
            {typeof data.coPay === 'number' ? `${data.coPay}%` : data.coPay}
          </span>
        </div>
      )}

      {/* Clause References */}
      {clauses.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-dark-200 mb-2 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-dark-400" />
            Clause References
          </h4>
          <div className="space-y-2">
            {clauses.map((clause, i) => (
              <div key={i} className="glass p-3">
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant="default">{clause.section || clause.clauseNumber || `Clause ${i + 1}`}</Badge>
                  {clause.title && <span className="text-xs text-dark-300">{clause.title}</span>}
                </div>
                {clause.text && (
                  <p className="text-xs text-dark-400 italic">&ldquo;{clause.text}&rdquo;</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
