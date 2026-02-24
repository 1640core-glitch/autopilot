import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { IssueDetail } from './IssueDetail';
import * as useIssueDetailHook from '../hooks/useIssueDetail';

vi.mock('../hooks/useIssueDetail', () => ({
  useIssueDetail: vi.fn(),
}));

vi.mock('../api/issues', () => ({
  updateIssueStatus: vi.fn(),
  addComment: vi.fn(),
  fetchComments: vi.fn(),
}));

const mockIssue = {
  id: '1',
  title: 'Test Issue',
  body: 'Test body content',
  status: 'pending' as const,
  workingDir: 'D:/git/project',
  createdAt: '2024-01-01T00:00:00',
  updatedAt: '2024-01-01T00:00:00',
};

const mockComments = [
  { id: '1', issueId: '1', body: 'Comment 1', createdAt: '2024-01-01T00:00:00' },
  { id: '2', issueId: '1', body: 'Comment 2', createdAt: '2024-01-01T01:00:00' },
];

const createMockHookResult = (overrides = {}) => ({
  issue: mockIssue,
  comments: mockComments,
  loading: false,
  error: null,
  setIssue: vi.fn(),
  setComments: vi.fn(),
  setError: vi.fn(),
  reloadData: vi.fn(),
  ...overrides,
});

describe('IssueDetail', () => {
  const mockOnClose = vi.fn();
  const mockOnStatusChange = vi.fn();
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useIssueDetailHook.useIssueDetail).mockReturnValue(createMockHookResult());
  });

  it('renders loading state when loading', () => {
    vi.mocked(useIssueDetailHook.useIssueDetail).mockReturnValue(
      createMockHookResult({ loading: true, issue: null })
    );

    render(
      <IssueDetail
        issueId="1"
        onClose={mockOnClose}
        onStatusChange={mockOnStatusChange}
      />
    );
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('renders issue details after loading', () => {
    render(
      <IssueDetail
        issueId="1"
        onClose={mockOnClose}
        onStatusChange={mockOnStatusChange}
      />
    );

    expect(screen.getByText('#1 Test Issue')).toBeInTheDocument();
    expect(screen.getByText('Test body content')).toBeInTheDocument();
  });

  it('calls useIssueDetail hook with issueId and refreshTrigger', () => {
    render(
      <IssueDetail
        issueId="1"
        onClose={mockOnClose}
        onStatusChange={mockOnStatusChange}
        refreshTrigger={5}
      />
    );

    expect(useIssueDetailHook.useIssueDetail).toHaveBeenCalledWith('1', 5);
  });

  it('refetches when refreshTrigger changes', () => {
    const { rerender } = render(
      <IssueDetail
        issueId="1"
        onClose={mockOnClose}
        onStatusChange={mockOnStatusChange}
        refreshTrigger={0}
      />
    );

    expect(useIssueDetailHook.useIssueDetail).toHaveBeenCalledWith('1', 0);

    rerender(
      <IssueDetail
        issueId="1"
        onClose={mockOnClose}
        onStatusChange={mockOnStatusChange}
        refreshTrigger={1}
      />
    );

    expect(useIssueDetailHook.useIssueDetail).toHaveBeenCalledWith('1', 1);
  });

  it('renders comments', () => {
    render(
      <IssueDetail
        issueId="1"
        onClose={mockOnClose}
        onStatusChange={mockOnStatusChange}
      />
    );

    expect(screen.getByText('Comments (2)')).toBeInTheDocument();
  });

  it('handles error state', () => {
    vi.mocked(useIssueDetailHook.useIssueDetail).mockReturnValue(
      createMockHookResult({ error: 'Network error', issue: null })
    );

    render(
      <IssueDetail
        issueId="1"
        onClose={mockOnClose}
        onStatusChange={mockOnStatusChange}
      />
    );

    expect(screen.getByText('Network error')).toBeInTheDocument();
  });

  it('handles issue not found', () => {
    vi.mocked(useIssueDetailHook.useIssueDetail).mockReturnValue(
      createMockHookResult({ error: 'Issue not found', issue: null })
    );

    render(
      <IssueDetail
        issueId="1"
        onClose={mockOnClose}
        onStatusChange={mockOnStatusChange}
      />
    );

    expect(screen.getByText('Issue not found')).toBeInTheDocument();
  });

});
