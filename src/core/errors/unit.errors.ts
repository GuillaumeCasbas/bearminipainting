import { BaseError } from './base.error';
import { NAME_ALREADY_IN_USE_MESSAGE } from './project.errors';

export class UnitNameNotUniqueError extends BaseError {
  readonly unitName: string;

  constructor(unitName: string) {
    super(NAME_ALREADY_IN_USE_MESSAGE);
    this.unitName = unitName;
  }
}

export class UnitNameEmptyError extends BaseError {
  constructor() {
    super('Unit name cannot be empty');
  }
}

export class UnitNotFoundError extends BaseError {
  constructor(id: string) {
    super(`Unit with id '${id}' not found`);
  }
}

export class TodoNotFoundError extends BaseError {
  constructor(todoId: string) {
    super(`Todo with id '${todoId}' not found`);
  }
}

export class OrphanedUnitError extends BaseError {
  constructor(unitId: string, projectId: string) {
    super(`Unit with id '${unitId}' has no parent project (project '${projectId}' not found)`);
  }
}

export class TodoLabelEmptyError extends BaseError {
  constructor() {
    super('Todo label cannot be empty');
  }
}

export class UnitNotesTooLongError extends BaseError {
  constructor(maxLength: number) {
    super(`Unit notes cannot exceed ${maxLength} characters`);
    this.name = 'UnitNotesTooLongError';
  }
}
