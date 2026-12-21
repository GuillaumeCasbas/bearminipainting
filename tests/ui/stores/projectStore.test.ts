import '@testing-library/jest-dom';
import { Project } from '@/core/entities/Project';
import { Unit } from '@/core/entities/Unit';
import { ProjectNameNotUniqueError, UnitNameNotUniqueError } from '@/core/errors';

const mockCreateUnitUseCase = { execute: jest.fn() };
const mockGetProjectByIdUseCase = { execute: jest.fn() };
const mockUpdateProjectNameUseCase = { execute: jest.fn() };
const mockUpdateUnitNotesUseCase = { execute: jest.fn() };

jest.mock('@/di/container', () => ({
  getAllProjectsUseCase: { execute: jest.fn() },
  createProjectUseCase: { execute: jest.fn() },
  exportDataUseCase: { execute: jest.fn() },
  importDataUseCase: { execute: jest.fn() },
  createUnitUseCase: mockCreateUnitUseCase,
  getProjectByIdUseCase: mockGetProjectByIdUseCase,
  toggleTodoStatusUseCase: { execute: jest.fn() },
  addTodoToUnitUseCase: { execute: jest.fn() },
  deleteTodoUseCase: { execute: jest.fn() },
  deleteProjectUseCase: { execute: jest.fn() },
  deleteUnitUseCase: { execute: jest.fn() },
  reorderTodosUseCase: { execute: jest.fn() },
  updateUnitNameUseCase: { execute: jest.fn() },
  updateProjectNameUseCase: mockUpdateProjectNameUseCase,
  updateUnitNotesUseCase: mockUpdateUnitNotesUseCase,
}));

import { subscribeProjectEvents, useProjectStore } from '@/ui/stores/projectStore';

const makeUnit = (id: string, name: string): Unit =>
  new Unit(id, name, 'project-1', [], '');

describe('projectStore addUnit', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useProjectStore.setState({
      projects: [new Project('project-1', 'Space Marines', [])],
      isLoading: false,
      toasts: [],
    });
  });

  it('returns the updated project with the new unit appended', async () => {
    const newUnit = makeUnit('unit-1', 'Intercessors');
    mockCreateUnitUseCase.execute.mockResolvedValueOnce(newUnit);

    const result = await useProjectStore.getState().addUnit('project-1', 'Intercessors');

    expect(result).not.toBeNull();
    expect(result!.id).toBe('project-1');
    expect(result!.units).toHaveLength(1);
    expect(result!.units[0].id).toBe('unit-1');
    expect(result!.units[0].name).toBe('Intercessors');
  });

  it('updates the store state without re-fetching the project', async () => {
    const newUnit = makeUnit('unit-2', 'Eradicators');
    mockCreateUnitUseCase.execute.mockResolvedValueOnce(newUnit);

    await useProjectStore.getState().addUnit('project-1', 'Eradicators');

    const storedProject = useProjectStore.getState().projects.find((p) => p.id === 'project-1');
    expect(storedProject!.units).toHaveLength(1);
    expect(storedProject!.units[0].id).toBe('unit-2');
    expect(mockGetProjectByIdUseCase.execute).not.toHaveBeenCalled();
  });

  it('shows a success toast after adding a unit', async () => {
    const newUnit = makeUnit('unit-3', 'Infiltrators');
    mockCreateUnitUseCase.execute.mockResolvedValueOnce(newUnit);

    await useProjectStore.getState().addUnit('project-1', 'Infiltrators');

    const toasts = useProjectStore.getState().toasts;
    expect(toasts).toHaveLength(1);
    expect(toasts[0].type).toBe('success');
    expect(toasts[0].message).toContain('Infiltrators');
  });

  it('returns null and shows an error toast on UnitNameNotUniqueError', async () => {
    mockCreateUnitUseCase.execute.mockRejectedValueOnce(new UnitNameNotUniqueError('Intercessors'));

    const result = await useProjectStore.getState().addUnit('project-1', 'Intercessors');

    expect(result).toBeNull();
    const toasts = useProjectStore.getState().toasts;
    expect(toasts).toHaveLength(1);
    expect(toasts[0].type).toBe('error');
  });

  it('does not modify the store state when the project is missing from the store', async () => {
    useProjectStore.setState({ projects: [] });
    const newUnit = makeUnit('unit-4', 'Hellblasters');
    mockCreateUnitUseCase.execute.mockResolvedValueOnce(newUnit);

    const result = await useProjectStore.getState().addUnit('project-1', 'Hellblasters');

    expect(result).toBeNull();
    expect(useProjectStore.getState().projects).toHaveLength(0);
    const toasts = useProjectStore.getState().toasts;
    expect(toasts).toHaveLength(1);
    expect(toasts[0].type).toBe('error');
  });
});

