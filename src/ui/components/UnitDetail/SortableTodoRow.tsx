import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Todo } from '@/core/entities/Todo';
import { Dropdown, DropdownItem } from '@/ui/components/Dropdown';
import { useIsDesktop } from '@/ui/hooks/useIsDesktop';

interface SortableTodoRowProps {
  todo: Todo;
  onToggle: () => void;
  onDelete: () => void;
  /** Reordering is off while done steps are hidden */
  reorderDisabled?: boolean;
}

function GripIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="9" cy="6" r="1.6" />
      <circle cx="15" cy="6" r="1.6" />
      <circle cx="9" cy="12" r="1.6" />
      <circle cx="15" cy="12" r="1.6" />
      <circle cx="9" cy="18" r="1.6" />
      <circle cx="15" cy="18" r="1.6" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
    </svg>
  );
}

function MoreIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="5" cy="12" r="1.8" />
      <circle cx="12" cy="12" r="1.8" />
      <circle cx="19" cy="12" r="1.8" />
    </svg>
  );
}

export function SortableTodoRow({
  todo,
  onToggle,
  onDelete,
  reorderDisabled = false,
}: SortableTodoRowProps) {
  const isDesktop = useIsDesktop();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: todo.id,
    disabled: reorderDisabled,
  });
  const isDone = todo.status === 'DONE';

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`flex items-center rounded-xl border border-line ${
        isDone ? 'bg-stone-50' : 'bg-surface'
      } ${isDragging ? 'relative z-10 opacity-80 shadow-lg ring-2 ring-project' : ''}`}
    >
      <label className="flex flex-1 min-w-0 min-h-14 items-center gap-3.5 pl-4 pr-2 cursor-pointer">
        <input
          type="checkbox"
          checked={isDone}
          onChange={onToggle}
          className="h-6 w-6 shrink-0 cursor-pointer accent-green-700"
        />
        <span
          className={`text-[17px] leading-snug break-words min-w-0 ${
            isDone ? 'line-through text-stone-500' : 'text-ink font-medium'
          }`}
        >
          {todo.label}
        </span>
      </label>
      <button
        type="button"
        {...attributes}
        {...listeners}
        disabled={reorderDisabled}
        className="flex h-12 w-11 shrink-0 items-center justify-center rounded-lg text-stone-500 touch-manipulation cursor-grab active:cursor-grabbing disabled:cursor-not-allowed disabled:text-stone-300"
        aria-label={`Drag to reorder ${todo.label}`}
        title="Drag to reorder"
      >
        <GripIcon />
      </button>
      <Dropdown
        position="bottom-end"
        className="mr-1"
        trigger={
          <button
            type="button"
            className="flex h-12 w-11 items-center justify-center rounded-lg text-muted hover:text-danger hover:bg-ground"
            aria-label={isDesktop ? `Delete ${todo.label}` : `More actions for ${todo.label}`}
            title={isDesktop ? 'Delete step' : 'More actions'}
          >
            {isDesktop ? <TrashIcon /> : <MoreIcon />}
          </button>
        }
      >
        <DropdownItem danger onClick={onDelete}>
          Delete this step
        </DropdownItem>
      </Dropdown>
    </li>
  );
}
