import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useProjectStore } from '@/ui/stores/projectStore';
import { Project } from '@/core/entities/Project';
import { ProgressBar } from '@/ui/components/ProgressBar';
import { getCompletionRateTextColor } from '@/ui/utils/completionColors';
import { ProjectIcon } from '@/ui/components/Icons';

interface ProjectListProps {
  /** Shown next to the section title, e.g. a "New project" button */
  headerAction?: ReactNode;
}

export default function ProjectList({ headerAction }: ProjectListProps = {}) {
  const { projects, isLoading } = useProjectStore();

  if (isLoading) {
    return (
      <p className="rounded-2xl border border-line bg-surface p-5 text-muted">
        Loading projects...
      </p>
    );
  }

  if (projects.length === 0) {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3 min-h-11">
          <h2 className="text-xl font-bold tracking-tight">My Projects</h2>
          {headerAction}
        </div>
        <p className="rounded-2xl border border-dashed border-stone-400 px-4 py-6 text-center text-base text-muted">
          No projects created yet.
        </p>
      </div>
    );
  }

  const sortedProjects = [...projects].sort((a, b) => {
    const rateDiff = b.getCompletionRate() - a.getCompletionRate();
    if (rateDiff !== 0) return rateDiff;
    const nameDiff = a.name.localeCompare(b.name);
    if (nameDiff !== 0) return nameDiff;
    return a.id.localeCompare(b.id);
  });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3 min-h-11">
        <h2 className="text-xl font-bold tracking-tight">My Projects</h2>
        {headerAction}
      </div>
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {sortedProjects.map((project: Project) => {
          const completionRate = project.getCompletionRate();
          return (
            <li
              key={project.id}
              data-testid="project-card"
              className="relative flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 shadow-sm transition-shadow hover:shadow-md focus-within:ring-2 focus-within:ring-project"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-project-soft text-project">
                <ProjectIcon className="h-5 w-5" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <Link
                    to={`/projects/${project.id}`}
                    className="text-base font-semibold text-ink break-words after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus:outline-none"
                  >
                    {project.name}
                  </Link>
                  <span
                    className={`text-sm font-bold ${getCompletionRateTextColor(completionRate)}`}
                  >
                    {completionRate}%
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold tracking-wide text-muted">
                    {project.code}
                  </span>
                  <ProgressBar completionRate={completionRate} />
                </div>
              </div>
              <svg
                className="h-5 w-5 shrink-0 text-stone-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M9 6l6 6-6 6" />
              </svg>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
