import { useCallback, useEffect, useState } from 'react';
import ProjectList from '../ProjectList';
import { ProjectForm } from '../ProjectForm';
import { Modal } from '../Modal';
import { AlmostThereSection } from '../AlmostThereSection';
import { subscribeProjectEvents } from '@/ui/stores/projectStore';
import { useIsDesktop } from '@/ui/hooks/useIsDesktop';

function PlusIcon() {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function HomePage() {
  const isDesktop = useIsDesktop();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const openCreate = () => setIsCreateOpen(true);
  const closeCreate = useCallback(() => setIsCreateOpen(false), []);

  // Close the dialog once the project has been created (BEA-93)
  useEffect(() => subscribeProjectEvents(closeCreate), [closeCreate]);

  return (
    <div className="flex flex-col gap-10">
      <AlmostThereSection />
      <ProjectList
        headerAction={
          isDesktop ? (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 min-h-11 rounded-full bg-ink pl-3.5 pr-4 text-base font-semibold text-white hover:bg-stone-800"
            >
              <PlusIcon />
              New project
            </button>
          ) : undefined
        }
      />

      {!isDesktop && (
        <button
          type="button"
          onClick={openCreate}
          className="fixed right-4 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-30 inline-flex items-center gap-2 h-14 rounded-full bg-ink pl-4 pr-5 text-base font-semibold text-white shadow-lg hover:bg-stone-800"
        >
          <PlusIcon />
          New project
        </button>
      )}

      <Modal isOpen={isCreateOpen} onClose={closeCreate} title="Create a new project">
        <ProjectForm showTitle={false} />
      </Modal>
    </div>
  );
}
