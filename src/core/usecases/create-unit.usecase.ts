import { Unit } from '../entities/Unit';
import { Todo } from '../entities/Todo';
import { UnitRepository } from '../ports/unit.repository';
import { DEFAULT_TODOS } from '../constants/default-todos';
import { UnitNameEmptyError, UnitNameNotUniqueError } from '../errors';

export class CreateUnitUseCase {
  constructor(private readonly unitRepository: UnitRepository) {}

  async execute(name: string, projectId: string): Promise<Unit> {
    // Validate name
    if (!name || name.trim() === '') {
      throw new UnitNameEmptyError();
    }
    const trimmedName = name.trim();

    // Unit names are unique within their project
    const existingUnit = await this.unitRepository.findByProjectIdAndName(projectId, trimmedName);
    if (existingUnit) {
      throw new UnitNameNotUniqueError(trimmedName);
    }

    // Create todos
    const todos = DEFAULT_TODOS.map(
      (todoConfig) => new Todo(crypto.randomUUID(), todoConfig.label, 'TODO', todoConfig.order),
    );

    // Create and persist unit
    const unit = new Unit(crypto.randomUUID(), trimmedName, projectId, todos, '');

    await this.unitRepository.create(unit);

    return unit;
  }
}
