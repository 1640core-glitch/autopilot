import { memo } from 'react';
import type { Issue, IssueStatus } from '../types/issue';
import { formatRelative } from '../utils/date';
import { STATUS_COLORS, STATUS_LABELS } from '../utils/status';

const ALL_STATUSES: IssueStatus[] = ['pending', 'assigned', 'suspended', 'review', 'backlog', 'closed'];

interface Props {
  issues: Issue[];
  onSelect: (id: string) => void;
  changedIds?: Set<string>;
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedStatus: IssueStatus | null;
  onStatusFilterChange: (status: IssueStatus | null) => void;
}

const PAGE_SIZE_OPTIONS = [10, 25, 50] as const;
const PAGE_SIZE_COOKIE_NAME = 'issueListPageSize';
const COOKIE_MAX_AGE_DAYS = 365;

function savePageSizeToCookie(size: number): void {
  const maxAge = COOKIE_MAX_AGE_DAYS * 24 * 60 * 60;
  document.cookie = `${PAGE_SIZE_COOKIE_NAME}=${size}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

function getVisiblePages(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const pages: (number | 'ellipsis')[] = [];
  pages.push(1);

  if (current > 3) {
    pages.push('ellipsis');
  }

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  if (current < total - 2) {
    pages.push('ellipsis');
  }

  pages.push(total);

  return pages;
}

export const IssueList = memo(function IssueList({ issues, onSelect, changedIds, total, page, pageSize, onPageChange, onPageSizeChange, searchQuery, onSearchChange, selectedStatus, onStatusFilterChange }: Props) {
  const totalPages = Math.ceil(total / pageSize);
  const startIndex = (page - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, total);

  const goToPage = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      onPageChange(newPage);
    }
  };

  const handlePageSizeChange = (newSize: number) => {
    savePageSizeToCookie(newSize);
    onPageSizeChange(newSize);
  };

  const handleStatusSelect = (status: IssueStatus | null) => {
    onStatusFilterChange(status);
  };

  const isFiltered = searchQuery || selectedStatus !== null;

  return (
    <div className="space-y-4">
      <div className="px-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => handleStatusSelect(null)}
            className={`px-2 py-1 text-xs rounded-lg transition-colors ${
              selectedStatus === null
                ? 'bg-primary text-white'
                : 'bg-muted hover:bg-border'
            }`}
          >
            All
          </button>
          {ALL_STATUSES.map((status) => (
            <button
              key={status}
              onClick={() => handleStatusSelect(status)}
              className={`flex items-center gap-1.5 px-2 py-1 text-xs rounded-lg transition-colors ${
                selectedStatus === status
                  ? 'bg-primary text-white'
                  : 'bg-muted hover:bg-border'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${STATUS_COLORS[status]}`} />
              {STATUS_LABELS[status]}
            </button>
          ))}
          <div className="flex-1 min-w-[200px]">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search issues..."
              className="w-full px-3 py-1 text-sm rounded-lg bg-muted border border-border focus:outline-none focus:ring-2 focus:ring-primary placeholder:text-secondary"
            />
          </div>
        </div>
      </div>

      {issues.length === 0 && total === 0 ? (
        <div className="text-center py-12 text-secondary">
          {isFiltered ? 'No issues match your filters' : 'No issues found'}
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-border bg-card">
            <table className="w-full table-fixed">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="w-12 sm:w-24 px-2 sm:px-4 py-3 text-left text-xs font-semibold text-secondary uppercase tracking-wider">
                    <span className="hidden sm:inline">Status</span>
                    <span className="sm:hidden sr-only">Status</span>
                  </th>
                  <th className="px-2 sm:px-4 py-3 text-left text-xs font-semibold text-secondary uppercase tracking-wider">
                    Issue
                  </th>
                  <th className="w-14 sm:w-20 px-2 sm:px-4 py-3 text-left text-xs font-semibold text-secondary uppercase tracking-wider">
                    <span className="hidden sm:inline">Created</span>
                    <span className="sm:hidden">New</span>
                  </th>
                  <th className="w-14 sm:w-20 px-2 sm:px-4 py-3 text-right text-xs font-semibold text-secondary uppercase tracking-wider">
                    <span className="hidden sm:inline">Updated</span>
                    <span className="sm:hidden">Upd</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {issues.map((issue) => (
                  <tr
                    key={issue.id}
                    onClick={() => onSelect(issue.id)}
                    className={`hover:bg-muted/30 cursor-pointer transition-colors ${changedIds?.has(issue.id) ? 'status-changed' : ''}`}
                  >
                    <td className="px-2 sm:px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-1 sm:gap-2">
                        <span
                          className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${STATUS_COLORS[issue.status]}`}
                          title={STATUS_LABELS[issue.status]}
                        />
                        <span className="hidden sm:inline text-sm font-medium">
                          {STATUS_LABELS[issue.status]}
                        </span>
                      </div>
                    </td>
                    <td className="px-2 sm:px-4 py-3 overflow-hidden">
                      <div className="flex items-center gap-1 sm:gap-2 min-w-0">
                        <span className="text-xs text-secondary flex-shrink-0">
                          #{issue.id}
                        </span>
                        <span className="font-medium truncate">{issue.title}</span>
                      </div>
                    </td>
                    <td className="px-2 sm:px-4 py-3 text-xs sm:text-sm text-secondary whitespace-nowrap">
                      {formatRelative(issue.createdAt)}
                    </td>
                    <td className="px-2 sm:px-4 py-3 text-xs sm:text-sm text-secondary text-right whitespace-nowrap">
                      {formatRelative(issue.updatedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-4">
              <div className="text-sm text-secondary">
                Showing {startIndex + 1}-{endIndex} of {total}
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="page-size" className="text-sm text-secondary">
                  Per page:
                </label>
                <select
                  id="page-size"
                  value={pageSize}
                  onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                  className="px-2 py-1 text-sm rounded-lg bg-muted border border-border focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {PAGE_SIZE_OPTIONS.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {totalPages > 1 && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => goToPage(page - 1)}
                  disabled={page === 1}
                  className="px-4 py-2 text-sm rounded-lg bg-muted hover:bg-border disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Prev
                </button>
                <span className="text-sm text-secondary sm:hidden">
                  {page} / {totalPages}
                </span>
                <div className="hidden sm:flex items-center gap-1">
                  {getVisiblePages(page, totalPages).map((item, idx) =>
                    item === 'ellipsis' ? (
                      <span key={`ellipsis-${idx}`} className="w-8 h-8 flex items-center justify-center text-sm text-secondary">
                        ...
                      </span>
                    ) : (
                      <button
                        key={item}
                        onClick={() => goToPage(item)}
                        className={`w-8 h-8 text-sm rounded-lg transition-colors ${
                          item === page
                            ? 'bg-primary text-white'
                            : 'bg-muted hover:bg-border'
                        }`}
                      >
                        {item}
                      </button>
                    )
                  )}
                </div>
                <button
                  onClick={() => goToPage(page + 1)}
                  disabled={page === totalPages}
                  className="px-4 py-2 text-sm rounded-lg bg-muted hover:bg-border disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
});
