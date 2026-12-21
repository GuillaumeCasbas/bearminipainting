import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Unit } from '@/core/entities/Unit';
import { Project } from '@/core/entities/Project';
import { useProjectContext } from '@/ui/contexts/projectContext';
import { UnitForm } from '@/ui/components/UnitForm';
import { useProjectStore } from '@/ui/stores/projectStore';
import { Modal } from '@/ui/components/Modal';
import { EditableName, EditableNameHandle } from '@/ui/components/EditableName';
import { PageHeader } from '@/ui/components/PageHeader';
import { DropdownItem } from '@/ui/components/Dropdown';
import { ProgressSummary } from '@/ui/components/ProgressSummary';
import { UnitCard } from '@/ui/components/UnitCard';
import { ProjectIcon } from '@/ui/components/Icons';

export function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<{ code: number; message: string } | null>(null);
  const [showUnitForm, setShowUnitForm] = useState<boolean>(false);
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
  const editableNameRef = useRef<EditableNameHandle>(null);

  const { getProjectByIdUseCase } = useProjectContext();
  const { addUnit, deleteProject, updateProjectName } = useProjectStore();

  useEffect(() => {
    const loadProject = async () => {
      if (!id) {
        setError({ code: 404, message: 'Project ID is missing' });
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        const project = await getProjectByIdUseCase.execute(id);
        if (!project) {
          setError({ code: 404, message: 'Project not found.' });
        } else {
          setProject(project);
        }
      } catch (err) {
        setError({ code: 500, message: 'Failed to load project details. Please try again.' });
      } finally {
        setIsLoading(false);
      }
    };

    loadProject();
  }, [id, getProjectByIdUseCase]);

  if (isLoading) {
    return (
      <div className="bg-surface rounded-2xl border border-line p-5">
        <p className="text-muted">Loading project details...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-surface rounded-2xl border border-line p-5">
        <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg
                className="h-5 w-5 text-red-500"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-red-700">Error {error.code}</p>
              <p className="text-sm text-red-700">{error.message}</p>
            </div>
          </div>
        </div>
        <Link
          to="/"
          className="inline-flex items-center min-h-11 px-4 rounded-lg text-base font-semibold text-white bg-ink hover:bg-stone-800"
        >
          Back to Projects
        </Link>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="bg-surface rounded-2xl border border-line p-5">
        <p className="text-muted">Project not found.</p>
        <Link
          to="/"
          className="inline-flex items-center min-h-11 px-4 rounded-lg text-base font-semibold text-white bg-ink hover:bg-stone-800 mt-4"
        >
          Back to Projects
        </Link>
      </div>
    );
  }

  const finishedCount = project.units.filter(
    (unit) => unit.todos.length > 0 && unit.getCompletionRate() === 100,
  ).length;
  const unitCountLabel = `${project.units.length} ${project.units.length === 1 ? 'unit' : 'units'}`;
  const sortedUnits = [...project.units].sort((a, b) => {
    const rateDiff = b.getCompletionRate() - a.getCompletionRate();
    if (rateDiff !== 0) return rateDiff;
    return a.name.localeCompare(b.name);
  });
  const unitSubtitle = (unit: Unit) => {
    const left = unit.todos.filter((todo) => todo.status === 'TODO').length;
    const status = unit.todos.length > 0 && left === 0 ? 'done' : `${left} left`;
    return `${project.code}-${unit.code} · ${status}`;
  };

  return (
    <div>
      <PageHeader
        back={{ to: '/', label: 'Home' }}
        crumbs={[{ label: 'Home', to: '/' }, { label: project.name }]}
        actionsLabel="Project actions"
        actions={
          <>
            <DropdownItem onClick={() => editableNameRef.current?.startEditing()}>
              Rename project
            </DropdownItem>
            <DropdownItem danger onClick={() => setShowDeleteModal(true)}>
              Delete project…
            </DropdownItem>
          </>
        }
      />

      {/* Project header */}
      <div className="mb-6 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-project-soft text-project">
            <ProjectIcon className="h-4 w-4" />
          </span>
          <span className="text-sm font-semibold tracking-wide text-muted">
            PROJECT · {project.code}
          </span>
        </div>
        <EditableName
          ref={editableNameRef}
          name={project.name}
          entityLabel="Project"
          showEditButton={false}
          onSave={(newName) => updateProjectName(project.id, newName)}
        />
        <ProgressSummary
          completionRate={project.getCompletionRate()}
          caption={`${unitCountLabel} · ${finishedCount} finished`}
        />
      </div>

      {/* Units */}
      <section aria-labelledby="project-units-title" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id="project-units-title" className="text-xl font-bold tracking-tight">
            Units
          </h2>
          <button
            type="button"
            onClick={() => setShowUnitForm(true)}
            className="inline-flex items-center gap-1.5 min-h-11 rounded-full border border-ink bg-surface pl-3 pr-4 text-base font-semibold text-ink hover:bg-ground"
          >
            <svg
              className="h-[18px] w-[18px]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
            Add unit
          </button>
        </div>
        {project.units.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-stone-400 px-4 py-6 text-center text-base text-muted">
            No units, please add new one to start your wonderful painting journey!
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {sortedUnits.map((unit) => (
              <UnitCard key={unit.id} unit={unit} subtitle={unitSubtitle(unit)} />
            ))}
          </ul>
        )}
      </section>

      {/* Add Unit Modal */}
      {showUnitForm && id && (
        <UnitForm
          onClose={() => setShowUnitForm(false)}
          onSubmit={async (name: string, code: string) => {
            const updatedProject = await addUnit(id, name, code);
            if (updatedProject) {
              setProject(updatedProject);
            }
          }}
        />
      )}

      {/* Delete Confirmation Modal */}
      {project && (
        <Modal
          isOpen={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          title="Confirm Deletion"
        >
          <p className="text-gray-700 mb-6">
            Warning: Deleting {project.name} will also delete its {project.units.length} units and
            all their steps. This action cannot be undone. Continue?
          </p>
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
            <button
              onClick={() => setShowDeleteModal(false)}
              className="min-h-11 px-4 rounded-lg border border-line bg-surface text-base font-medium text-ink hover:bg-ground transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={async () => {
                if (!id) {
                  return;
                }
                try {
                  await deleteProject(id);
                  navigate('/');
                } catch (error) {
                  // Error is already handled by the store (toast shown)
                  if (process.env.NODE_ENV === 'development') {
                    console.error('Failed to delete project:', error);
                  }
                }
              }}
              className="min-h-11 px-4 rounded-lg bg-danger text-base font-semibold text-white hover:bg-red-800 transition-colors"
            >
              Delete
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
