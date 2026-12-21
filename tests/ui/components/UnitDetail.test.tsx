import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { UnitDetail } from '../../../src/ui/components/UnitDetail';
import { Project } from '@/core/entities/Project';
import { Unit } from '@/core/entities/Unit';
import { Todo } from '@/core/entities/Todo';

// Mock react-router-dom
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  useParams: () => ({ unitId: 'unit-1' }),
  useNavigate: () => mockNavigate,
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));

// Mock the project context
const mockGetUnitByIdUseCase = { execute: jest.fn() };
const mockGetProjectByIdUseCase = { execute: jest.fn() };
jest.mock('../../../src/ui/contexts/projectContext', () => ({
  useProjectContext: () => ({
    getUnitByIdUseCase: mockGetUnitByIdUseCase,
    getProjectByIdUseCase: mockGetProjectByIdUseCase,
  }),
}));

// Mock the project store
const mockUpdateUnitName = jest.fn();
const mockUseProjectStore = jest.fn();
jest.mock('../../../src/ui/stores/projectStore', () => ({
  useProjectStore: () => mockUseProjectStore(),
}));

// Mock the UI preferences store
const mockUseUiPreferencesStore = jest.fn();
jest.mock('../../../src/ui/stores/uiPreferencesStore', () => ({
  useUiPreferencesStore: () => mockUseUiPreferencesStore(),
}));

const makeTodo = (id: string, label: string, status: 'TODO' | 'DONE', order: number) =>
  new Todo(id, label, status, order);

const makeUnit = (overrides: Partial<Unit> = {}): Unit =>
  new Unit(
    overrides.id ?? 'unit-1',
    overrides.name ?? 'Intercessor Squad',
    overrides.code ?? 'INT-01',
    overrides.projectId ?? 'project-1',
    overrides.todos ?? [
      makeTodo('todo-1', 'Assembly', 'TODO', 10),
      makeTodo('todo-2', 'Primer', 'TODO', 20),
      makeTodo('todo-3', 'Basecoat', 'DONE', 30),
    ],
    overrides.notes ?? '',
  );

const makeProject = (overrides: Partial<Project> = {}): Project =>
  new Project(
    overrides.id ?? 'project-1',
    overrides.name ?? 'Space Marines',
    overrides.code ?? 'SM',
    overrides.units ?? [makeUnit()],
  );

// Renaming starts from the unit actions menu (BEA-95)
const startRenaming = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Unit actions' }));
  fireEvent.click(screen.getByRole('menuitem', { name: 'Rename unit' }));
};

