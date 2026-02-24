import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { IssueBoard } from './IssueBoard';

const mockIssues = [
  {
    id: '1',
    title: 'Test Issue 1',
    body: 'Test body 1',
    status: 'pending' as const,
    workingDir: 'D:/git/project1',
    createdAt: '2024-01-01T00:00:00',
    updatedAt: '2024-01-01T00:00:00',
  },
  {
    id: '2',
    title: 'Test Issue 2',
    body: 'Test body 2',
    status: 'assigned' as const,
    workingDir: 'D:/git/project1',
    createdAt: '2024-01-01T00:00:00',
    updatedAt: '2024-01-01T00:00:00',
  },
];

describe('IssueBoard', () => {
  const mockOnSelect = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders issues', () => {
    render(<IssueBoard issues={mockIssues} onSelect={mockOnSelect} />);

    expect(screen.getAllByText('#1').length).toBeGreaterThan(0);
    expect(screen.getAllByText('#2').length).toBeGreaterThan(0);
  });

  it('groups issues by working directory', () => {
    const issuesWithDifferentDirs = [
      ...mockIssues,
      {
        id: '3',
        title: 'Test Issue 3',
        body: 'Test body 3',
        status: 'pending' as const,
        workingDir: 'D:/git/project2',
        createdAt: '2024-01-01T00:00:00',
        updatedAt: '2024-01-01T00:00:00',
      },
    ];

    render(<IssueBoard issues={issuesWithDifferentDirs} onSelect={mockOnSelect} />);

    expect(screen.getAllByText('project1').length).toBeGreaterThan(0);
    expect(screen.getAllByText('project2').length).toBeGreaterThan(0);
  });

  it('shows no active issues message when list is empty', () => {
    render(<IssueBoard issues={[]} onSelect={mockOnSelect} />);

    expect(screen.getByText('No active issues')).toBeInTheDocument();
  });

  it('does not filter out closed issues from display calculation', () => {
    const issuesWithClosed = [
      ...mockIssues,
      {
        id: '3',
        title: 'Closed Issue',
        body: 'Test body 3',
        status: 'closed' as const,
        workingDir: 'D:/git/project1',
        createdAt: '2024-01-01T00:00:00',
        updatedAt: '2024-01-01T00:00:00',
      },
    ];

    render(<IssueBoard issues={issuesWithClosed} onSelect={mockOnSelect} />);

    expect(screen.queryByText('Closed Issue')).not.toBeInTheDocument();
  });
});
