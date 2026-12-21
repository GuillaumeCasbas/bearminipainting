import { Unit } from '../entities/Unit';

export interface UnitRepository {
  findById(unitId: string): Promise<Unit | null>;
  /** Finds a unit of a project by name (exact match, surrounding spaces ignored) */
  findByProjectIdAndName(projectId: string, name: string): Promise<Unit | null>;
  create(unit: Unit): Promise<void>;
  update(unit: Unit): Promise<void>;
  delete(unitId: string): Promise<void>;
}