describe('projectStore updateProjectName', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useProjectStore.setState({
      projects: [new Project('project-1', 'Space Marines', [])],
      isLoading: false,
      toasts: [],
    });
  });

  it('optimistically renames the project in the store and returns true', async () => {
    mockUpdateProjectNameUseCase.execute.mockResolvedValueOnce(undefined);
    const result = await useProjectStore.getState().updateProjectName('project-1', 'Ultramarines');
    expect(result).toBe(true);
    const storedProject = useProjectStore.getState().projects.find((p) => p.id === 'project-1');
    expect(storedProject!.name).toBe('Ultramarines');
    expect(mockUpdateProjectNameUseCase.execute).toHaveBeenCalledWith('project-1', 'Ultramarines');
  });

  it('shows a success toast after renaming', async () => {
    mockUpdateProjectNameUseCase.execute.mockResolvedValueOnce(undefined);
    await useProjectStore.getState().updateProjectName('project-1', 'Ultramarines');
    const toasts = useProjectStore.getState().toasts;
    expect(toasts).toHaveLength(1);
    expect(toasts[0].type).toBe('success');
  });

  it('rolls back the optimistic update and shows an error toast on failure', async () => {
    mockUpdateProjectNameUseCase.execute.mockRejectedValueOnce(new Error('boom'));
    const result = await useProjectStore.getState().updateProjectName('project-1', 'Ultramarines');
    expect(result).toBe(false);
    const storedProject = useProjectStore.getState().projects.find((p) => p.id === 'project-1');
    expect(storedProject!.name).toBe('Space Marines');
    const toasts = useProjectStore.getState().toasts;
    expect(toasts).toHaveLength(1);
    expect(toasts[0].type).toBe('error');
  });

  it('returns false and rolls back when the project is missing from the store', async () => {
    useProjectStore.setState({ projects: [] });
    mockUpdateProjectNameUseCase.execute.mockResolvedValueOnce(undefined);
    const result = await useProjectStore.getState().updateProjectName('project-1', 'Ultramarines');
    expect(result).toBe(false);
    expect(useProjectStore.getState().projects).toHaveLength(0);
    const toasts = useProjectStore.getState().toasts;
    expect(toasts).toHaveLength(1);
    expect(toasts[0].type).toBe('error');
  });
});

describe('projectStore addToast', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useProjectStore.setState({
      projects: [],
      isLoading: false,
      toasts: [],
    });
  });

  it('gives a unique id to each toast, even within the same millisecond', () => {
    const { addToast } = useProjectStore.getState();
    addToast('error', 'First message');
    addToast('error', 'Second message');

    const toasts = useProjectStore.getState().toasts;
    expect(toasts).toHaveLength(2);
    expect(toasts[0].id).not.toBe(toasts[1].id);
  });
});

