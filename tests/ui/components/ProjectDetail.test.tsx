import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ProjectDetail } from '../../../src/ui/components/ProjectDetail';
import { Project } from '@/core/entities/Project';
import { Unit } from '@/core/entities/Unit';
import { Todo } from '@/core/entities/Todo';

// Mock react-router-dom
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  useParams: () => ({ id: 'project-1' }),
  useNavigate: () => mockNavigate,
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));

// Mock the project context
const mockGetProjectByIdUseCase = { execute: jest.fn() };
jest.mock('../../../src/ui/contexts/projectContext', () => ({
  useProjectContext: () => ({
    getProjectByIdUseCase: mockGetProjectByIdUseCase,
  }),
}));

// Mock the project store
const mockAddUnit = jest.fn();
const mockDeleteProject = jest.fn();
const mockUpdateProjectName = jest.fn();
const mockUseProjectStore = jest.fn();
jest.mock('../../../src/ui/stores/projectStore', () => ({
  useProjectStore: () => mockUseProjectStore(),
}));

const makeTodo = (id: string, label: string, status: 'TODO' | 'DONE', order: number) =>
  new Todo(id, label, status, order);

const makeUnit = (id: string, name: string, code: string): Unit =>
  new Unit(id, name, code, 'project-1', [makeTodo('todo-1', 'Assembly', 'TODO', 10)], '');

const makeProject = (units: Unit[]): Project =>
  new Project('project-1', 'Space Marines', 'SM', units);

// Renaming starts from the project actions menu (BEA-95)
const startRenaming = async () => {
  fireEvent.click(await screen.findByRole('button', { name: 'Project actions' }));
  fireEvent.click(screen.getByRole('menuitem', { name: 'Rename project' }));
};

describe('ProjectDetail add unit', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetProjectByIdUseCase.execute.mockResolvedValue(makeProject([]));
    mockUseProjectStore.mockReturnValue({
      addUnit: mockAddUnit,
      deleteProject: mockDeleteProject,
      projects: [makeProject([])],
      updateProjectName: mockUpdateProjectName,
    });
  });

  it('displays the newly added unit immediately without re-fetching the project', async () => {
    mockGetProjectByIdUseCase.execute.mockResolvedValueOnce(makeProject([]));
    const updatedProject = makeProject([makeUnit('unit-1', 'Intercessors', 'INT-01')]);
    mockAddUnit.mockResolvedValueOnce(updatedProject);

    render(<ProjectDetail />);

    fireEvent.click(await screen.findByRole('button', { name: 'Add unit' }));
    const [nameInput, codeInput] = screen.getAllByRole('textbox');
    fireEvent.change(nameInput, { target: { value: 'Intercessors' } });
    fireEvent.change(codeInput, { target: { value: 'INT-01' } });
    fireEvent.click(screen.getByText('Submit'));

    expect(await screen.findByText('Intercessors')).toBeInTheDocument();

    // The initial load is the only call to getProjectByIdUseCase
    await waitFor(() => {
      expect(mockGetProjectByIdUseCase.execute).toHaveBeenCalledTimes(1);
    });
    expect(mockAddUnit).toHaveBeenCalledWith('project-1', 'Intercessors', 'INT-01');
  });

  it('keeps the previous display when addUnit returns null', async () => {
    mockGetProjectByIdUseCase.execute.mockResolvedValueOnce(makeProject([]));
    mockAddUnit.mockResolvedValueOnce(null);

    render(<ProjectDetail />);

    fireEvent.click(await screen.findByRole('button', { name: 'Add unit' }));
    const [nameInput, codeInput] = screen.getAllByRole('textbox');
    fireEvent.change(nameInput, { target: { value: 'Intercessors' } });
    fireEvent.change(codeInput, { target: { value: 'INT-01' } });
    fireEvent.click(screen.getByText('Submit'));

    await waitFor(() => {
      expect(mockAddUnit).toHaveBeenCalledTimes(1);
    });
    expect(
      screen.getByText('No units, please add new one to start your wonderful painting journey!'),
    ).toBeInTheDocument();
    expect(mockGetProjectByIdUseCase.execute).toHaveBeenCalledTimes(1);
  });
});

