import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { UnitForm } from '../../../src/ui/components/UnitForm';

describe('UnitForm', () => {
  const mockOnClose = jest.fn();
  const mockOnSubmit = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockOnSubmit.mockResolvedValue(undefined);
  });

  const fillAndSubmit = (name: string) => {
    fireEvent.change(screen.getByLabelText(/Name/), { target: { value: name } });
    // fireEvent.submit bypasses the browser's native required-field validation,
    // letting the component's own validation logic run for empty values too.
    const form = document.getElementsByTagName('form')[0];
    fireEvent.submit(form);
  };

  it('renders only a name field inside the modal (BEA-92)', () => {
    render(<UnitForm onClose={mockOnClose} onSubmit={mockOnSubmit} />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Add Unit')).toBeInTheDocument();
    expect(screen.getAllByRole('textbox')).toHaveLength(1);
    expect(screen.queryByText(/code/i)).not.toBeInTheDocument();
  });

  it('calls onSubmit with the name and closes the modal', async () => {
    render(<UnitForm onClose={mockOnClose} onSubmit={mockOnSubmit} />);
    fillAndSubmit('Intercessors');
    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith('Intercessors');
    });
    await waitFor(() => {
      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });
  });

  it('shows the backend error and keeps the modal open when onSubmit rejects', async () => {
    mockOnSubmit.mockRejectedValueOnce(new Error('This name is already in use'));
    render(<UnitForm onClose={mockOnClose} onSubmit={mockOnSubmit} />);
    fillAndSubmit('Intercessors');
    await waitFor(() => {
      expect(screen.getByText('This name is already in use')).toBeInTheDocument();
    });
    expect(mockOnClose).not.toHaveBeenCalled();
  });

  it('shows an error when the name is empty', () => {
    render(<UnitForm onClose={mockOnClose} onSubmit={mockOnSubmit} />);
    fillAndSubmit('');
    expect(screen.getByText('Unit name cannot be empty')).toBeInTheDocument();
    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  it('clears the error when the user fixes the name and submits again', () => {
    render(<UnitForm onClose={mockOnClose} onSubmit={mockOnSubmit} />);
    fillAndSubmit('   ');
    expect(screen.getByText('Unit name cannot be empty')).toBeInTheDocument();
    fillAndSubmit('Intercessors');
    expect(screen.queryByText('Unit name cannot be empty')).not.toBeInTheDocument();
    expect(mockOnSubmit).toHaveBeenCalledWith('Intercessors');
  });

  it('keeps focus on the input while typing multiple characters (BEA-57)', async () => {
    const user = userEvent.setup();
    render(<UnitForm onClose={mockOnClose} onSubmit={mockOnSubmit} />);
    const nameInput = screen.getByRole('textbox');
    nameInput.focus();
    await user.type(nameInput, 'Intercessors');
    expect(nameInput).toHaveValue('Intercessors');
    expect(nameInput).toHaveFocus();
  });
});
