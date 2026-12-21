import { Project } from '../entities/Project';

export interface ProjectRepository {
  save(project: Project): Promise<void>;
  findById(id: string): Promise<Project | null>;
  /** Finds a project by name (exact match, surrounding spaces ignored) */
  findByName(name: string): Promise<Project | null>;
  findAll(): Promise<Project[]>;
  delete(id: string): Promise<void>;
}
