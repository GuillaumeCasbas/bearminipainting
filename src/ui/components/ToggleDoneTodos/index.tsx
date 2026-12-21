import { useUiPreferencesStore } from '@/ui/stores/uiPreferencesStore';

export function ToggleDoneTodos() {
  const { hideDoneTodos, setHideDoneTodos } = useUiPreferencesStore();

  return (
    <button
      type="button"
      onClick={() => setHideDoneTodos(!hideDoneTodos)}
      aria-pressed={hideDoneTodos}
      aria-label="Hide done steps"
      className="-mr-1 inline-flex items-center gap-3 min-h-11 pl-3 pr-1 rounded-lg text-base font-medium text-ink hover:bg-surface transition-colors"
    >
      Hide done
      <span
        className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
          hideDoneTodos ? 'bg-ink' : 'bg-stone-400'
        }`}
        aria-hidden="true"
      >
        <span
          className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
            hideDoneTodos ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </span>
    </button>
  );
}