describe('UnitDetail - inline name editing (BEA-38)', () => {
  let mockProjects: Project[];

  beforeEach(() => {
    jest.clearAllMocks();
    mockProjects = [makeProject()];
    mockUseProjectStore.mockReturnValue({
      projects: mockProjects,
      toggleTodoStatus: jest.fn(),
      addTodo: jest.fn(),
      deleteTodo: jest.fn(),
      deleteUnit: jest.fn(),
      reorderTodos: jest.fn(),
      updateUnitName: mockUpdateUnitName,
    });
    mockUseUiPreferencesStore.mockReturnValue({
      hideDoneTodos: false,
      setHideDoneTodos: jest.fn(),
    });
  });

  it('should offer a "Rename unit" action in the unit actions menu (BEA-95)', () => {
    render(<UnitDetail />);

    expect(screen.getByRole('heading', { name: 'Intercessor Squad' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Unit actions' }));
    expect(screen.getByRole('menuitem', { name: 'Rename unit' })).toBeInTheDocument();
  });

  it('should turn the name into a prefilled input when the edit icon is clicked', () => {
    render(<UnitDetail />);

    startRenaming();

    const input = screen.getByLabelText('Edit unit name') as HTMLInputElement;
    expect(input.tagName).toBe('INPUT');
    expect(input).toHaveValue('Intercessor Squad');
  });

  it('should display submit (✓) and cancel (✕) buttons in edit mode', () => {
    render(<UnitDetail />);

    startRenaming();

    expect(screen.getByLabelText('Save unit name')).toBeInTheDocument();
    expect(screen.getByLabelText('Cancel unit name edit')).toBeInTheDocument();
  });

  it('should save when the submit button is clicked', async () => {
    mockUpdateUnitName.mockResolvedValue(true);

    render(<UnitDetail />);

    startRenaming();
    const input = screen.getByLabelText('Edit unit name') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'Assault Squad' } });
    fireEvent.click(screen.getByLabelText('Save unit name'));

    await waitFor(() => {
      expect(mockUpdateUnitName).toHaveBeenCalledWith('unit-1', 'Assault Squad');
    });
  });

  it('should save when Enter is pressed', async () => {
    mockUpdateUnitName.mockResolvedValue(true);

    render(<UnitDetail />);

    startRenaming();
    const input = screen.getByLabelText('Edit unit name') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'Assault Squad' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    await waitFor(() => {
      expect(mockUpdateUnitName).toHaveBeenCalledWith('unit-1', 'Assault Squad');
    });
  });

  it('should cancel and restore the original name when the cancel button is clicked', async () => {
    render(<UnitDetail />);

    startRenaming();
    const input = screen.getByLabelText('Edit unit name') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'Changed Name' } });
    fireEvent.click(screen.getByLabelText('Cancel unit name edit'));

    await waitFor(() => {
      expect(mockUpdateUnitName).not.toHaveBeenCalled();
    });
    // Read-only name is restored
    expect(screen.getByRole('heading', { name: 'Intercessor Squad' })).toBeInTheDocument();
  });

  it('should show an error and block save when the name is empty', async () => {
    render(<UnitDetail />);

    startRenaming();
    const input = screen.getByLabelText('Edit unit name') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.click(screen.getByLabelText('Save unit name'));

    await waitFor(() => {
      expect(screen.getByText('Unit name cannot be empty')).toBeInTheDocument();
    });
    expect(mockUpdateUnitName).not.toHaveBeenCalled();
  });

  it('should show an error and block save when the name is whitespace only', async () => {
    render(<UnitDetail />);

    startRenaming();
    const input = screen.getByLabelText('Edit unit name') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '   ' } });
    fireEvent.click(screen.getByLabelText('Save unit name'));

    await waitFor(() => {
      expect(screen.getByText('Unit name cannot be empty')).toBeInTheDocument();
    });
    expect(mockUpdateUnitName).not.toHaveBeenCalled();
  });

  it('should keep the input prefilled with the current name when editing starts', () => {
    render(<UnitDetail />);

    startRenaming();
    const input = screen.getByLabelText('Edit unit name') as HTMLInputElement;

    expect(input).toHaveValue('Intercessor Squad');
  });

  it('should exit edit mode after a successful save', async () => {
    mockUpdateUnitName.mockResolvedValue(true);

    render(<UnitDetail />);

    startRenaming();
    const input = screen.getByLabelText('Edit unit name') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'Assault Squad' } });
    fireEvent.click(screen.getByLabelText('Save unit name'));

    await waitFor(() => {
      expect(screen.queryByLabelText('Save unit name')).not.toBeInTheDocument();
      expect(screen.queryByLabelText('Cancel unit name edit')).not.toBeInTheDocument();
    });
  });

  it('should clear the error when the user starts typing again', async () => {
    render(<UnitDetail />);

    startRenaming();
    const input = screen.getByLabelText('Edit unit name') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.click(screen.getByLabelText('Save unit name'));

    await waitFor(() => {
      expect(screen.getByText('Unit name cannot be empty')).toBeInTheDocument();
    });

    // Start typing again
    fireEvent.change(input, { target: { value: 'A' } });

    await waitFor(() => {
      expect(screen.queryByText('Unit name cannot be empty')).not.toBeInTheDocument();
    });
  });

  it('should not call updateUnitName when the name is unchanged', async () => {
    render(<UnitDetail />);

    startRenaming();
    fireEvent.click(screen.getByLabelText('Save unit name'));

    await waitFor(() => {
      expect(mockUpdateUnitName).not.toHaveBeenCalled();
    });
  });

  it('should trim whitespace before saving', async () => {
    mockUpdateUnitName.mockResolvedValue(true);

    render(<UnitDetail />);

    startRenaming();
    const input = screen.getByLabelText('Edit unit name') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '  Assault Squad  ' } });
    fireEvent.click(screen.getByLabelText('Save unit name'));

    await waitFor(() => {
      expect(mockUpdateUnitName).toHaveBeenCalledWith('unit-1', 'Assault Squad');
    });
  });
});

