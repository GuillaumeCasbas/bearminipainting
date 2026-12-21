import { Project } from '../entities/Project';
import { ProjectRepository } from '../ports/project.repository';
import { ProjectNameNotUniqueError, ProjectNameRequiredError } from '@/core/errors';

export class CreateProjectUseCase {
  constructor(private readonly projectRepository: ProjectRepository) {}

  async execute(name: string): Promise<Project> {
    // Validate name is not empty or whitespace-only
    if (!name || name.trim() === '') {
      throw new ProjectNameRequiredError();
    }
    const trimmedName = name.trim();

    // Project names are unique across the app
    const existingProject = await this.projectRepository.findByName(trimmedName);
    if (existingProject) {
      throw new ProjectNameNotUniqueError(trimmedName);
    }

    // Create and save the new project
    const newProject = new Project(crypto.randomUUID(), trimmedName);
    await this.projectRepository.save(newProject);

    return newProject;
  }
}
