import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { IssueList } from './IssueList';
import type { Issue, IssueStatus } from '../types/issue';

vi.mock('../utils/date', () => ({
  formatRelative: vi.fn((date: string) => date),
}));

vi.mock('../utils/status', () => ({
  STATUS_COLORS: {
    pending: 'bg-gray-400',
    assigned: 'bg-blue-500',
    suspended: 'bg-amber-500',
    review: 'bg-purple-500',
    backlog: 'bg-slate-500',
    closed: 'bg-green-600',
  },
  STATUS_LABELS: {
    pending: 'Pending',
    assigned: 'Assigned',
    suspended: 'Suspended',
    review: 'Review',
    backlog: 'Backlog',
    closed: 'Closed',
  },
}));

const mockIssues: Issue[] = [
  {
    id: '1',
    title: 'Test Issue 1',
    body: 'Test body 1',
    status: 'pending',
    workingDir: 'D:/git/project',
    createdAt: '2024-01-01',
    updatedAt: '2024-01-02',
  },
  {
    id: '2',
    title: 'Test Issue 2',
    body: 'Test body 2',
    status: 'assigned',
    workingDir: 'D:/git/project',
    createdAt: '2024-01-03',
    updatedAt: '2024-01-04',
  },
];

describe('IssueList', () => {
  const defaultProps = {
    issues: mockIssues,
    onSelect: vi.fn(),
    total: 2,
    page: 1,
    pageSize: 10,
    onPageChange: vi.fn(),
    onPageSizeChange: vi.fn(),
    searchQuery: '',
    onSearchChange: vi.fn(),
    selectedStatus: null as IssueStatus | null,
    onStatusFilterChange: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders issue list with issues', () => {
    render(<IssueList {...defaultProps} />);

    expect(screen.getByText('Test Issue 1')).toBeInTheDocument();
    expect(screen.getByText('Test Issue 2')).toBeInTheDocument();
  });

  it('renders issue IDs', () => {
    render(<IssueList {...defaultProps} />);

    expect(screen.getByText('#1')).toBeInTheDocument();
    expect(screen.getByText('#2')).toBeInTheDocument();
  });

  it('shows empty state when no issues', () => {
    render(<IssueList {...defaultProps} issues={[]} total={0} />);

    expect(screen.getByText('No issues found')).toBeInTheDocument();
  });

  it('shows filtered empty state when filters applied', () => {
    render(
      <IssueList {...defaultProps} issues={[]} total={0} searchQuery="test" />
    );

    expect(screen.getByText('No issues match your filters')).toBeInTheDocument();
  });

  it('calls onSelect when issue row is clicked', () => {
    const onSelect = vi.fn();
    render(<IssueList {...defaultProps} onSelect={onSelect} />);

    fireEvent.click(screen.getByText('Test Issue 1'));
    expect(onSelect).toHaveBeenCalledWith('1');
  });

  it('renders status filter buttons', () => {
    render(<IssueList {...defaultProps} />);

    expect(screen.getByText('All')).toBeInTheDocument();
    // Use getAllByText since status labels appear in both filter and table
    expect(screen.getAllByText('Pending').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Assigned').length).toBeGreaterThan(0);
    expect(screen.getByText('Review')).toBeInTheDocument();
    expect(screen.getByText('Closed')).toBeInTheDocument();
  });

  it('calls onStatusFilterChange when status filter is clicked', () => {
    const onStatusFilterChange = vi.fn();
    render(
      <IssueList {...defaultProps} onStatusFilterChange={onStatusFilterChange} />
    );

    // Get the filter button specifically (first occurrence in the filter bar)
    const pendingButtons = screen.getAllByText('Pending');
    fireEvent.click(pendingButtons[0]);
    expect(onStatusFilterChange).toHaveBeenCalledWith('pending');
  });

  it('calls onStatusFilterChange with null when All is clicked', () => {
    const onStatusFilterChange = vi.fn();
    render(
      <IssueList
        {...defaultProps}
        onStatusFilterChange={onStatusFilterChange}
        selectedStatus="pending"
      />
    );

    fireEvent.click(screen.getByText('All'));
    expect(onStatusFilterChange).toHaveBeenCalledWith(null);
  });

  it('renders search input', () => {
    render(<IssueList {...defaultProps} />);

    expect(screen.getByPlaceholderText('Search issues...')).toBeInTheDocument();
  });

  it('calls onSearchChange when search input changes', () => {
    const onSearchChange = vi.fn();
    render(<IssueList {...defaultProps} onSearchChange={onSearchChange} />);

    const input = screen.getByPlaceholderText('Search issues...');
    fireEvent.change(input, { target: { value: 'test query' } });

    expect(onSearchChange).toHaveBeenCalledWith('test query');
  });

  it('shows pagination info', () => {
    render(<IssueList {...defaultProps} />);

    expect(screen.getByText('Showing 1-2 of 2')).toBeInTheDocument();
  });

  it('shows page size selector', () => {
    render(<IssueList {...defaultProps} />);

    expect(screen.getByLabelText('Per page:')).toBeInTheDocument();
  });

  it('calls onPageSizeChange when page size is changed', () => {
    const onPageSizeChange = vi.fn();
    render(<IssueList {...defaultProps} onPageSizeChange={onPageSizeChange} />);

    const select = screen.getByLabelText('Per page:');
    fireEvent.change(select, { target: { value: '25' } });

    expect(onPageSizeChange).toHaveBeenCalledWith(25);
  });

  it('shows pagination buttons when multiple pages', () => {
    render(<IssueList {...defaultProps} total={30} pageSize={10} />);

    expect(screen.getByText('Prev')).toBeInTheDocument();
    expect(screen.getByText('Next')).toBeInTheDocument();
  });

  it('disables Prev button on first page', () => {
    render(<IssueList {...defaultProps} total={30} pageSize={10} page={1} />);

    expect(screen.getByText('Prev')).toBeDisabled();
  });

  it('disables Next button on last page', () => {
    render(<IssueList {...defaultProps} total={30} pageSize={10} page={3} />);

    expect(screen.getByText('Next')).toBeDisabled();
  });

  it('calls onPageChange when Next is clicked', () => {
    const onPageChange = vi.fn();
    render(
      <IssueList
        {...defaultProps}
        total={30}
        pageSize={10}
        page={1}
        onPageChange={onPageChange}
      />
    );

    fireEvent.click(screen.getByText('Next'));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('calls onPageChange when Prev is clicked', () => {
    const onPageChange = vi.fn();
    render(
      <IssueList
        {...defaultProps}
        total={30}
        pageSize={10}
        page={2}
        onPageChange={onPageChange}
      />
    );

    fireEvent.click(screen.getByText('Prev'));
    expect(onPageChange).toHaveBeenCalledWith(1);
  });

  it('highlights changed issues', () => {
    const changedIds = new Set(['1']);
    const { container } = render(
      <IssueList {...defaultProps} changedIds={changedIds} />
    );

    const row = container.querySelector('.status-changed');
    expect(row).toBeInTheDocument();
  });

  it('does not show pagination when only one page', () => {
    render(<IssueList {...defaultProps} total={5} pageSize={10} />);

    expect(screen.queryByText('Prev')).not.toBeInTheDocument();
    expect(screen.queryByText('Next')).not.toBeInTheDocument();
  });
});
