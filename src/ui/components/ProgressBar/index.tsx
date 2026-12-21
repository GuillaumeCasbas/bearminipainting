/**
 * Reusable ProgressBar component for MiniPaint application
 */

import { getCompletionRateColor, getCompletionRateTextColor } from '@/ui/utils/completionColors';

interface ProgressBarProps {
  className?: string;
  completionRate: number;
  withLabel?: boolean;
  size?: 'sm' | 'md';
}

export function ProgressBar({
  className = '',
  withLabel = false,
  completionRate,
  size = 'sm',
}: ProgressBarProps) {
  const height = size === 'md' ? 'h-2.5' : 'h-1.5';
  return (
    <div className="w-full">
      {withLabel ? (
        <div className={`font-bold ${getCompletionRateTextColor(completionRate)}`}>
          {completionRate}%
        </div>
      ) : null}
      <div className={`w-full ${height} bg-track rounded-full overflow-hidden ${className}`}>
        <div
          className={`${height} rounded-full ${getCompletionRateColor(completionRate)}`}
          style={{ width: `${completionRate}%` }}
          role="progressbar"
          aria-valuenow={completionRate}
          aria-valuemin={0}
          aria-valuemax={100}
        ></div>
      </div>
    </div>
  );
}
