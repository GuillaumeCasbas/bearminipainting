import { Unit } from '../entities/Unit';
import { UnitRepository } from '../ports/unit.repository';
import { UnitNotFoundError, UnitNameEmptyError, UnitNameNotUniqueError } from '../errors';

export class UpdateUnitNameUseCase {
  constructor(private readonly unitRepository: UnitRepository) {}

  async execute(unitId: string, newName: string): Promise<Unit> {
    const unit = await this.unitRepository.findById(unitId);
    if (!unit) {
      throw new UnitNotFoundError(unitId);
    }

    if (!newName || newName.trim() === '') {
      throw new UnitNameEmptyError();
    }

    const trimmedName = newName.trim();

    // Unit names are unique within their project (the unit itself excluded)
    const homonym = await this.unitRepository.findByProjectIdAndName(unit.projectId, trimmedName);
    if (homonym && homonym.id !== unitId) {
      throw new UnitNameNotUniqueError(trimmedName);
    }

    const updatedUnit = new Unit(unit.id, trimmedName, unit.projectId, unit.todos, unit.notes);

    await this.unitRepository.update(updatedUnit);
    return updatedUnit;
  }
}
