import { useState, useRef, useImperativeHandle, Ref } from 'react';

export interface EditableNameHandle {
  startEditing: () => void;
}

interface EditableNameProps {
  name: string;
  entityLabel: string;
  onSave: (newName: string) => Promise<boolean>;
  /** Lets a parent (e.g. a page actions menu) start editing */
  ref?: Ref<EditableNameHandle>;
  /** Show the inline pencil button next to the name (default: true) */
  showEditButton?: boolean;
}

export function EditableName({
  name,
  entityLabel,
  onSave,
  ref,
  showEditButton = true,
}: EditableNameProps) {
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [editedName, setEditedName] = useState<string>('');
  const [nameError, setNameError] = useState<string>('');
  const editNameInputRef = useRef<HTMLInputElement>(null);

  const startEditing = () => {
    setEditedName(name);
    setNameError('');
    setIsEditing(true);
    setTimeout(() => {
      if (editNameInputRef.current) {
        editNameInputRef.current.focus();
        editNameInputRef.current.select();
      }
    }, 0);
  };

  useImperativeHandle(ref, () => ({ startEditing }));

  const cancelEditing = () => {
    setIsEditing(false);
    setEditedName('');
    setNameError('');
  };

  const save = async () => {
    const trimmedName = editedName.trim();

    // No change: cancel without error
    if (trimmedName === name) {
      cancelEditing();
      return;
    }

    if (trimmedName === '') {
      setNameError(`${entityLabel} name cannot be empty`);
      return;
    }

    const success = await onSave(trimmedName);
    if (success) {
      setIsEditing(false);
      setEditedName('');
      setNameError('');
    }
  };

  if (isEditing) {
    return (
      <div className="mb-2">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={editedName}
            onChange={(e) => {
              setEditedName(e.target.value);
              if (nameError) setNameError('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                save();
              }
            }}
            ref={editNameInputRef}
            className="flex-1 min-w-0 text-2xl md:text-3xl font-bold tracking-tight text-ink px-3 py-1.5 bg-surface border border-line rounded-lg focus:outline-none focus:ring-2 focus:ring-project"
            aria-label={`Edit ${entityLabel.toLowerCase()} name`}
          />
          <button
            onClick={save}
            className="shrink-0 inline-flex items-center justify-center w-11 h-11 text-green-700 bg-surface border border-line rounded-lg hover:bg-ground transition-colors"
            aria-label={`Save ${entityLabel.toLowerCase()} name`}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                clipRule="evenodd"
              />
            </svg>
          </button>
          <button
            onClick={cancelEditing}
            className="shrink-0 inline-flex items-center justify-center w-11 h-11 text-danger bg-surface border border-line rounded-lg hover:bg-ground transition-colors"
            aria-label={`Cancel ${entityLabel.toLowerCase()} name edit`}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>
        {nameError && (
          <p className="mt-1 text-sm text-red-600" role="alert">
            {nameError}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="mb-2 flex items-center gap-2">
      <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-ink break-words min-w-0">
        {name}
      </h1>
      {showEditButton && (
        <button
          onClick={startEditing}
          className="shrink-0 inline-flex items-center justify-center w-11 h-11 rounded-lg text-muted hover:text-project transition-colors"
          aria-label={`Edit ${entityLabel.toLowerCase()} name`}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
          </svg>
        </button>
      )}
    </div>
  );
}