describe('ProjectDetail - inline project name editing (BEA-68)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetProjectByIdUseCase.execute.mockResolvedValue(makeProject([]));
    mockUseProjectStore.mockReturnValue({
      addUnit: mockAddUnit,
      deleteProject: mockDeleteProject,
      projects: [makeProject([])],
      updateProjectName: mockUpdateProjectName,
    });
  });

  it('offers a "Rename project" action in the project actions menu (BEA-95)', async () => {
    render(<ProjectDetail />);

    expect(await screen.findByRole('heading', { name: 'Space Marines' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Project actions' }));
    expect(screen.getByRole('menuitem', { name: 'Rename project' })).toBeInTheDocument();
  });

  it('turns the name into a prefilled input when the edit icon is clicked', async () => {
    render(<ProjectDetail />);

    await startRenaming();

    const input = screen.getByLabelText('Edit project name') as HTMLInputElement;
    expect(input.value).toBe('Space Marines');
    expect(screen.getByLabelText('Save project name')).toBeInTheDocument();
    expect(screen.getByLabelText('Cancel project name edit')).toBeInTheDocument();
  });

  it('saves the new name via the store on submit', async () => {
    mockUpdateProjectName.mockResolvedValueOnce(true);
    render(<ProjectDetail />);

    await startRenaming();
    const input = screen.getByLabelText('Edit project name') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'Ultramarines' } });
    fireEvent.click(screen.getByLabelText('Save project name'));

    await waitFor(() => {
      expect(mockUpdateProjectName).toHaveBeenCalledWith('project-1', 'Ultramarines');
    });
  });

  it('shows a validation error and does not save when the name is empty', async () => {
    render(<ProjectDetail />);

    await startRenaming();
    const input = screen.getByLabelText('Edit project name') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '   ' } });
    fireEvent.click(screen.getByLabelText('Save project name'));

    expect(await screen.findByRole('alert')).toHaveTextContent('Project name cannot be empty');
    expect(mockUpdateProjectName).not.toHaveBeenCalled();
  });

  it('cancels and restores the original name without saving', async () => {
    render(<ProjectDetail />);

    await startRenaming();
    const input = screen.getByLabelText('Edit project name') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'Ultramarines' } });
    fireEvent.click(screen.getByLabelText('Cancel project name edit'));

    expect(screen.getByRole('heading', { name: 'Space Marines' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Save project name')).not.toBeInTheDocument();
    expect(mockUpdateProjectName).not.toHaveBeenCalled();
  });
});

describe('ProjectDetail - page layout (BEA-95)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetProjectByIdUseCase.execute.mockResolvedValue(
      makeProject([makeUnit('unit-1', 'Intercessors', 'INT-01')]),
    );
    mockUseProjectStore.mockReturnValue({
      addUnit: mockAddUnit,
      deleteProject: mockDeleteProject,
      projects: [],
      updateProjectName: mockUpdateProjectName,
    });
  });

  it('shows each unit as a link with its full code and the steps left', async () => {
    render(<ProjectDetail />);

    expect(await screen.findByRole('link', { name: 'Intercessors' })).toHaveAttribute(
      'href',
      '/units/unit-1',
    );
    expect(screen.getByText('SM-INT-01 · 1 left')).toBeInTheDocument();
  });

  it('summarises the number of units and finished units', async () => {
    render(<ProjectDetail />);

    expect(await screen.findByText('1 unit · 0 finished')).toBeInTheDocument();
  });

  it('no longer shows a danger zone', async () => {
    render(<ProjectDetail />);

    await screen.findByRole('heading', { name: 'Space Marines' });
    expect(screen.queryByText('Danger zone')).not.toBeInTheDocument();
  });

  it('deletes the project from the project actions menu after confirmation', async () => {
    mockDeleteProject.mockResolvedValueOnce(undefined);
    render(<ProjectDetail />);

    fireEvent.click(await screen.findByRole('button', { name: 'Project actions' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete project…' }));
    expect(screen.getByRole('dialog', { name: 'Confirm Deletion' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => {
      expect(mockDeleteProject).toHaveBeenCalledWith('project-1');
    });
    expect(mockNavigate).toHaveBeenCalledWith('/');
  });
});
