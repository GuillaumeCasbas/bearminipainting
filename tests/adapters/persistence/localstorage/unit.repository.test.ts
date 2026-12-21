import { LocalStorageUnitRepository } from '@/adapters/persistence/localstorage/unit.repository';
import { LocalStorageProjectRepository } from '@/adapters/persistence/localstorage/project.repository';
import { CreateUnitUseCase } from '@/core/usecases/create-unit.usecase';
import { Project } from '@/core/entities/Project';
import { Unit } from '@/core/entities/Unit';
import { Todo } from '@/core/entities/Todo';
import { UnitNameNotUniqueError, ProjectNotFoundError, UnitNotFoundError } from '@/core/errors';
import { DEFAULT_TODOS } from '@/core/constants/default-todos';

describe('LocalStorageUnitRepository Integration', () => {
  let projectRepository: LocalStorageProjectRepository;
  let unitRepository: LocalStorageUnitRepository;
  let createUnitUseCase: CreateUnitUseCase;

  const PROJECT_ID = 'test-project-id';

  beforeEach(async () => {
    // Clear storage to prevent side effects
    localStorage.removeItem('minipaint_projects');
    jest.clearAllMocks();

    projectRepository = new LocalStorageProjectRepository();
    unitRepository = new LocalStorageUnitRepository(projectRepository);
    createUnitUseCase = new CreateUnitUseCase(unitRepository);

    // Create a test project
    const project = new Project(PROJECT_ID, 'Test Project', []);
    await projectRepository.save(project);
  });

  // === UnitRepository Methods ===

  it('should find a unit by projectId and name', async () => {
    const unit = new Unit(
      'unit-1',
      'Test Unit',
      PROJECT_ID,
      [], ''
    );

    // Manually add unit to project (simulating save)
    const project = await projectRepository.findById(PROJECT_ID);
    expect(project).not.toBeNull();
    const updatedProject = new Project(
      project!.id,
      project!.name,
      [unit]
    );
    await projectRepository.save(updatedProject);

    const found = await unitRepository.findByProjectIdAndName(PROJECT_ID, 'Test Unit');

    expect(found).not.toBeNull();
    expect(found?.id).toBe('unit-1');
    expect(found?.name).toBe('Test Unit');
  });

  it('should return null when unit does not exist', async () => {
    const found = await unitRepository.findByProjectIdAndName(PROJECT_ID, 'NONEXISTENT');

    expect(found).toBeNull();
  });

  it('should return null when project does not exist', async () => {
    const found = await unitRepository.findByProjectIdAndName('nonexistent-project', 'UNIT-001');

    expect(found).toBeNull();
  });

  it('should create a unit and add it to the project', async () => {
    const unit = new Unit(
      'unit-1',
      'Test Unit',
      PROJECT_ID,
      [], ''
    );

    await unitRepository.create(unit);

    // Verify unit was created by fetching the project
    const project = await projectRepository.findById(PROJECT_ID);
    expect(project).not.toBeNull();
    expect(project?.units.length).toBe(1);
    expect(project?.units[0].id).toBe('unit-1');
    expect(project?.units[0].name).toBe('Test Unit');
  });

  it('should throw ProjectNotFoundError when creating unit with nonexistent project', async () => {
    const unit = new Unit(
      'unit-1',
      'Test Unit',
      'nonexistent-project-id',
      [], ''
    );

    await expect(unitRepository.create(unit)).rejects.toThrow(ProjectNotFoundError);
    await expect(unitRepository.create(unit)).rejects.toThrow("Project with id 'nonexistent-project-id' not found");
  });

  // === Update Method Tests ===

  it('should update an existing unit and replace it in the project', async () => {
    // First create a unit
    const originalUnit = new Unit(
      'unit-to-update',
      'Original Name',
      PROJECT_ID,
      [], ''
    );
    await unitRepository.create(originalUnit);

    // Now update it
    const updatedUnit = new Unit(
      'unit-to-update',
      'Updated Name',
      PROJECT_ID,
      [], ''
    );
    await unitRepository.update(updatedUnit);

    // Verify the unit was updated
    const project = await projectRepository.findById(PROJECT_ID);
    expect(project).not.toBeNull();
    expect(project?.units.length).toBe(1);
    expect(project?.units[0].name).toBe('Updated Name');
  });

  it('should not duplicate unit when updating existing unit', async () => {
    // First create a unit
    const originalUnit = new Unit(
      'unit-no-duplicate',
      'Original Name',
      PROJECT_ID,
      [], ''
    );
    await unitRepository.create(originalUnit);

    // Update the same unit
    const updatedUnit = new Unit(
      'unit-no-duplicate',
      'Updated Name',
      PROJECT_ID,
      [], ''
    );
    await unitRepository.update(updatedUnit);

    // Verify there is still only ONE unit (not duplicated)
    const project = await projectRepository.findById(PROJECT_ID);
    expect(project?.units.length).toBe(1);
    expect(project?.units[0].name).toBe('Updated Name');
  });

  it('should throw UnitNotFoundError when updating unit that does not exist', async () => {
    const nonExistentUnit = new Unit(
      'nonexistent-unit-id',
      'Non Existent',
      PROJECT_ID,
      [], ''
    );

    await expect(unitRepository.update(nonExistentUnit)).rejects.toThrow(UnitNotFoundError);
  });

  it('should throw ProjectNotFoundError when updating unit with nonexistent project', async () => {
    const unit = new Unit(
      'unit-1',
      'Test Unit',
      'nonexistent-project-id',
      [], ''
    );

    await expect(unitRepository.update(unit)).rejects.toThrow(ProjectNotFoundError);
  });

  // === Integration with CreateUnitUseCase ===

  it('should integrate with CreateUnitUseCase to create and save a unit', async () => {
    const result = await createUnitUseCase.execute('Intercessor', PROJECT_ID);

    expect(result).toBeInstanceOf(Unit);
    expect(result.name).toBe('Intercessor');
    expect(result.projectId).toBe(PROJECT_ID);
    expect(result.todos.length).toBe(6);

    // Verify it was persisted
    const project = await projectRepository.findById(PROJECT_ID);
    expect(project?.units.length).toBe(1);
    expect(project?.units[0].name).toBe('Intercessor');
  });

  it('should integrate with CreateUnitUseCase and throw on duplicate name (BEA-92)', async () => {
    await createUnitUseCase.execute('Intercessor', PROJECT_ID);

    await expect(createUnitUseCase.execute('Intercessor', PROJECT_ID)).rejects.toThrow(
      UnitNameNotUniqueError,
    );
  });

  it('should find a unit by name ignoring surrounding spaces but not case (BEA-92)', async () => {
    await createUnitUseCase.execute('Intercessor', PROJECT_ID);

    expect(await unitRepository.findByProjectIdAndName(PROJECT_ID, ' Intercessor ')).not.toBeNull();
    expect(await unitRepository.findByProjectIdAndName(PROJECT_ID, 'intercessor')).toBeNull();
  });

  it('should integrate with CreateUnitUseCase and allow the same name in different projects', async () => {
    const project2 = new Project('project-2', 'Second Project', []);
    await projectRepository.save(project2);

    await createUnitUseCase.execute('Intercessor', PROJECT_ID);
    const result = await createUnitUseCase.execute('Intercessor', 'project-2');

    expect(result.projectId).toBe('project-2');

    const project1 = await projectRepository.findById(PROJECT_ID);
    const project2Saved = await projectRepository.findById('project-2');
    expect(project1?.units.length).toBe(1);
    expect(project2Saved?.units.length).toBe(1);
  });

  it('should create unit with all default todos', async () => {
    const result = await createUnitUseCase.execute('Land Raider', PROJECT_ID);

    expect(result.todos.length).toBe(DEFAULT_TODOS.length);
    DEFAULT_TODOS.forEach((todoConfig, index) => {
      expect(result.todos[index].label).toBe(todoConfig.label);
      expect(result.todos[index].order).toBe(todoConfig.order);
    });
  });

  // === findById Method Tests ===

  it('should find a unit by its id', async () => {
    // Create a unit first
    const unit = new Unit(
      'find-by-id-test-unit',
      'Find By ID Test Unit',
      PROJECT_ID,
      [], ''
    );

    // Create the unit via repository
    await unitRepository.create(unit);

    // Find the unit by its id
    const found = await unitRepository.findById('find-by-id-test-unit');

    expect(found).not.toBeNull();
    expect(found?.id).toBe('find-by-id-test-unit');
    expect(found?.name).toBe('Find By ID Test Unit');
    expect(found?.projectId).toBe(PROJECT_ID);
  });

  it('should return null when unit with given id does not exist', async () => {
    const found = await unitRepository.findById('nonexistent-unit-id');

    expect(found).toBeNull();
  });

  it('should find unit by id across different projects', async () => {
    // Create second project
    const project2 = new Project('project-2', 'Second Project', []);
    await projectRepository.save(project2);

    // Create unit in first project
    const unit1 = new Unit(
      'unit-in-project-1',
      'Unit in Project 1',
      PROJECT_ID,
      [], ''
    );
    await unitRepository.create(unit1);

    // Create unit in second project
    const unit2 = new Unit(
      'unit-in-project-2',
      'Unit in Project 2',
      'project-2',
      [], ''
    );
    // Manually add to second project (simulating save)
    const updatedProject2 = new Project(
      project2.id,
      project2.name,
      [unit2]
    );
    await projectRepository.save(updatedProject2);

    // Should find unit in first project
    const foundUnit1 = await unitRepository.findById('unit-in-project-1');
    expect(foundUnit1).not.toBeNull();
    expect(foundUnit1?.projectId).toBe(PROJECT_ID);

    // Should find unit in second project
    const foundUnit2 = await unitRepository.findById('unit-in-project-2');
    expect(foundUnit2).not.toBeNull();
    expect(foundUnit2?.projectId).toBe('project-2');
  });

  // === Delete Method Tests ===

  it('should delete a unit and remove it from its parent project', async () => {
    // Create a unit with todos
    const unit = new Unit(
      'unit-to-delete',
      'Unit To Delete',
      PROJECT_ID,
      [new Todo('todo-1', 'Assembly', 'TODO', 10)], ''
    );
    await unitRepository.create(unit);

    // Verify it exists before deletion
    const projectBefore = await projectRepository.findById(PROJECT_ID);
    expect(projectBefore?.units.length).toBe(1);

    // Delete the unit
    await unitRepository.delete('unit-to-delete');

    // Verify the unit is removed from the project
    const projectAfter = await projectRepository.findById(PROJECT_ID);
    expect(projectAfter?.units.length).toBe(0);

    // Verify the unit can no longer be found
    const found = await unitRepository.findById('unit-to-delete');
    expect(found).toBeNull();
  });

  it('should delete only the targeted unit and keep other units intact', async () => {
    const unit1 = new Unit(
      'unit-keep',
      'Unit To Keep',
      PROJECT_ID,
      [], ''
    );
    const unit2 = new Unit(
      'unit-delete',
      'Unit To Delete',
      PROJECT_ID,
      [], ''
    );
    await unitRepository.create(unit1);
    await unitRepository.create(unit2);

    // Delete only the second unit
    await unitRepository.delete('unit-delete');

    const project = await projectRepository.findById(PROJECT_ID);
    expect(project?.units.length).toBe(1);
    expect(project?.units[0].id).toBe('unit-keep');

    // Verify the deleted unit is gone
    const found = await unitRepository.findById('unit-delete');
    expect(found).toBeNull();
  });

  it('should delete a unit and its todos permanently', async () => {
    const todos = [
      new Todo('todo-1', 'Assembly', 'DONE', 10),
      new Todo('todo-2', 'Primer', 'TODO', 20),
    ];
    const unit = new Unit(
      'unit-with-todos',
      'Unit With Todos',
      PROJECT_ID,
      todos, ''
    );
    await unitRepository.create(unit);

    await unitRepository.delete('unit-with-todos');

    // Re-add a unit with the same id to confirm todos are gone (not restored)
    const project = await projectRepository.findById(PROJECT_ID);
    expect(project?.units.length).toBe(0);
  });

  it('should throw UnitNotFoundError when deleting a nonexistent unit', async () => {
    await expect(unitRepository.delete('nonexistent-unit-id'))
      .rejects.toThrow(UnitNotFoundError);
    await expect(unitRepository.delete('nonexistent-unit-id'))
      .rejects.toThrow("Unit with id 'nonexistent-unit-id' not found");
  });

  it('should not affect other projects when deleting a unit', async () => {
    // Create second project with a unit
    const project2 = new Project('project-2', 'Second Project', []);
    await projectRepository.save(project2);

    const unitInProject1 = new Unit(
      'unit-p1',
      'Unit P1',
      PROJECT_ID,
      [], ''
    );
    const unitInProject2 = new Unit(
      'unit-p2',
      'Unit P2',
      'project-2',
      [], ''
    );
    await unitRepository.create(unitInProject1);
    await unitRepository.create(unitInProject2);

    // Delete unit from first project
    await unitRepository.delete('unit-p1');

    // First project should have no units
    const project1After = await projectRepository.findById(PROJECT_ID);
    expect(project1After?.units.length).toBe(0);

    // Second project should be unaffected
    const project2After = await projectRepository.findById('project-2');
    expect(project2After?.units.length).toBe(1);
    expect(project2After?.units[0].id).toBe('unit-p2');
  });
});
