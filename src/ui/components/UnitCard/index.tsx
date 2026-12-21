import { Link } from 'react-router-dom';
import { Unit } from '@/core/entities/Unit';
import { ProgressBar } from '@/ui/components/ProgressBar';
import { UnitIcon } from '@/ui/components/Icons';
import { getCompletionRateTextColor } from '@/ui/utils/completionColors';

interface UnitCardProps {
  unit: Unit;
  /** Second line under the name, e.g. the project name or the full unit code */
  subtitle?: string;
  /** List the labels of the steps left as chips */
  showRemainingSteps?: boolean;
  /** Stronger border, used for units in the final stretch */
  highlighted?: boolean;
}

function CheckIcon({ className }: { className: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12l5 5 9-10" />
    </svg>
  );
}

/**
 * Unit card shared by the home and project pages. The whole card is clickable:
 * the name link stretches over the card, so its accessible name stays the unit name.
 */
export function UnitCard({
  unit,
  subtitle,
  showRemainingSteps = false,
  highlighted = false,
}: UnitCardProps) {
  const completionRate = unit.getCompletionRate();
  const isDone = unit.todos.length > 0 && completionRate === 100;
  const remainingSteps = unit.todos
    .filter((todo) => todo.status === 'TODO')
    .sort((a, b) => a.order - b.order);

  return (
    <li
      data-testid="unit-card"
      className={`relative flex flex-col gap-3 rounded-2xl bg-surface p-4 shadow-sm transition-shadow hover:shadow-md focus-within:ring-2 focus-within:ring-project ${
        highlighted ? 'border-2 border-unit' : 'border border-line'
      }`}
    >
      <div className="flex items-start gap-3">
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            isDone ? 'bg-green-100 text-green-700' : 'bg-unit-soft text-unit'
          }`}
        >
          {isDone ? <CheckIcon className="h-5 w-5" /> : <UnitIcon className="h-5 w-5" />}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <Link
            to={`/units/${unit.id}`}
            className="text-[17px] font-semibold leading-snug text-ink break-words after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus:outline-none"
          >
            {unit.name}
          </Link>
          {subtitle && <span className="text-sm text-muted">{subtitle}</span>}
        </div>
        <span
          className={`text-xl font-bold tracking-tight ${getCompletionRateTextColor(completionRate)}`}
        >
          {completionRate}%
        </span>
      </div>
      <ProgressBar completionRate={completionRate} size="md" />
      {showRemainingSteps && remainingSteps.length > 0 && (
        <div className="flex items-start gap-2">
          <span className="pt-1 text-sm font-semibold text-muted">Left:</span>
          <ul className="flex flex-wrap gap-1.5" aria-label="Steps left">
            {remainingSteps.map((todo) => (
              <li
                key={todo.id}
                className="rounded-full border border-line bg-ground px-2.5 py-1 text-sm font-medium text-ink"
              >
                {todo.label}
              </li>
            ))}
          </ul>
        </div>
      )}
    </li>
  );
}
