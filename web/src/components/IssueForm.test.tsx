import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { IssueForm } from './IssueForm';
import * as issuesApi from '../api/issues';

vi.mock('../api/issues', () => ({
  createIssue: vi.fn(),
}));

describe('IssueForm', () => {
  const mockOnClose = vi.fn();
  const mockOnCreate = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders form with all fields', () => {
    render(<IssueForm onClose={mockOnClose} onCreate={mockOnCreate} />);

    expect(screen.getByText('New Issue')).toBeInTheDocument();
    expect(screen.getByLabelText(/Title/)).toBeInTheDocument();
    expect(screen.getByText('Description')).toBeInTheDocument();
    expect(screen.getByText('Working Directory')).toBeInTheDocument();
  });

  it('renders Create Issue button', () => {
    render(<IssueForm onClose={mockOnClose} onCreate={mockOnCreate} />);

    expect(screen.getByText('Create Issue')).toBeInTheDocument();
  });

  it('renders Cancel button', () => {
    render(<IssueForm onClose={mockOnClose} onCreate={mockOnCreate} />);

    expect(screen.getByText('Cancel')).toBeInTheDocument();
  });

  it('calls onClose when Cancel is clicked', () => {
    render(<IssueForm onClose={mockOnClose} onCreate={mockOnCreate} />);

    fireEvent.click(screen.getByText('Cancel'));
    expect(mockOnClose).toHaveBeenCalled();
  });

  it('calls onClose when backdrop is clicked', () => {
    const { container } = render(
      <IssueForm onClose={mockOnClose} onCreate={mockOnCreate} />
    );

    const backdrop = container.querySelector('.bg-black\\/50');
    if (backdrop) {
      fireEvent.click(backdrop);
    }
    expect(mockOnClose).toHaveBeenCalled();
  });

  it('calls onClose when close button is clicked', () => {
    const { container } = render(
      <IssueForm onClose={mockOnClose} onCreate={mockOnCreate} />
    );

    const closeButton = container.querySelector('button svg')?.parentElement;
    if (closeButton) {
      fireEvent.click(closeButton);
    }
    expect(mockOnClose).toHaveBeenCalled();
  });

  it('disables Create Issue button when title is empty', () => {
    render(<IssueForm onClose={mockOnClose} onCreate={mockOnCreate} />);

    expect(screen.getByText('Create Issue')).toBeDisabled();
  });

  it('enables Create Issue button when title is provided', () => {
    render(<IssueForm onClose={mockOnClose} onCreate={mockOnCreate} />);

    fireEvent.change(screen.getByLabelText(/Title/), {
      target: { value: 'Test Issue' },
    });

    expect(screen.getByText('Create Issue')).not.toBeDisabled();
  });

  it('disables Create Issue button when title is only whitespace', () => {
    render(<IssueForm onClose={mockOnClose} onCreate={mockOnCreate} />);

    fireEvent.change(screen.getByLabelText(/Title/), {
      target: { value: '   ' },
    });

    expect(screen.getByText('Create Issue')).toBeDisabled();
  });

  it('submits form with correct data', async () => {
    vi.mocked(issuesApi.createIssue).mockResolvedValue('123');

    render(<IssueForm onClose={mockOnClose} onCreate={mockOnCreate} />);

    fireEvent.change(screen.getByLabelText(/Title/), {
      target: { value: 'Test Issue' },
    });
    fireEvent.change(screen.getByPlaceholderText('Issue description...'), {
      target: { value: 'Test description' },
    });
    fireEvent.change(screen.getByPlaceholderText('D:/git/project'), {
      target: { value: 'D:/git/project' },
    });

    fireEvent.click(screen.getByText('Create Issue'));

    await waitFor(() => {
      expect(issuesApi.createIssue).toHaveBeenCalledWith({
        title: 'Test Issue',
        body: 'Test description',
        workingDir: 'D:/git/project',
        status: 'pending',
      });
    });
  });

  it('calls onCreate and onClose on successful submit', async () => {
    vi.mocked(issuesApi.createIssue).mockResolvedValue('123');

    render(<IssueForm onClose={mockOnClose} onCreate={mockOnCreate} />);

    fireEvent.change(screen.getByLabelText(/Title/), {
      target: { value: 'Test Issue' },
    });

    fireEvent.click(screen.getByText('Create Issue'));

    await waitFor(() => {
      expect(mockOnCreate).toHaveBeenCalled();
      expect(mockOnClose).toHaveBeenCalled();
    });
  });

  it('shows Creating... text while submitting', async () => {
    vi.mocked(issuesApi.createIssue).mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve('123'), 100))
    );

    render(<IssueForm onClose={mockOnClose} onCreate={mockOnCreate} />);

    fireEvent.change(screen.getByLabelText(/Title/), {
      target: { value: 'Test Issue' },
    });

    fireEvent.click(screen.getByText('Create Issue'));

    expect(screen.getByText('Creating...')).toBeInTheDocument();
  });

  it('shows error message on submit failure', async () => {
    vi.mocked(issuesApi.createIssue).mockRejectedValue(
      new Error('Network error')
    );

    render(<IssueForm onClose={mockOnClose} onCreate={mockOnCreate} />);

    fireEvent.change(screen.getByLabelText(/Title/), {
      target: { value: 'Test Issue' },
    });

    fireEvent.click(screen.getByText('Create Issue'));

    await waitFor(() => {
      expect(screen.getByText('Network error')).toBeInTheDocument();
    });
  });

  it('shows generic error message for non-Error objects', async () => {
    vi.mocked(issuesApi.createIssue).mockRejectedValue('Unknown error');

    render(<IssueForm onClose={mockOnClose} onCreate={mockOnCreate} />);

    fireEvent.change(screen.getByLabelText(/Title/), {
      target: { value: 'Test Issue' },
    });

    fireEvent.click(screen.getByText('Create Issue'));

    await waitFor(() => {
      expect(screen.getByText('Failed to create issue')).toBeInTheDocument();
    });
  });

  it('trims whitespace from inputs', async () => {
    vi.mocked(issuesApi.createIssue).mockResolvedValue('123');

    render(<IssueForm onClose={mockOnClose} onCreate={mockOnCreate} />);

    fireEvent.change(screen.getByLabelText(/Title/), {
      target: { value: '  Test Issue  ' },
    });
    fireEvent.change(screen.getByPlaceholderText('Issue description...'), {
      target: { value: '  Test description  ' },
    });
    fireEvent.change(screen.getByPlaceholderText('D:/git/project'), {
      target: { value: '  D:/git/project  ' },
    });

    fireEvent.click(screen.getByText('Create Issue'));

    await waitFor(() => {
      expect(issuesApi.createIssue).toHaveBeenCalledWith({
        title: 'Test Issue',
        body: 'Test description',
        workingDir: 'D:/git/project',
        status: 'pending',
      });
    });
  });

  it('disables all inputs while submitting', async () => {
    vi.mocked(issuesApi.createIssue).mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve('123'), 100))
    );

    render(<IssueForm onClose={mockOnClose} onCreate={mockOnCreate} />);

    fireEvent.change(screen.getByLabelText(/Title/), {
      target: { value: 'Test Issue' },
    });

    fireEvent.click(screen.getByText('Create Issue'));

    expect(screen.getByLabelText(/Title/)).toBeDisabled();
    expect(screen.getByPlaceholderText('Issue description...')).toBeDisabled();
    expect(screen.getByPlaceholderText('D:/git/project')).toBeDisabled();
    expect(screen.getByText('Cancel')).toBeDisabled();
  });

  it('submits with selected status', async () => {
    vi.mocked(issuesApi.createIssue).mockResolvedValue('123');

    render(<IssueForm onClose={mockOnClose} onCreate={mockOnCreate} />);

    fireEvent.change(screen.getByLabelText(/Title/), {
      target: { value: 'Test Issue' },
    });

    const statusSelect = screen.getByRole('combobox');
    fireEvent.change(statusSelect, { target: { value: 'backlog' } });

    fireEvent.click(screen.getByText('Create Issue'));

    await waitFor(() => {
      expect(issuesApi.createIssue).toHaveBeenCalledWith({
        title: 'Test Issue',
        body: '',
        workingDir: '',
        status: 'backlog',
      });
    });
  });

});
