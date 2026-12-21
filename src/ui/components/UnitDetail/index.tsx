import { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable';
import { useProjectContext } from '@/ui/contexts/projectContext';
import { useProjectStore } from '@/ui/stores/projectStore';
import { useUiPreferencesStore } from '@/ui/stores/uiPreferencesStore';
import { UnitNotFoundError, OrphanedUnitError } from '@/core/errors';
import { ProgressSummary } from '@/ui/components/ProgressSummary';
import { SortableTodoRow } from '@/ui/components/UnitDetail/SortableTodoRow';
import { Modal } from '@/ui/components/Modal';
import { EditableName, EditableNameHandle } from '@/ui/components/EditableName';
import { UnitNotes } from '@/ui/components/UnitDetail/UnitNotes';
import { PageHeader } from '@/ui/components/PageHeader';
import { DropdownItem } from '@/ui/components/Dropdown';
import { ToggleDoneTodos } from '@/ui/components/ToggleDoneTodos';

export function UnitDetail() {
  const { unitId } = useParams<{ unitId: string }>();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<{ code: number; message: string } | null>(null);

  const { getUnitByIdUseCase, getProjectByIdUseCase } = useProjectContext();
  const {
    projects,
    toggleTodoStatus,
    addTodo,
    deleteTodo,
    deleteUnit,
    reorderTodos,
    updateUnitName,
    updateUnitNotes,
  } = useProjectStore();
  const { hideDoneTodos } = useUiPreferencesStore();
  const [newTodoLabel, setNewTodoLabel] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
  const newTodoInputRef = useRef<HTMLInputElement>(null);
  const editableNameRef = useRef<EditableNameHandle>(null);

  // Mouse drags start after a small move; touch drags need a short press on the
  // handle so that scrolling the page never moves a step by accident.
  const sensors = useSensors(
    useSensor(MouseSensor, {
      activationConstraint: { distance: 8 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 250, tolerance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  // Find unit and project from store
  const unit = useMemo(() => {
    if (!unitId) return null;
    for (const project of projects) {
      const foundUnit = project.units.find((u) => u.id === unitId);
      if (foundUnit) return foundUnit;
    }
    return null;
  }, [unitId, projects]);

  const project = useMemo(() => {
    if (!unit) return null;
    return projects.find((p) => p.id === unit.projectId) ?? null;
  }, [unit, projects]);

  const handleAddTodo = async () => {
    if (!newTodoLabel.trim() || !unit) return;

    await addTodo(unit.id, newTodoLabel);
    setNewTodoLabel('');

    // Auto-focus the input for quick addition of multiple todos
    setTimeout(() => {
      if (newTodoInputRef.current) {
        newTodoInputRef.current.focus();
      }
    }, 0);
  };

  useEffect(() => {
    const loadUnitDetails = async () => {
      if (!unitId) {
        setError({ code: 404, message: 'Unit not found.' });
        setIsLoading(false);
        return;
      }

      // If unit is already in store, no need to load
      if (unit) {
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);

        // Load unit
        const unitData = await getUnitByIdUseCase.execute(unitId);

        // Load parent project for full code and name display
        const projectData = await getProjectByIdUseCase.execute(unitData.projectId);

        if (!projectData) {
          // Parent project no longer exists (BEA-20 basic handling)
          const orphanedError = new OrphanedUnitError(unitData.id, unitData.projectId);
          setError({ code: 404, message: orphanedError.message });
        }
      } catch (err) {
        if (err instanceof UnitNotFoundError) {
          setError({ code: 404, message: err.message });
        } else {
          setError({
            code: 500,
            message: 'Failed to load unit details. Please try again.',
          });
        }
      } finally {
        setIsLoading(false);
      }
    };

    loadUnitDetails();
  }, [unitId, getUnitByIdUseCase, getProjectByIdUseCase, unit]);

  if (isLoading) {
    return (
      <div className="bg-surface rounded-2xl border border-line p-5">
        <p className="text-muted">Loading unit details...</p>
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
          Back to Home
        </Link>
      </div>
    );
  }

  if (!unit || !project) {
    return (
      <div className="bg-surface rounded-2xl border border-line p-5">
        <p className="text-muted">Unit details not available.</p>
        <Link
          to="/"
          className="inline-flex items-center min-h-11 px-4 rounded-lg text-base font-semibold text-white bg-ink hover:bg-stone-800 mt-4"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  // Sort todos by order (ascending) for display
  const sortedTodos = [...unit.todos].sort((a, b) => a.order - b.order);
  const completionRate = unit.getCompletionRate();
  const remainingCount = sortedTodos.filter((t) => t.status !== 'DONE').length;
  const isFinished = sortedTodos.length > 0 && remainingCount === 0;
  const progressCaption = isFinished
    ? 'All done'
    : `${remainingCount} ${remainingCount === 1 ? 'step' : 'steps'} left`;

  // Filtered todos for display: hide DONE todos when the toggle is on
  const visibleTodos = hideDoneTodos ? sortedTodos.filter((t) => t.status !== 'DONE') : sortedTodos;

  const todoRows = (todos: typeof sortedTodos) => (
    <ol className="flex flex-col gap-2">
      {todos.map((todo) => (
        <SortableTodoRow
          key={todo.id}
          todo={todo}
          reorderDisabled={hideDoneTodos}
          onToggle={() => toggleTodoStatus(unit.id, todo.id)}
          onDelete={() => deleteTodo(unit.id, todo.id)}
        />
      ))}
    </ol>
  );

  return (
    <div>
      <PageHeader
        back={{ to: `/projects/${project.id}`, label: project.name }}
        crumbs={[
          { label: 'Home', to: '/' },
          { label: project.name, to: `/projects/${project.id}` },
          { label: unit.name },
        ]}
        actionsLabel="Unit actions"
        actions={
          <>
            <DropdownItem onClick={() => editableNameRef.current?.startEditing()}>
              Rename unit
            </DropdownItem>
            <DropdownItem danger onClick={() => setShowDeleteModal(true)}>
              Delete unit…
            </DropdownItem>
          </>
        }
      />

      {/* Unit header */}
      <div className="mb-5 flex flex-col items-start gap-2">
        <span className="rounded-full border border-line bg-surface px-2.5 py-1 text-sm font-semibold tracking-wide text-muted">
          {project.code}-{unit.code}
        </span>
        <div className="w-full">
          <EditableName
            ref={editableNameRef}
            name={unit.name}
            entityLabel="Unit"
            showEditButton={false}
            onSave={(newName) => updateUnitName(unit.id, newName)}
          />
        </div>
      </div>

      {/* Mobile: progress, steps, notes. Desktop: steps | progress + notes */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:items-start">
        <div className="md:col-start-2 md:row-start-1">
          <ProgressSummary completionRate={completionRate} caption={progressCaption} />
        </div>

        <section
          aria-labelledby="unit-steps-title"
          className="flex flex-col gap-3 md:col-start-1 md:row-start-1 md:row-span-2"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 id="unit-steps-title" className="text-xl font-bold tracking-tight text-ink">
              Steps
            </h2>
            <ToggleDoneTodos />
          </div>

          {isFinished && (
            <div className="rounded-2xl bg-green-100 px-4 py-5 text-center text-green-900">
              <p className="text-xl font-bold">Ready for the shelf</p>
              <p className="text-base">Every step is done. Nice work!</p>
            </div>
          )}

          {sortedTodos.length === 0 ? (
            <p className="text-base text-muted">No steps yet. Add the first one below.</p>
          ) : visibleTodos.length === 0 ? null : hideDoneTodos ? (
            <>
              <p className="text-sm text-muted">Show done steps to reorder.</p>
              {todoRows(visibleTodos)}
            </>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={(event: DragEndEvent) => {
                const { active, over } = event;
                if (!over || active.id === over.id) return;
                const oldIndex = sortedTodos.findIndex((t) => t.id === active.id);
                const newIndex = sortedTodos.findIndex((t) => t.id === over.id);
                if (oldIndex === -1 || newIndex === -1) return;
                const reordered = arrayMove(sortedTodos, oldIndex, newIndex);
                reorderTodos(
                  unit.id,
                  reordered.map((t) => t.id),
                );
              }}
            >
              <SortableContext
                items={sortedTodos.map((t) => t.id)}
                strategy={verticalListSortingStrategy}
              >
                {todoRows(sortedTodos)}
              </SortableContext>
            </DndContext>
          )}

          {/* Add a step */}
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              handleAddTodo();
            }}
          >
            <input
              type="text"
              value={newTodoLabel}
              onChange={(e) => setNewTodoLabel(e.target.value)}
              ref={newTodoInputRef}
              placeholder="Add a step…"
              autoComplete="off"
              className="flex-1 min-w-0 h-13 px-4 rounded-xl border border-dashed border-stone-400 bg-transparent text-base placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-project focus:border-solid focus:bg-surface"
              aria-label="Add a step"
            />
            <button
              type="submit"
              disabled={!newTodoLabel.trim()}
              className="h-13 px-5 rounded-xl bg-ink text-base font-semibold text-white hover:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Add
            </button>
          </form>
        </section>

        <div className="md:col-start-2 md:row-start-2">
          <UnitNotes unit={unit} onSave={(newNotes) => updateUnitNotes(unit.id, newNotes)} />
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {unit && project && (
        <Modal
          isOpen={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          title="Confirm Deletion"
        >
          <p className="text-gray-700 mb-2">
            Are you sure you want to delete this unit? This action cannot be undone.
          </p>
          <p className="text-sm text-red-600 mb-6">
            Warning: All steps in this unit will also be deleted.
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
                try {
                  await deleteUnit(unit.id);
                  navigate(`/projects/${project.id}`);
                } catch (error) {
                  setShowDeleteModal(false);
                  if (process.env.NODE_ENV === 'development') {
                    console.error('Failed to delete unit:', error);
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
