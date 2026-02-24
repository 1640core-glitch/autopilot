import type { IssueStatus } from '../types/issue';

interface Props {
  value: IssueStatus;
  onChange: (status: IssueStatus) => void;
  disabled?: boolean;
}

const STATUS_OPTIONS: { value: IssueStatus; label: string; color: string }[] = [
  { value: 'pending', label: 'Pending', color: 'bg-gray-400' },
  { value: 'assigned', label: 'Assigned', color: 'bg-blue-500' },
  { value: 'suspended', label: 'Suspended', color: 'bg-amber-500' },
  { value: 'review', label: 'Review', color: 'bg-purple-500' },
  { value: 'backlog', label: 'Backlog', color: 'bg-slate-500' },
  { value: 'closed', label: 'Closed', color: 'bg-green-600' },
];

export function StatusDropdown({ value, onChange, disabled }: Props) {
  const current = STATUS_OPTIONS.find((opt) => opt.value === value);

  return (
    <div className="relative inline-block">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as IssueStatus)}
        disabled={disabled}
        className="appearance-none pl-7 pr-8 py-1.5 rounded-md border border-border bg-card text-sm font-medium cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-primary"
      >
        {STATUS_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <span
        className={`absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full ${current?.color || 'bg-gray-500'}`}
      />
      <svg
        className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none text-secondary"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
      </svg>
    </div>
  );
}