describe('UnitDetail - toggle DONE todos visibility (BEA-30)', () => {
  let mockProjects: Project[];

  const setupStoreMocks = (hideDoneTodos: boolean, unit?: Unit) => {
    mockProjects = [makeProject({ units: [unit ?? makeUnit()] })];
    mockUseProjectStore.mockReturnValue({
      projects: mockProjects,
      toggleTodoStatus: jest.fn(),
      addTodo: jest.fn(),
      deleteTodo: jest.fn(),
      deleteUnit: jest.fn(),
      reorderTodos: jest.fn(),
      updateUnitName: jest.fn(),
    });
    mockUseUiPreferencesStore.mockReturnValue({
      hideDoneTodos,
      setHideDoneTodos: jest.fn(),
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('When DONE todos are visible (hideDoneTodos = false)', () => {
    it('should display all todos (TODO and DONE)', () => {
      setupStoreMocks(false);

      render(<UnitDetail />);

      expect(screen.getByRole('checkbox', { name: 'Assembly', checked: false })).toBeInTheDocument();
      expect(screen.getByRole('checkbox', { name: 'Primer', checked: false })).toBeInTheDocument();
      expect(screen.getByRole('checkbox', { name: 'Basecoat', checked: true })).toBeInTheDocument();
    });

    it('should not show the reordering hint', () => {
      setupStoreMocks(false);

      render(<UnitDetail />);

      expect(
        screen.queryByText('Show done steps to reorder.'),
      ).not.toBeInTheDocument();
    });

    it('should show how many steps are left over all steps', () => {
      setupStoreMocks(false);

      render(<UnitDetail />);

      // 3 steps, 1 done => 2 left
      expect(screen.getByText('2 steps left')).toBeInTheDocument();
    });
  });

  describe('When DONE todos are hidden (hideDoneTodos = true)', () => {
    it('should only display TODO todos', () => {
      setupStoreMocks(true);

      render(<UnitDetail />);

      expect(screen.getByRole('checkbox', { name: 'Assembly', checked: false })).toBeInTheDocument();
      expect(screen.getByRole('checkbox', { name: 'Primer', checked: false })).toBeInTheDocument();
      // DONE todo (Basecoat) is hidden
      expect(screen.queryByRole('checkbox', { name: 'Basecoat' })).not.toBeInTheDocument();
    });

    it('should show the reordering hint when DONE todos are hidden', () => {
      setupStoreMocks(true);

      render(<UnitDetail />);

      expect(
        screen.getByText('Show done steps to reorder.'),
      ).toBeInTheDocument();
    });

    it('should count steps left over all steps, not just visible ones', () => {
      setupStoreMocks(true);

      render(<UnitDetail />);

      expect(screen.getByText('2 steps left')).toBeInTheDocument();
    });
  });

  describe('All todos DONE edge case', () => {
    it('should show the "Ready for the shelf" message when all todos are DONE and DONE are hidden', () => {
      const unit = makeUnit({
        todos: [
          makeTodo('todo-1', 'Assembly', 'DONE', 10),
          makeTodo('todo-2', 'Primer', 'DONE', 20),
          makeTodo('todo-3', 'Basecoat', 'DONE', 30),
        ],
      });
      setupStoreMocks(true, unit);

      render(<UnitDetail />);

      expect(screen.getByText('Ready for the shelf')).toBeInTheDocument();
    });

    it('should keep the "Add a step…" input available when all todos are DONE and hidden', () => {
      const unit = makeUnit({
        todos: [
          makeTodo('todo-1', 'Assembly', 'DONE', 10),
          makeTodo('todo-2', 'Primer', 'DONE', 20),
        ],
      });
      setupStoreMocks(true, unit);

      render(<UnitDetail />);

      expect(screen.getByPlaceholderText('Add a step…')).toBeInTheDocument();
    });

    it('should also show the "Ready for the shelf" message when DONE todos are visible (BEA-95)', () => {
      const unit = makeUnit({
        todos: [
          makeTodo('todo-1', 'Assembly', 'DONE', 10),
          makeTodo('todo-2', 'Primer', 'DONE', 20),
        ],
      });
      setupStoreMocks(false, unit);

      render(<UnitDetail />);

      expect(screen.getByText('Ready for the shelf')).toBeInTheDocument();
      expect(screen.getByText('All done')).toBeInTheDocument();
    });
  });

  describe('No todos edge case', () => {
    it('should show the empty state when a unit has no todos', () => {
      const unit = makeUnit({ todos: [] });
      setupStoreMocks(false, unit);

      render(<UnitDetail />);

      expect(screen.getByText('No steps yet. Add the first one below.')).toBeInTheDocument();
      expect(screen.queryByText('Ready for the shelf')).not.toBeInTheDocument();
    });

    it('should show the empty state when a unit has no todos even when DONE are hidden', () => {
      const unit = makeUnit({ todos: [] });
      setupStoreMocks(true, unit);

      render(<UnitDetail />);

      expect(screen.getByText('No steps yet. Add the first one below.')).toBeInTheDocument();
      expect(screen.queryByText('Ready for the shelf')).not.toBeInTheDocument();
    });
  });

  describe('Completion rate always visible', () => {
    it('should display the completion rate when DONE todos are hidden', () => {
      setupStoreMocks(true);

      render(<UnitDetail />);

      // Unit has 1/3 done => 33%
      expect(screen.getByText('33%')).toBeInTheDocument();
    });

    it('should display the completion rate when DONE todos are visible', () => {
      setupStoreMocks(false);

      render(<UnitDetail />);

      expect(screen.getByText('33%')).toBeInTheDocument();
    });
  });
});

describe('UnitDetail - unit notes', () => {
  const mockUpdateUnitNotes = jest.fn();

  const renderWithNotes = (notes: string) => {
    const unit = makeUnit({ notes });
    mockUseProjectStore.mockReturnValue({
      projects: [makeProject({ units: [unit] })],
      toggleTodoStatus: jest.fn(),
      addTodo: jest.fn(),
      deleteTodo: jest.fn(),
      deleteUnit: jest.fn(),
      reorderTodos: jest.fn(),
      updateUnitName: jest.fn(),
      updateUnitNotes: mockUpdateUnitNotes,
    });
    mockUseUiPreferencesStore.mockReturnValue({
      hideDoneTodos: false,
      setHideDoneTodos: jest.fn(),
    });
    render(<UnitDetail />);
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('always shows the Notes section with an "Add" button when there are no notes (BEA-95)', () => {
    renderWithNotes('');
    expect(screen.getByRole('heading', { name: 'Notes' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add notes to this unit' })).toBeInTheDocument();
  });

  it('opens an empty textarea when the add-notes link is clicked', () => {
    renderWithNotes('');
    fireEvent.click(screen.getByRole('button', { name: 'Add notes to this unit' }));
    const textarea = screen.getByRole('textbox', { name: 'Unit notes' }) as HTMLTextAreaElement;
    expect(textarea.value).toBe('');
    expect(textarea).toHaveAttribute('maxlength', '1500');
  });

  it('shows a "Notes" title and the notes content when notes exist', () => {
    renderWithNotes('Use **blue** for the armor.');
    expect(screen.getByText('Notes')).toBeInTheDocument();
    expect(screen.getByText('blue')).toBeInTheDocument();
    expect(screen.getByText('blue').tagName).toBe('STRONG');
  });

  it('fills the textarea with the current notes when the edit icon is clicked', () => {
    renderWithNotes('Existing ideas');
    fireEvent.click(screen.getByLabelText('Edit unit notes'));
    const textarea = screen.getByRole('textbox', { name: 'Unit notes' }) as HTMLTextAreaElement;
    expect(textarea.value).toBe('Existing ideas');
  });

  it('displays the character counter while editing', () => {
    renderWithNotes('');
    fireEvent.click(screen.getByRole('button', { name: 'Add notes to this unit' }));
    expect(screen.getByText('0/1500 characters')).toBeInTheDocument();
  });

  it('saves the notes via the store when the save button is clicked', async () => {
    mockUpdateUnitNotes.mockResolvedValueOnce(true);
    renderWithNotes('');
    fireEvent.click(screen.getByRole('button', { name: 'Add notes to this unit' }));
    const textarea = screen.getByRole('textbox', { name: 'Unit notes' });
    fireEvent.change(textarea, { target: { value: 'Wash with nuln oil' } });
    fireEvent.click(screen.getByLabelText('Save unit notes'));
    await waitFor(() => {
      expect(mockUpdateUnitNotes).toHaveBeenCalledWith('unit-1', 'Wash with nuln oil');
    });
  });

  it('cancels editing without saving', () => {
    renderWithNotes('Existing ideas');
    fireEvent.click(screen.getByLabelText('Edit unit notes'));
    const textarea = screen.getByRole('textbox', { name: 'Unit notes' });
    fireEvent.change(textarea, { target: { value: 'Should not be saved' } });
    fireEvent.click(screen.getByLabelText('Cancel unit notes edit'));
    expect(mockUpdateUnitNotes).not.toHaveBeenCalled();
    expect(screen.getByText('Existing ideas')).toBeInTheDocument();
  });
});

describe('UnitDetail - page layout (BEA-95)', () => {
  const mockDeleteUnit = jest.fn();
  const mockDeleteTodo = jest.fn();
  const mockToggleTodoStatus = jest.fn();

  const setViewport = (isDesktop: boolean) => {
    window.matchMedia = (query: string) =>
      ({
        matches: isDesktop,
        media: query,
        onchange: null,
        addListener: jest.fn(),
        removeListener: jest.fn(),
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        dispatchEvent: jest.fn(),
      }) as unknown as MediaQueryList;
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseProjectStore.mockReturnValue({
      projects: [makeProject()],
      toggleTodoStatus: mockToggleTodoStatus,
      addTodo: jest.fn(),
      deleteTodo: mockDeleteTodo,
      deleteUnit: mockDeleteUnit,
      reorderTodos: jest.fn(),
      updateUnitName: jest.fn(),
      updateUnitNotes: jest.fn(),
    });
    mockUseUiPreferencesStore.mockReturnValue({
      hideDoneTodos: false,
      setHideDoneTodos: jest.fn(),
    });
  });

  afterEach(() => {
    setViewport(true);
  });

  it('shows a breadcrumb to the home page and the project on large screens', () => {
    render(<UnitDetail />);

    const breadcrumb = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(breadcrumb).toHaveTextContent('Home');
    expect(screen.getByRole('link', { name: 'Space Marines' })).toHaveAttribute(
      'href',
      '/projects/project-1',
    );
  });

  it('shows a back link named after the project on small screens', () => {
    setViewport(false);
    render(<UnitDetail />);

    expect(screen.queryByRole('navigation', { name: 'Breadcrumb' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Space Marines' })).toHaveAttribute(
      'href',
      '/projects/project-1',
    );
  });

  it('no longer shows a danger zone', () => {
    render(<UnitDetail />);

    expect(screen.queryByText('Danger zone')).not.toBeInTheDocument();
  });

  it('opens the delete confirmation from the unit actions menu', async () => {
    mockDeleteUnit.mockResolvedValueOnce(undefined);
    render(<UnitDetail />);

    fireEvent.click(screen.getByRole('button', { name: 'Unit actions' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete unit…' }));
    expect(screen.getByRole('dialog', { name: 'Confirm Deletion' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => {
      expect(mockDeleteUnit).toHaveBeenCalledWith('unit-1');
    });
    expect(mockNavigate).toHaveBeenCalledWith('/projects/project-1');
  });

  it('toggles a step when its label is clicked', () => {
    render(<UnitDetail />);

    fireEvent.click(screen.getByText('Assembly'));
    expect(mockToggleTodoStatus).toHaveBeenCalledWith('unit-1', 'todo-1');
  });

  it('deletes a step from its trash button on large screens', () => {
    render(<UnitDetail />);

    fireEvent.click(screen.getByRole('button', { name: 'Delete Assembly' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete this step' }));
    expect(mockDeleteTodo).toHaveBeenCalledWith('unit-1', 'todo-1');
  });

  it('deletes a step from its "more actions" menu on small screens', () => {
    setViewport(false);
    render(<UnitDetail />);

    fireEvent.click(screen.getByRole('button', { name: 'More actions for Assembly' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete this step' }));
    expect(mockDeleteTodo).toHaveBeenCalledWith('unit-1', 'todo-1');
  });

  it('disables the drag handles while done steps are hidden', () => {
    mockUseUiPreferencesStore.mockReturnValue({
      hideDoneTodos: true,
      setHideDoneTodos: jest.fn(),
    });
    render(<UnitDetail />);

    expect(screen.getByRole('button', { name: 'Drag to reorder Assembly' })).toBeDisabled();
  });

  it('shows the "Hide done" switch next to the steps title', () => {
    render(<UnitDetail />);

    expect(screen.getByRole('heading', { name: 'Steps' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Hide done steps' })).toBeInTheDocument();
  });
});
