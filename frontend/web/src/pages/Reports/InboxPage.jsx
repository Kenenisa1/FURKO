import { useState, useMemo } from 'react';
import { 
  Search, 
  Filter, 
  Inbox, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw, 
  ShieldCheck, 
  ClipboardCheck,
  ChevronRight
} from 'lucide-react';
import ReportTable from '../../components/reports/ReportTable.jsx';
import FilterBar from '../../components/reports/FilterBar.jsx';
import LoadingSpinner from '../../components/ui/LoadingSpinner.jsx';
import Breadcrumb from '../../components/ui/Breadcrumb.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { REPORT_STATUS } from '../../services/reportService.js';

export default function InboxPage() {
  const { reports, reportsLoading, refreshReports } = useApp();

  const [activeTab, setActiveTab] = useState('new');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    priority: '',
    category: '',
  });

  // Categorize reports by workflow stage
  const categorized = useMemo(() => {
    return {
      new: reports.filter((r) => 
        r.status === REPORT_STATUS.NEW || 
        r.status === REPORT_STATUS.ROUTED
      ),
      active: reports.filter((r) => 
        r.status === REPORT_STATUS.UNDER_REVIEW ||
        r.status === REPORT_STATUS.ACCEPTED ||
        r.status === REPORT_STATUS.ASSIGNED ||
        r.status === REPORT_STATUS.IN_PROGRESS
      ),
      awaitingReview: reports.filter((r) => 
        r.status === REPORT_STATUS.SUBMITTED_FOR_REVIEW ||
        r.status === 'submitted_for_review'
      ),
      resolved: reports.filter((r) => 
        r.status === REPORT_STATUS.RESOLVED || 
        r.status === REPORT_STATUS.REJECTED
      ),
    };
  }, [reports]);

  const tabs = [
    { 
      id: 'new', 
      label: 'New Incidents', 
      icon: Inbox, 
      count: categorized.new.length,
      badgeColor: 'bg-emerald-600 text-white'
    },
    { 
      id: 'active', 
      label: 'Active & In Progress', 
      icon: Clock, 
      count: categorized.active.length,
      badgeColor: 'bg-blue-600 text-white'
    },
    { 
      id: 'awaitingReview', 
      label: 'Awaiting Review', 
      icon: ClipboardCheck, 
      count: categorized.awaitingReview.length,
      badgeColor: 'bg-amber-500 text-white',
      highlight: categorized.awaitingReview.length > 0
    },
    { 
      id: 'resolved', 
      label: 'Resolved & Closed', 
      icon: CheckCircle2, 
      count: categorized.resolved.length,
      badgeColor: 'bg-gray-600 text-white'
    },
  ];

  // Apply search & extra filters to the active tab's list
  const filteredReports = useMemo(() => {
    let list = categorized[activeTab] || [];

    if (filters.search) {
      const q = filters.search.toLowerCase().trim();
      list = list.filter((r) => 
        r.id?.toLowerCase().includes(q) ||
        r.title?.toLowerCase().includes(q) ||
        r.description?.toLowerCase().includes(q) ||
        r.category?.toLowerCase().includes(q) ||
        r.location?.kebele?.toLowerCase().includes(q) ||
        r.location?.address?.toLowerCase().includes(q) ||
        r.location?.city?.toLowerCase().includes(q) ||
        r.assigned_staff_name?.toLowerCase().includes(q)
      );
    }

    if (filters.status) {
      list = list.filter((r) => r.status === filters.status);
    }

    if (filters.priority) {
      list = list.filter((r) => r.priority === filters.priority);
    }

    if (filters.category) {
      list = list.filter((r) => r.category === filters.category);
    }

    return list;
  }, [categorized, activeTab, filters]);

  function handleClearFilters() {
    setFilters({
      search: '',
      status: '',
      priority: '',
      category: '',
    });
  }

  const activeFiltersCount = [filters.status, filters.priority, filters.category].filter(Boolean).length;

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Dispatch Inbox' }]} />
      {/* Page Header */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-gray-900">Department Dispatch Inbox</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#1a6b3c]/10 text-[#1a6b3c] border border-[#1a6b3c]/20">
                Live Stream
              </span>
            </div>
            <p className="text-sm text-gray-500 mt-1">
              Process, assign, and review civic grievance reports dispatched to your institution
            </p>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => refreshReports()}
              disabled={reportsLoading}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 hover:border-gray-300 transition-colors disabled:opacity-50 cursor-pointer shadow-sm"
              title="Refresh reports list"
            >
              <RefreshCw className={`w-4 h-4 text-gray-500 ${reportsLoading ? 'animate-spin text-[#1a6b3c]' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              onClick={() => setShowFilters((prev) => !prev)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium border rounded-lg transition-colors cursor-pointer shadow-sm ${
                showFilters || activeFiltersCount > 0
                  ? 'bg-[#1a6b3c] text-white border-[#1a6b3c]'
                  : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
              }`}
            >
              <Filter className="w-4 h-4" />
              <span>Filters</span>
              {activeFiltersCount > 0 && (
                <span className="w-5 h-5 rounded-full bg-white text-[#1a6b3c] text-xs font-bold flex items-center justify-center">
                  {activeFiltersCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Filter bar collapsible drawer */}
        {showFilters && (
          <div className="mt-5 pt-4 border-t border-gray-100">
            <FilterBar
              filters={filters}
              onChange={setFilters}
              onClear={handleClearFilters}
            />
          </div>
        )}

        {/* Workflow Navigation Tabs */}
        <div className="flex flex-wrap gap-2 mt-6 pt-4 border-t border-gray-100">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#1a5c35] text-white shadow-sm'
                    : 'bg-gray-50 text-gray-600 hover:bg-gray-100 border border-gray-200/80'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-gray-500'}`} />
                <span>{tab.label}</span>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-bold leading-tight ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : tab.highlight
                      ? 'bg-amber-100 text-amber-800 border border-amber-300'
                      : 'bg-gray-200 text-gray-700'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {reportsLoading ? (
          <div className="py-16">
            <LoadingSpinner message="Synchronizing reports with municipal registry..." />
          </div>
        ) : filteredReports.length > 0 ? (
          <div>
            <div className="px-6 py-3 bg-gray-50/70 border-b border-gray-100 flex items-center justify-between text-xs text-gray-500 font-medium">
              <span>Showing {filteredReports.length} report{filteredReports.length !== 1 ? 's' : ''} in this stage</span>
              {activeTab === 'awaitingReview' && (
                <span className="text-amber-700 font-semibold flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Supervisor validation required for marked completions
                </span>
              )}
            </div>
            <ReportTable reports={filteredReports} />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
            <div className="w-16 h-16 rounded-2xl bg-[#1a6b3c]/10 text-[#1a6b3c] flex items-center justify-center mb-4">
              <Inbox className="w-8 h-8" />
            </div>
            <h3 className="text-base font-semibold text-gray-900">
              {filters.search || activeFiltersCount > 0
                ? 'No matching reports found'
                : 'No reports currently in this stage'}
            </h3>
            <p className="text-sm text-gray-500 max-w-md mt-1 mb-5">
              {filters.search || activeFiltersCount > 0
                ? 'Try broadening your search term or clearing the active filters.'
                : activeTab === 'new'
                ? 'All new citizen grievances have been reviewed or assigned.'
                : activeTab === 'awaitingReview'
                ? 'No staff operatives have submitted completion proof pending your review.'
                : 'Any citizen reports routed to this department will appear here automatically.'}
            </p>
            {(filters.search || activeFiltersCount > 0) && (
              <button
                onClick={handleClearFilters}
                className="px-4 py-2 text-xs font-semibold text-[#1a6b3c] bg-[#1a6b3c]/10 hover:bg-[#1a6b3c]/20 rounded-lg transition-colors cursor-pointer"
              >
                Clear all active filters
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
