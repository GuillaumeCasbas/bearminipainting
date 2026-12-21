import { Project } from '../../../src/core/entities/Project';
import { Unit } from '../../../src/core/entities/Unit';
import { UpdateProjectNameUseCase } from '../../../src/core/usecases/update-project-name.usecase';
import {
  ProjectNotFoundError,
  ProjectNameRequiredError,
  ProjectNameNotUniqueError,
} from '../../../src/core/errors';
import { ProjectRepository } from '../../../src/core/ports/project.repository';

const makeRepository = (projects: Project[]): ProjectRepository => ({
  save: jest.fn().mockResolvedValue(undefined),
  findById: jest
    .fn()
    .mockImplementation(
      async (id: string) => projects.find((project) => project.id === id) ?? null,
    ),
  findByName: jest.fn().mockResolvedValue(null),
  findAll: jest.fn().mockResolvedValue(projects),
  delete: jest.fn().mockResolvedValue(undefined),
});

const makeProject = (id: string, name: string): Project =>
  new Project(id, name, [new Unit('unit-1', 'Intercessors', id, [], '')]);

describe('UpdateProjectNameUseCase', () => {
  it('renames the project and persists the trimmed name', async () => {
    const project = makeProject('project-1', 'Space Marines');
    const repository = makeRepository([project]);
    const useCase = new UpdateProjectNameUseCase(repository);

    const result = await useCase.execute('project-1', '  Ultramarines  ');

    expect(result.name).toBe('Ultramarines');
    expect(repository.save).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'project-1', name: 'Ultramarines' }),
    );
  });

  it('keeps the project units unchanged', async () => {
    const project = makeProject('project-1', 'Space Marines');
    const repository = makeRepository([project]);
    const useCase = new UpdateProjectNameUseCase(repository);

    const result = await useCase.execute('project-1', 'Ultramarines');

    expect(result.units).toHaveLength(1);
    expect(result.units[0].id).toBe('unit-1');
  });

  it('throws ProjectNotFoundError when the project does not exist', async () => {
    const repository = makeRepository([]);
    const useCase = new UpdateProjectNameUseCase(repository);

    await expect(useCase.execute('missing', 'New name')).rejects.toThrow(ProjectNotFoundError);
  });

  it('throws ProjectNameRequiredError when the new name is empty or whitespace', async () => {
    const project = makeProject('project-1', 'Space Marines');
    const repository = makeRepository([project]);
    const useCase = new UpdateProjectNameUseCase(repository);

    await expect(useCase.execute('project-1', '')).rejects.toThrow(ProjectNameRequiredError);
    await expect(useCase.execute('project-1', '   ')).rejects.toThrow(ProjectNameRequiredError);
  });

  describe('Project name uniqueness (BEA-92)', () => {
    it('rejects a name already used by another project, without saving', async () => {
      const project = makeProject('project-1', 'Space Marines');
      const other = makeProject('project-2', 'Necrons');
      const repository = makeRepository([project, other]);
      (repository.findByName as jest.Mock).mockResolvedValue(other);
      const useCase = new UpdateProjectNameUseCase(repository);

      await expect(useCase.execute('project-1', ' Necrons ')).rejects.toThrow(
        ProjectNameNotUniqueError,
      );
      await expect(useCase.execute('project-1', 'Necrons')).rejects.toThrow(
        'This name is already in use',
      );
      expect(repository.findByName).toHaveBeenCalledWith('Necrons');
      expect(repository.save).not.toHaveBeenCalled();
    });

    it('allows keeping the same name for the project itself', async () => {
      const project = makeProject('project-1', 'Space Marines');
      const repository = makeRepository([project]);
      (repository.findByName as jest.Mock).mockResolvedValue(project);
      const useCase = new UpdateProjectNameUseCase(repository);

      const result = await useCase.execute('project-1', 'Space Marines');

      expect(result.name).toBe('Space Marines');
      expect(repository.save).toHaveBeenCalledTimes(1);
    });
  });
});
