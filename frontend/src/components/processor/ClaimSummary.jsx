import { HiLightningBolt } from 'react-icons/hi';
import Skeleton from '../ui/Skeleton';
import Badge from '../ui/Badge';

function renderMarkdown(text) {
  if (!text) return null;
  // Split into lines and render each
  const lines = text.split('\n');
  return lines.map((line, i) => {
    const trimmed = line.trim();
    if (!trimmed) return <br key={i} />;

    // Render bold **text**
    const parts = trimmed.split(/(\*\*[^*]+\*\*)/).map((part, j) =>
      part.startsWith('**') && part.endsWith('**')
        ? <strong key={j} className="text-dark-100 font-semibold">{part.slice(2, -2)}</strong>
        : <span key={j}>{part}</span>
    );

    // Bullet point
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      return (
        <div key={i} className="flex items-start gap-2 ml-2 my-0.5">
          <span className="w-1.5 h-1.5 rounded-full bg-accent-teal mt-1.5 flex-shrink-0" />
          <span>{parts.slice(0).map((p, k) => typeof p === 'string' ? p.replace(/^[-*]\s/, '') : p)}</span>
        </div>
      );
    }

    // Heading (lines ending with :)
    if (trimmed.endsWith(':') && trimmed.length < 60 && !trimmed.includes('₹')) {
      return <p key={i} className="text-sm font-semibold text-dark-200 mt-3 mb-1">{parts}</p>;
    }

    return <p key={i} className="text-sm text-dark-300 leading-relaxed">{parts}</p>;
  });
}

export default function ClaimSummary({ data, loading }) {
  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-12">
        <p className="text-sm text-dark-500">AI summary not available yet</p>
        <p className="text-xs text-dark-600 mt-1">Summary will be generated after all AI engines complete</p>
      </div>
    );
  }

  const summary = typeof data === 'string' ? data : data.summary || data.text || '';
  const keyPoints = data.keyPoints || data.highlights || [];
  const recommendations = data.recommendations || [];

  return (
    <div className="space-y-5">
      {/* AI Generated badge */}
      <div className="flex items-center gap-2">
        <HiLightningBolt className="w-4 h-4 text-accent-violet" />
        <span className="text-xs text-dark-500 uppercase tracking-wider font-medium">AI-Generated Summary</span>
      </div>

      {/* Main summary text */}
      {summary && (
        <div className="glass p-5 space-y-1">
          {renderMarkdown(summary)}
        </div>
      )}

      {/* Key Points */}
      {keyPoints.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-dark-200 mb-3 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-accent-teal" />
            Key Points
          </h4>
          <ul className="space-y-2">
            {keyPoints.map((point, i) => (
              <li key={i} className="flex items-start gap-3 px-3 py-2 rounded-lg bg-dark-800/50 border border-dark-700">
                <span className="w-5 h-5 rounded-full bg-accent-teal/20 text-accent-teal text-xs flex items-center justify-center flex-shrink-0 mt-0.5 font-medium">
                  {i + 1}
                </span>
                <span className="text-sm text-dark-300">{typeof point === 'string' ? point : point.text || point.point}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-dark-200 mb-3 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            Recommendations
          </h4>
          <div className="space-y-2">
            {recommendations.map((rec, i) => (
              <div key={i} className="flex items-start gap-3 px-3 py-2 rounded-lg bg-amber-500/5 border border-amber-500/15">
                <Badge variant="amber" className="flex-shrink-0 mt-0.5">{i + 1}</Badge>
                <span className="text-sm text-dark-300">{typeof rec === 'string' ? rec : rec.text || rec.recommendation}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
