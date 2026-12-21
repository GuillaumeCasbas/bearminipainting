import { getCompletionRateTextColor } from '@/ui/utils/completionColors';
import { ProgressBar } from '@/ui/components/ProgressBar';

interface ProgressSummaryProps {
  completionRate: number;
  /** Short status next to the rate, e.g. "2 steps left" */
  caption: string;
}

/** Large completion card used at the top of the unit and project pages. */
export function ProgressSummary({ completionRate, caption }: ProgressSummaryProps) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-line bg-surface px-4 py-3.5">
      <div className="flex items-baseline justify-between gap-3">
        <span
          className={`text-3xl font-bold tracking-tight ${getCompletionRateTextColor(completionRate)}`}
        >
          {completionRate}%
        </span>
        <span className="text-base font-semibold text-ink">{caption}</span>
      </div>
      <ProgressBar completionRate={completionRate} size="md" />
    </div>
  );
}
