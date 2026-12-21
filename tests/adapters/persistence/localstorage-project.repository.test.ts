import { LocalStorageProjectRepository } from '@/adapters/persistence/localstorage/project.repository';
import { Project } from '@/core/entities/Project';
import { Unit } from '@/core/entities/Unit';
import { CreateProjectUseCase } from '@/core/usecases/create-project.usecase';
import { ProjectNameNotUniqueError } from '@/core/errors';

describe('LocalStorageProjectRepository Integration', () => {
  let repository: LocalStorageProjectRepository;
  let useCase: CreateProjectUseCase;

  beforeEach(() => {
    // Clear only the storage key used by this repository to prevent side effects
    localStorage.removeItem('minipaint_projects');
    jest.clearAllMocks();

    repository = new LocalStorageProjectRepository();
    useCase = new CreateProjectUseCase(repository);
  });

  it('should save and find a project by name', async () => {
    const project = new Project('test-id-1', 'Test Project', []);

    await repository.save(project);

    const found = await repository.findByName('Test Project');

    expect(found).not.toBeNull();
    expect(found?.id).toBe('test-id-1');
    expect(found?.name).toBe('Test Project');
  });

  it('should find a project by name ignoring surrounding spaces (BEA-92)', async () => {
    await repository.save(new Project('test-id-1', 'Test Project', []));

    const found = await repository.findByName('  Test Project ');

    expect(found?.id).toBe('test-id-1');
  });

  it('should match the project name case-sensitively (BEA-92)', async () => {
    await repository.save(new Project('test-id-1', 'Test Project', []));

    expect(await repository.findByName('test project')).toBeNull();
  });

  it('should return null when no project has this name', async () => {
    const found = await repository.findByName('NONEXISTENT');

    expect(found).toBeNull();
  });

  it('should integrate with CreateProjectUseCase for a unique name', async () => {
    const result = await useCase.execute('New Project');

    expect(result).toBeInstanceOf(Project);
    expect(result.name).toBe('New Project');
    expect(result.id).toBeDefined();

    // Verify it was saved
    const found = await repository.findByName('New Project');
    expect(found).not.toBeNull();
    expect(found?.id).toBe(result.id);
  });

  it('should integrate with CreateProjectUseCase and throw on duplicate name', async () => {
    await useCase.execute('First Project');

    await expect(useCase.execute('First Project')).rejects.toThrow(ProjectNameNotUniqueError);
  });

  it('should update existing project when saving with same id', async () => {
    const project1 = new Project('same-id', 'Original Name', []);
    const project2 = new Project('same-id', 'Updated Name', []);

    await repository.save(project1);
    await repository.save(project2);

    const found = await repository.findById('same-id');

    expect(found).not.toBeNull();
    expect(found?.name).toBe('Updated Name');
    expect(await repository.findAll()).toHaveLength(1);
  });

  it('should ignore legacy code fields in stored data (BEA-92)', async () => {
    localStorage.setItem(
      'minipaint_projects',
      JSON.stringify([
        {
          id: 'p1',
          name: 'Legacy Project',
          code: 'LEG',
          units: [
            { id: 'u1', name: 'Legacy Unit', code: 'LU-01', projectId: 'p1', todos: [], notes: '' },
          ],
        },
      ]),
    );

    const [project] = await repository.findAll();
    expect(project.name).toBe('Legacy Project');
    expect(project.units[0].name).toBe('Legacy Unit');

    // The code disappears at the next save
    await repository.save(project);
    expect(localStorage.getItem('minipaint_projects')).not.toContain('code');
  });

  it('should return all projects with findAll', async () => {
    const project1 = new Project('id-1', 'Project One', []);
    const project2 = new Project('id-2', 'Project Two', []);
    const project3 = new Project('id-3', 'Project Three', []);

    await repository.save(project1);
    await repository.save(project2);
    await repository.save(project3);

    const allProjects = await repository.findAll();

    expect(allProjects).toHaveLength(3);
    expect(allProjects).toContainEqual(project1);
    expect(allProjects).toContainEqual(project2);
    expect(allProjects).toContainEqual(project3);
  });

  it('should return empty array when no projects exist', async () => {
    const allProjects = await repository.findAll();

    expect(allProjects).toEqual([]);
  });

  it('should save and find a project with units', async () => {
    const unit = new Unit('unit-1', 'Intercessor', 'test-id-1', [], '');
    const project = new Project('test-id-1', 'Test Project', [unit]);

    await repository.save(project);

    const found = await repository.findById('test-id-1');

    expect(found).not.toBeNull();
    expect(found?.units).toHaveLength(1);
    expect(found?.units[0].name).toBe('Intercessor');
  });

  it('should find a project by id', async () => {
    const project = new Project('test-id-1', 'Test Project', []);

    await repository.save(project);

    const found = await repository.findById('test-id-1');

    expect(found).not.toBeNull();
    expect(found?.id).toBe('test-id-1');
    expect(found?.name).toBe('Test Project');
  });

  it('should return null when project id does not exist', async () => {
    const found = await repository.findById('NONEXISTENT');

    expect(found).toBeNull();
  });
});
