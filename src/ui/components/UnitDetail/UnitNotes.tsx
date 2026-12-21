import { useState } from 'react';
import { Unit } from '@/core/entities/Unit';
import { UNIT_NOTES_MAX_LENGTH } from '@/core/constants/unit-notes';
import { RenderMarkdown } from '@/ui/components/RenderMarkdown';

interface UnitNotesProps {
  unit: Unit;
  onSave: (newNotes: string) => Promise<boolean>;
}

export function UnitNotes({ unit, onSave }: UnitNotesProps) {
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [editedNotes, setEditedNotes] = useState<string>('');

  const startEditing = () => {
    setEditedNotes(unit.notes);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setEditedNotes('');
  };

  const save = async () => {
    const success = await onSave(editedNotes);
    if (success) {
      setIsEditing(false);
      setEditedNotes('');
    }
  };

  const title = (
    <h2 id="unit-notes-title" className="text-xl font-bold tracking-tight text-ink">
      Notes
    </h2>
  );

  if (isEditing) {
    return (
      <section aria-labelledby="unit-notes-title" className="flex flex-col gap-2">
        <div className="flex items-center justify-between min-h-11">{title}</div>
        <textarea
          value={editedNotes}
          onChange={(e) => setEditedNotes(e.target.value.slice(0, UNIT_NOTES_MAX_LENGTH))}
          aria-label="Unit notes"
          maxLength={UNIT_NOTES_MAX_LENGTH}
          rows={6}
          className="w-full rounded-xl border border-line bg-surface p-3 text-base focus:outline-none focus:ring-2 focus:ring-project"
        />
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm text-muted">
            {editedNotes.length}/{UNIT_NOTES_MAX_LENGTH} characters
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={cancelEditing}
              className="min-h-11 px-4 rounded-lg border border-line bg-surface text-base font-medium text-ink hover:bg-ground"
              aria-label="Cancel unit notes edit"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={save}
              className="min-h-11 px-4 rounded-lg bg-ink text-base font-semibold text-white hover:bg-stone-800"
              aria-label="Save unit notes"
            >
              Save
            </button>
          </div>
        </div>
      </section>
    );
  }

  const hasNotes = unit.notes !== '';

  return (
    <section aria-labelledby="unit-notes-title" className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        {title}
        <button
          type="button"
          onClick={startEditing}
          className="-mr-2 inline-flex items-center gap-1.5 min-h-11 px-3 rounded-lg text-base font-semibold text-project hover:bg-surface"
          aria-label={hasNotes ? 'Edit unit notes' : 'Add notes to this unit'}
        >
          <svg
            className="h-[18px] w-[18px]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 20h4L19 9l-4-4L4 16v4z" />
          </svg>
          {hasNotes ? 'Edit' : 'Add'}
        </button>
      </div>
      <div className="rounded-xl border border-line bg-surface px-4 py-3 text-base leading-relaxed [&>*>*:last-child]:mb-0">
        {hasNotes ? (
          <RenderMarkdown content={unit.notes} />
        ) : (
          <p className="text-muted">No notes yet. Write down your colour scheme or ideas.</p>
        )}
      </div>
    </section>
  );
}
