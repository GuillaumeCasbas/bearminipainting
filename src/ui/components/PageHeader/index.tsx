import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useIsDesktop } from '@/ui/hooks/useIsDesktop';
import { Dropdown } from '@/ui/components/Dropdown';

export interface Crumb {
  label: string;
  to?: string;
}

interface PageHeaderProps {
  /** Parent page, shown as a back link on small screens */
  back: { to: string; label: string };
  /** Full trail, shown as a breadcrumb on large screens (last item = current page) */
  crumbs: Crumb[];
  /** Accessible name of the actions menu button, e.g. "Unit actions" */
  actionsLabel: string;
  /** DropdownItem elements */
  actions: ReactNode;
}

function ChevronLeft() {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15 6l-6 6 6 6" />
    </svg>
  );
}

function MoreIcon() {
  return (
    <svg className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="12" cy="5" r="1.8" />
      <circle cx="12" cy="12" r="1.8" />
      <circle cx="12" cy="19" r="1.8" />
    </svg>
  );
}

export function PageHeader({ back, crumbs, actionsLabel, actions }: PageHeaderProps) {
  const isDesktop = useIsDesktop();

  return (
    <div className="flex items-center justify-between gap-2 mb-4 -mt-1">
      {isDesktop ? (
        <nav aria-label="Breadcrumb" className="min-w-0">
          <ol className="flex flex-wrap items-center gap-x-2 text-base">
            {crumbs.map((crumb, index) => (
              <li key={`${crumb.label}-${index}`} className="flex items-center gap-2 min-w-0">
                {index > 0 && (
                  <span aria-hidden="true" className="text-muted">
                    /
                  </span>
                )}
                {crumb.to ? (
                  <Link to={crumb.to} className="font-medium text-project hover:underline">
                    {crumb.label}
                  </Link>
                ) : (
                  <span aria-current="page" className="text-muted truncate">
                    {crumb.label}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </nav>
      ) : (
        <Link
          to={back.to}
          className="-ml-2 inline-flex items-center gap-1 min-h-11 pl-1 pr-3 rounded-lg text-base font-medium text-project hover:bg-surface min-w-0"
        >
          <ChevronLeft />
          <span className="truncate">{back.label}</span>
        </Link>
      )}
      <Dropdown
        position="bottom-end"
        trigger={
          <button
            type="button"
            aria-label={actionsLabel}
            className="inline-flex items-center justify-center h-11 w-11 shrink-0 rounded-lg border border-line bg-surface text-ink hover:bg-ground transition-colors"
          >
            <MoreIcon />
          </button>
        }
      >
        {actions}
      </Dropdown>
    </div>
  );
}
