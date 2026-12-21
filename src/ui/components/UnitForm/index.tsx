import { useState } from 'react';
import { Modal } from '../Modal';
import { UNIT_CODE_REGEX } from '@/core/constants/unit-code';

interface UnitFormProps {
  onClose: () => void;
  onSubmit: (name: string, code: string) => Promise<void>;
}

export function UnitForm({ onClose, onSubmit }: UnitFormProps) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Basic frontend validation
    if (!name.trim()) {
      setError('Unit name cannot be empty');
      return;
    }

    if (!code.trim()) {
      setError('Unit code cannot be empty');
      return;
    }
    if (!UNIT_CODE_REGEX.test(code)) {
      setError(
        'Unit code contains invalid characters. Only letters, numbers and hyphens are allowed.',
      );
      return;
    }

    try {
      await onSubmit(name, code);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    }
  };

  const handleCancel = () => {
    setError(null);
    onClose();
  };

  return (
    <Modal isOpen={true} onClose={handleCancel} title="Add Unit">
      {error && (
        <div className="rounded-xl bg-red-50 p-3 mb-4" role="alert">
          <p className="text-base text-danger">{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <label htmlFor="unit-form-name" className="block text-base font-medium text-ink mb-1.5">
            Name *
          </label>
          <input
            id="unit-form-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full h-12 px-3.5 rounded-xl border border-line bg-surface text-base focus:outline-none focus:ring-2 focus:ring-project"
            required
          />
        </div>

        <div className="mb-6">
          <label htmlFor="unit-form-code" className="block text-base font-medium text-ink mb-1.5">
            Unit Code *
          </label>
          <input
            id="unit-form-code"
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="w-full h-12 px-3.5 rounded-xl border border-line bg-surface text-base focus:outline-none focus:ring-2 focus:ring-project"
            required
          />
          <p className="text-sm text-muted mt-1.5">Only letters, numbers, and hyphens allowed</p>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
          <button
            type="button"
            onClick={handleCancel}
            className="min-h-11 px-4 rounded-lg border border-line bg-surface text-base font-medium text-ink hover:bg-ground"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-11 px-4 rounded-lg bg-ink text-base font-semibold text-white hover:bg-stone-800"
          >
            Submit
          </button>
        </div>
      </form>
    </Modal>
  );
}
