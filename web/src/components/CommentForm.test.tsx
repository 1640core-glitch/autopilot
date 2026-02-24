import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { CommentForm } from './CommentForm';

describe('CommentForm', () => {
  const mockOnSubmit = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders textarea and submit button', () => {
    render(<CommentForm onSubmit={mockOnSubmit} />);

    expect(screen.getByPlaceholderText('Add a comment...')).toBeInTheDocument();
    expect(screen.getByText('Post Comment')).toBeInTheDocument();
  });

  it('disables submit button when textarea is empty', () => {
    render(<CommentForm onSubmit={mockOnSubmit} />);

    expect(screen.getByText('Post Comment')).toBeDisabled();
  });

  it('enables submit button when textarea has content', () => {
    render(<CommentForm onSubmit={mockOnSubmit} />);

    fireEvent.change(screen.getByPlaceholderText('Add a comment...'), {
      target: { value: 'Test comment' },
    });

    expect(screen.getByText('Post Comment')).not.toBeDisabled();
  });

  it('disables submit button when content is only whitespace', () => {
    render(<CommentForm onSubmit={mockOnSubmit} />);

    fireEvent.change(screen.getByPlaceholderText('Add a comment...'), {
      target: { value: '   ' },
    });

    expect(screen.getByText('Post Comment')).toBeDisabled();
  });

  it('calls onSubmit with trimmed content', async () => {
    mockOnSubmit.mockResolvedValue(undefined);

    render(<CommentForm onSubmit={mockOnSubmit} />);

    fireEvent.change(screen.getByPlaceholderText('Add a comment...'), {
      target: { value: '  Test comment  ' },
    });

    fireEvent.click(screen.getByText('Post Comment'));

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith('Test comment');
    });
  });

  it('clears textarea after successful submit', async () => {
    mockOnSubmit.mockResolvedValue(undefined);

    render(<CommentForm onSubmit={mockOnSubmit} />);

    const textarea = screen.getByPlaceholderText('Add a comment...');
    fireEvent.change(textarea, {
      target: { value: 'Test comment' },
    });

    fireEvent.click(screen.getByText('Post Comment'));

    await waitFor(() => {
      expect(textarea).toHaveValue('');
    });
  });

  it('shows Posting... while submitting', async () => {
    mockOnSubmit.mockImplementation(
      () => new Promise((resolve) => setTimeout(resolve, 100))
    );

    render(<CommentForm onSubmit={mockOnSubmit} />);

    fireEvent.change(screen.getByPlaceholderText('Add a comment...'), {
      target: { value: 'Test comment' },
    });

    fireEvent.click(screen.getByText('Post Comment'));

    expect(screen.getByText('Posting...')).toBeInTheDocument();
  });

  it('disables textarea while submitting', async () => {
    mockOnSubmit.mockImplementation(
      () => new Promise((resolve) => setTimeout(resolve, 100))
    );

    render(<CommentForm onSubmit={mockOnSubmit} />);

    const textarea = screen.getByPlaceholderText('Add a comment...');
    fireEvent.change(textarea, {
      target: { value: 'Test comment' },
    });

    fireEvent.click(screen.getByText('Post Comment'));

    expect(textarea).toBeDisabled();
  });

  it('disables form when disabled prop is true', () => {
    render(<CommentForm onSubmit={mockOnSubmit} disabled />);

    expect(screen.getByPlaceholderText('Add a comment...')).toBeDisabled();
    expect(screen.getByText('Post Comment')).toBeDisabled();
  });

  it('keeps submit button disabled when disabled prop is true even with content', () => {
    render(<CommentForm onSubmit={mockOnSubmit} disabled />);

    fireEvent.change(screen.getByPlaceholderText('Add a comment...'), {
      target: { value: 'Test comment' },
    });

    expect(screen.getByText('Post Comment')).toBeDisabled();
  });

  it('re-enables form after submit completes', async () => {
    mockOnSubmit.mockResolvedValue(undefined);

    render(<CommentForm onSubmit={mockOnSubmit} />);

    const textarea = screen.getByPlaceholderText('Add a comment...');
    fireEvent.change(textarea, {
      target: { value: 'Test comment' },
    });

    fireEvent.click(screen.getByText('Post Comment'));

    await waitFor(() => {
      expect(textarea).not.toBeDisabled();
      expect(screen.getByText('Post Comment')).toBeInTheDocument();
    });
  });

  it('prevents form submission when already submitting', async () => {
    mockOnSubmit.mockImplementation(
      () => new Promise((resolve) => setTimeout(resolve, 100))
    );

    render(<CommentForm onSubmit={mockOnSubmit} />);

    fireEvent.change(screen.getByPlaceholderText('Add a comment...'), {
      target: { value: 'Test comment' },
    });

    fireEvent.click(screen.getByText('Post Comment'));
    fireEvent.click(screen.getByText('Posting...'));

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledTimes(1);
    });
  });
});
