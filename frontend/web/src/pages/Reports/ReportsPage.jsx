import { useSearchParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { REPORT_STATUS } from '../../services/reportService.js';
import ReportTable from '../../components/reports/ReportTable.jsx';
import FilterBar from '../../components/reports/FilterBar.jsx';
import LoadingSpinner from '../../components/ui/LoadingSpinner.jsx';
import Breadcrumb from '../../components/ui/Breadcrumb.jsx';
import { useState, useMemo, useEffect } from 'react';
import { RefreshCw, FileText } from 'lucide-react';

const STATUS_FROM_PARAM = {
  'new':          REPORT_STATUS.NEW,
  'under-review': REPORT_STATUS.UNDER_REVIEW,
  'in-progress':  REPORT_STATUS.IN_PROGRESS,
  'resolved':     REPORT_STATUS.RESOLVED,
  'accepted':     REPORT_STATUS.ACCEPTED,
  'rejected':     REPORT_STATUS.REJECTED,
  'redirected':   REPORT_STATUS.REDIRECTED,
};

export default function ReportsPage() {
  const { reports, reportsLoading, refreshReports, currentUser } = useApp();
  const [searchParams] = useSearchParams();
  const statusParam = searchParams.get('status');
  const assignedToMe = searchParams.get('assigned_to_me') === 'true';

  const [filters, setFilters] = useState({
    search: '',
    status: STATUS_FROM_PARAM[statusParam] || '',
    priority: '',
    category: '',
  });

  // Update filter when URL status param changes
  useEffect(() => {
    setFilters((f) => ({ ...f, status: STATUS_FROM_PARAM[statusParam] || '' }));
  }, [statusParam]);

  const filtered = useMemo(() => {
    let list = [...reports];
    if (assignedToMe && currentUser?.id) {
      list = list.filter((r) => r.assigned_staff_id === currentUser.id);
    }
    if (filters.search) {
      const q = filters.search.toLowerCase().trim();
      list = list.filter((r) =>
        r.id?.toLowerCase().includes(q) ||
        r.title?.toLowerCase().includes(q) ||
        r.category?.toLowerCase().includes(q) ||
        r.description?.toLowerCase().includes(q) ||
        r.location?.kebele?.toLowerCase().includes(q) ||
        r.location?.city?.toLowerCase().includes(q) ||
        r.assignedTo?.toLowerCase().includes(q) ||
        r.assigned_staff_name?.toLowerCase().includes(q)
      );
    }
    if (filters.status)   list = list.filter((r) => r.status === filters.status);
    if (filters.priority) list = list.filter((r) => r.priority === filters.priority);
    if (filters.category) list = list.filter((r) => r.category === filters.category);
    return list;
  }, [reports, filters, assignedToMe, currentUser?.id]);

  const pageTitle = assignedToMe
    ? 'My Assigned Tasks'
    : statusParam
    ? `${(STATUS_FROM_PARAM[statusParam] || statusParam).replace('_', ' ')} Reports`
    : 'All Institution Reports';

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: pageTitle }]} />
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 capitalize">{pageTitle}</h1>
          <p className="text-sm text-gray-500 mt-1">
            {filtered.length} report{filtered.length !== 1 ? 's' : ''} matching criteria
          </p>
        </div>
        <button
          onClick={() => refreshReports()}
          disabled={reportsLoading}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors shadow-sm cursor-pointer disabled:opacity-50 self-start sm:self-auto"
        >
          <RefreshCw className={`w-4 h-4 text-gray-500 ${reportsLoading ? 'animate-spin text-[#1a6b3c]' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50">
          <FilterBar
            filters={filters}
            onChange={setFilters}
            onClear={() => setFilters({ search: '', status: STATUS_FROM_PARAM[statusParam] || '', priority: '', category: '' })}
          />
        </div>
        {reportsLoading ? (
          <div className="py-16">
            <LoadingSpinner message="Loading reports..." />
          </div>
        ) : (
          <ReportTable reports={filtered} />
        )}
      </div>
    </div>
  );
}
