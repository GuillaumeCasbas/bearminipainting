import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { HomePage } from '../../../src/ui/components/HomePage';

// Mock the child components to isolate HomePage layout tests
jest.mock('../../../src/ui/components/ProjectList', () => ({
  __esModule: true,
  default: ({ headerAction }: { headerAction?: React.ReactNode }) => (
    <section>
      <h2>ProjectList</h2>
      {headerAction}
    </section>
  ),
}));
jest.mock('../../../src/ui/components/ProjectForm', () => ({
  __esModule: true,
  ProjectForm: () => <form aria-label="Create a new project" />,
}));

let projectEventListener: (() => void) | null = null;
jest.mock('../../../src/ui/stores/projectStore', () => ({
  useProjectStore: () => ({ projects: [] }),
  subscribeProjectEvents: (listener: () => void) => {
    projectEventListener = listener;
    return () => {
      projectEventListener = null;
    };
  },
}));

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

const renderHomePageSettled = async () => {
  render(<HomePage />);
  await waitFor(() => {
    expect(
      screen.getByText('Nothing that close yet. Push a miniature to the final stretch!'),
    ).toBeInTheDocument();
  });
};

describe('HomePage (BEA-95)', () => {
  afterEach(() => {
    setViewport(true);
  });

  it('shows the "Almost there!" section before the project list', async () => {
    await renderHomePageSettled();

    const headings = screen.getAllByRole('heading', { level: 2 });
    expect(headings.map((heading) => heading.textContent)).toEqual([
      'Almost there!',
      'ProjectList',
    ]);
  });

  it('no longer shows a sidebar with the project form', async () => {
    await renderHomePageSettled();

    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    expect(screen.queryByRole('form')).not.toBeInTheDocument();
  });

  it('puts the "New project" button next to the project list title on large screens', async () => {
    await renderHomePageSettled();

    const projectList = screen.getByRole('heading', { name: 'ProjectList' }).parentElement!;
    expect(within(projectList).getByRole('button', { name: 'New project' })).toBeInTheDocument();
  });

  it('shows a floating "New project" button on small screens', async () => {
    setViewport(false);
    await renderHomePageSettled();

    const projectList = screen.getByRole('heading', { name: 'ProjectList' }).parentElement!;
    expect(within(projectList).queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'New project' })).toBeInTheDocument();
  });

  it('opens the project form in a dialog', async () => {
    await renderHomePageSettled();

    fireEvent.click(screen.getByRole('button', { name: 'New project' }));

    const dialog = screen.getByRole('dialog', { name: 'Create a new project' });
    expect(within(dialog).getByRole('form', { name: 'Create a new project' })).toBeInTheDocument();
  });

  it('closes the dialog once a project has been created', async () => {
    await renderHomePageSettled();
    fireEvent.click(screen.getByRole('button', { name: 'New project' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    act(() => projectEventListener?.());

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
