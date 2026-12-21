import { useState } from 'react';
import { useProjectStore } from '../../stores/projectStore';

interface ProjectFormProps {
  /** Show the form title (hidden when a dialog already shows it) */
  showTitle?: boolean;
}

export function ProjectForm({ showTitle = true }: ProjectFormProps = {}) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [nameError, setNameError] = useState('');
  const { addProject, isLoading } = useProjectStore();

  const validateName = (value: string): string => {
    if (!value || value.trim() === '') {
      return 'Project name is required';
    }
    return '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Client-side validation
    const nameValidationError = validateName(name);
    if (nameValidationError) {
      setNameError(nameValidationError);
      return;
    }

    setNameError('');
    await addProject(name, code);
    setName('');
    setCode('');
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setName(value);
    // Clear error when user starts typing
    if (value.trim() !== '') {
      setNameError('');
    }
  };

  return (
    <div>
      {showTitle && (
        <h2 className="text-xl font-bold tracking-tight text-ink mb-4">Create a new project</h2>
      )}
      <form onSubmit={handleSubmit} className="space-y-4" aria-label="Create a new project">
        <div>
          <label htmlFor="name" className="block text-base font-medium text-ink mb-1.5">
            Project name
          </label>
          <input
            type="text"
            id="name"
            value={name}
            onChange={handleNameChange}
            className={`w-full h-12 px-3.5 rounded-xl border bg-surface text-base focus:outline-none focus:ring-2 focus:ring-project ${
              nameError ? 'border-danger' : 'border-line'
            }`}
            placeholder="e.g. Orks Army"
            disabled={isLoading}
            aria-invalid={!!nameError}
            aria-describedby={nameError ? 'name-error' : undefined}
          />
          {nameError && (
            <p id="name-error" className="mt-1 text-sm text-danger">
              {nameError}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="code" className="block text-base font-medium text-ink mb-1.5">
            Unique code
          </label>
          <input
            type="text"
            id="code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="w-full h-12 px-3.5 rounded-xl border border-line bg-surface text-base focus:outline-none focus:ring-2 focus:ring-project"
            placeholder="e.g. ORK-001"
            disabled={isLoading}
          />
        </div>
        <button
          type="submit"
          disabled={isLoading}
          className="w-full min-h-12 rounded-xl bg-ink px-4 text-base font-semibold text-white transition-colors hover:bg-stone-800 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? 'Creating...' : 'Create Project'}
        </button>
      </form>
    </div>
  );
}
