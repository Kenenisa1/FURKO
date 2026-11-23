import { useMemo } from 'react';
import { REPORT_STATUS } from '../../services/reportService.js';
import { useApp } from '../../context/AppContext.jsx';
import { Search, X } from 'lucide-react';

const priorities = [
  { value: 'low', label: 'Low Priority' },
  { value: 'medium', label: 'Medium Priority' },
  { value: 'high', label: 'High Priority' },
  { value: 'critical', label: 'Critical' },
];

const STATUS_LABELS = {
  [REPORT_STATUS.NEW]: 'New (Submitted)',
  [REPORT_STATUS.ROUTED]: 'Routed',
  [REPORT_STATUS.UNDER_REVIEW]: 'Under Review',
  [REPORT_STATUS.ACCEPTED]: 'Accepted',
  [REPORT_STATUS.ASSIGNED]: 'Assigned to Staff',
  [REPORT_STATUS.IN_PROGRESS]: 'In Progress',
  [REPORT_STATUS.SUBMITTED_FOR_REVIEW]: 'Awaiting Review (Completed)',
  [REPORT_STATUS.RESOLVED]: 'Resolved',
  [REPORT_STATUS.REDIRECTED]: 'Redirected',
  [REPORT_STATUS.REJECTED]: 'Rejected',
  [REPORT_STATUS.REOPENED]: 'Reopened',
};

export default function FilterBar({ filters, onChange, onClear, categories: initialCategories }) {
  const { reports } = useApp();

  // Scope categories strictly to this institution's assigned reports
  // This prevents staff from seeing or querying other institutions' categories
  const availableCategories = useMemo(() => {
    if (initialCategories && initialCategories.length > 0) return initialCategories;
    const unique = [...new Set(reports.map((r) => r.category).filter(Boolean))];
    return unique.map((name) => ({ id: name, name }));
  }, [initialCategories, reports]);

  const statuses = Object.values(REPORT_STATUS);

  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* Search */}
      <div className="relative flex-1 min-w-[220px]">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder="Search by ID, title, kebele, or citizen..."
          value={filters.search || ''}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
          className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1a6b3c]/20 focus:border-[#1a6b3c] transition-colors"
        />
      </div>

      {/* Status */}
      <div className="min-w-[160px]">
        <select
          value={filters.status || ''}
          onChange={(e) => onChange({ ...filters, status: e.target.value })}
          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#1a6b3c]/20 focus:border-[#1a6b3c] bg-white transition-colors"
        >
          <option value="">All Statuses</option>
          {statuses.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s] || s}
            </option>
          ))}
        </select>
      </div>

      {/* Priority */}
      <div className="min-w-[140px]">
        <select
          value={filters.priority || ''}
          onChange={(e) => onChange({ ...filters, priority: e.target.value })}
          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#1a6b3c]/20 focus:border-[#1a6b3c] bg-white transition-colors"
        >
          <option value="">All Priorities</option>
          {priorities.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </div>

      {/* Category Filter — Only shown if this institution handles more than one category */}
      {availableCategories.length > 1 && (
        <div className="min-w-[170px]">
          <select
            value={filters.category || ''}
            onChange={(e) => onChange({ ...filters, category: e.target.value })}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#1a6b3c]/20 focus:border-[#1a6b3c] bg-white transition-colors"
          >
            <option value="">All Department Categories</option>
            {availableCategories.map((c) => {
              const catName = typeof c === 'string' ? c : c.name;
              return (
                <option key={c.id || catName} value={catName}>
                  {catName}
                </option>
              );
            })}
          </select>
        </div>
      )}

      {/* Clear Filters Button */}
      {(filters.search || filters.status || filters.priority || filters.category) && (
        <button
          type="button"
          onClick={onClear}
          className="px-3 py-2 text-sm text-gray-500 hover:text-red-600 border border-gray-200 rounded-lg hover:border-red-200 hover:bg-red-50/50 transition-colors flex items-center gap-1.5 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      )}
    </div>
  );
}