describe('projectStore updateUnitNotes', () => {
  let unit: Unit;
  beforeEach(() => {
    jest.clearAllMocks();
    unit = new Unit('unit-1', 'Intercessor', 'project-1', [], 'Existing notes');
    useProjectStore.setState({
      projects: [new Project('project-1', 'Space Marines', [unit])],
      isLoading: false,
      toasts: [],
    });
  });

  it('optimistically updates the notes in the store and returns true', async () => {
    mockUpdateUnitNotesUseCase.execute.mockResolvedValueOnce(undefined);
    const result = await useProjectStore.getState().updateUnitNotes('unit-1', 'New notes');
    expect(result).toBe(true);
    const storedUnit = useProjectStore
      .getState()
      .projects.flatMap((p) => p.units)
      .find((u) => u.id === 'unit-1');
    expect(storedUnit!.notes).toBe('New notes');
    expect(mockUpdateUnitNotesUseCase.execute).toHaveBeenCalledWith('unit-1', 'New notes');
  });

  it('shows a success toast after saving notes', async () => {
    mockUpdateUnitNotesUseCase.execute.mockResolvedValueOnce(undefined);
    await useProjectStore.getState().updateUnitNotes('unit-1', 'New notes');
    const toasts = useProjectStore.getState().toasts;
    expect(toasts).toHaveLength(1);
    expect(toasts[0].type).toBe('success');
  });

  it('rolls back the notes and shows an error toast on failure', async () => {
    mockUpdateUnitNotesUseCase.execute.mockRejectedValueOnce(new Error('boom'));
    const result = await useProjectStore.getState().updateUnitNotes('unit-1', 'New notes');
    expect(result).toBe(false);
    const storedUnit = useProjectStore
      .getState()
      .projects.flatMap((p) => p.units)
      .find((u) => u.id === 'unit-1');
    expect(storedUnit!.notes).toBe('Existing notes');
    const toasts = useProjectStore.getState().toasts;
    expect(toasts).toHaveLength(1);
    expect(toasts[0].type).toBe('error');
  });
});

describe('projectStore PROJECT_CREATED event', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useProjectStore.setState({
      projects: [],
      isLoading: false,
      toasts: [],
    });
  });

  it('emits PROJECT_CREATED with the project id when addProject succeeds', async () => {
    const { createProjectUseCase, getAllProjectsUseCase } = jest.requireMock('@/di/container');
    createProjectUseCase.execute.mockResolvedValueOnce(new Project('proj-1', 'Orks', []));
    getAllProjectsUseCase.execute.mockResolvedValueOnce([new Project('proj-1', 'Orks', [])]);

    const events: { type: string; projectId?: string }[] = [];
    const unsubscribe = subscribeProjectEvents((event) => events.push(event));

    await useProjectStore.getState().addProject('Orks');

    expect(events).toHaveLength(1);
    expect(events[0].type).toBe('PROJECT_CREATED');
    expect(events[0].projectId).toBe('proj-1');

    unsubscribe();
  });

  it('does not emit PROJECT_CREATED when addProject fails', async () => {
    const { createProjectUseCase } = jest.requireMock('@/di/container');
    createProjectUseCase.execute.mockRejectedValueOnce(new ProjectNameNotUniqueError('Orks'));

    const events: { type: string; projectId?: string }[] = [];
    const unsubscribe = subscribeProjectEvents((event) => events.push(event));

    await useProjectStore.getState().addProject('Orks');

    expect(events).toHaveLength(0);

    unsubscribe();
  });

  it('shows an error toast when the project name is already in use (BEA-92)', async () => {
    const { createProjectUseCase } = jest.requireMock('@/di/container');
    createProjectUseCase.execute.mockRejectedValueOnce(new ProjectNameNotUniqueError('Orks'));
    useProjectStore.setState({ toasts: [] });

    await useProjectStore.getState().addProject('Orks');

    const toasts = useProjectStore.getState().toasts;
    expect(toasts).toHaveLength(1);
    expect(toasts[0].type).toBe('error');
    expect(toasts[0].message).toBe('This name is already in use');
  });

  it('stops delivering events after unsubscribe', async () => {
    const { createProjectUseCase, getAllProjectsUseCase } = jest.requireMock('@/di/container');
    createProjectUseCase.execute.mockResolvedValueOnce(new Project('proj-2', 'Necrons', []));
    getAllProjectsUseCase.execute.mockResolvedValueOnce([new Project('proj-2', 'Necrons', [])]);

    const events: { type: string; projectId?: string }[] = [];
    const unsubscribe = subscribeProjectEvents((event) => events.push(event));
    unsubscribe();

    await useProjectStore.getState().addProject('Necrons');

    expect(events).toHaveLength(0);
  });
});
