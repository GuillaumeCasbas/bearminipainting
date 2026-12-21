import { BaseError } from './base.error';

export const NAME_ALREADY_IN_USE_MESSAGE = 'This name is already in use';

export class ProjectNameNotUniqueError extends BaseError {
  readonly projectName: string;

  constructor(projectName: string) {
    super(NAME_ALREADY_IN_USE_MESSAGE);
    this.projectName = projectName;
  }
}

export class ProjectNotFoundError extends BaseError {
  constructor(id: string) {
    super(`Project with id '${id}' not found`);
  }
}

export class ProjectNameRequiredError extends BaseError {
  constructor() {
    super('Project name is required');
  }
}
