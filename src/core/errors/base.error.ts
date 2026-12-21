/**
 * Base abstract error class for all custom errors in the application.
 *
 * Ensures proper error inheritance and instanceof checks work correctly.
 * - Sets error.name to the concrete class name (e.g., "ProjectNotFoundError")
 * - Fixes prototype chain so instanceof checks return true
 *
 * @example
 * class ProjectNotFoundError extends BaseError {
 *   constructor(id: string) {
 *     super(`Project with id '${id}' not found`);
 *   }
 * }
 *
 * const error = new ProjectNotFoundError("42");
 * error instanceof ProjectNotFoundError; // true
 * error.name; // "ProjectNotFoundError"
 */
export abstract class BaseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
