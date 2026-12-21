import { Project } from '../entities/Project';
import { ProjectRepository } from '../ports/project.repository';
import {
  ProjectNotFoundError,
  ProjectNameRequiredError,
  ProjectNameNotUniqueError,
} from '../errors';

export class UpdateProjectNameUseCase {
  constructor(private readonly projectRepository: ProjectRepository) {}

  async execute(projectId: string, newName: string): Promise<Project> {
    const project = await this.projectRepository.findById(projectId);
    if (!project) {
      throw new ProjectNotFoundError(projectId);
    }
    if (!newName || newName.trim() === '') {
      throw new ProjectNameRequiredError();
    }
    const trimmedName = newName.trim();

    // Project names are unique across the app (the project itself excluded)
    const homonym = await this.projectRepository.findByName(trimmedName);
    if (homonym && homonym.id !== projectId) {
      throw new ProjectNameNotUniqueError(trimmedName);
    }

    const updatedProject = new Project(project.id, trimmedName, project.units);
    await this.projectRepository.save(updatedProject);
    return updatedProject;
  }
}
