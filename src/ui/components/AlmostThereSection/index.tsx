import { useEffect, useMemo, useState } from 'react';
import { getAlmostThereUnitsUseCase } from '@/di/container';
import { Unit } from '@/core/entities/Unit';
import { useProjectStore } from '@/ui/stores/projectStore';
import { UnitCard } from '@/ui/components/UnitCard';

const FINAL_STRETCH_RATE = 80;

export function AlmostThereSection() {
  const { projects } = useProjectStore();
  const [almostThereUnits, setAlmostThereUnits] = useState<Unit[]>([]);

  const projectNames = useMemo(
    () => new Map(projects.map((project) => [project.id, project.name])),
    [projects],
  );

  useEffect(() => {
    let cancelled = false;

    const allUnits: Unit[] = projects.flatMap((project) => project.units);
    getAlmostThereUnitsUseCase.execute(allUnits).then((units) => {
      if (!cancelled) {
        setAlmostThereUnits(units);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [projects]);

  return (
    <section aria-labelledby="almost-there-title" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 id="almost-there-title" className="text-2xl md:text-3xl font-bold tracking-tight">
          Almost there!
        </h2>
        <p className="text-base text-muted">
          Finish these first: less plastic waiting in boxes, more room on your shelf.
        </p>
      </div>
      {almostThereUnits.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-stone-400 px-4 py-6 text-center text-base text-muted">
          Nothing that close yet. Push a miniature to the final stretch!
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {almostThereUnits.map((unit) => (
            <UnitCard
              key={unit.id}
              unit={unit}
              subtitle={projectNames.get(unit.projectId)}
              showRemainingSteps
              highlighted={unit.getCompletionRate() > FINAL_STRETCH_RATE}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
