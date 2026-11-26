import { NavLink } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { REPORT_STATUS } from '../../services/reportService.js';
import { isInstitutionSuperAdmin, isBranchManager } from '../../services/authService.js';
import {
  LayoutDashboard,
  Inbox,
  Files,
  Building2,
  Users,
  Settings,
  CircleHelp,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
} from 'lucide-react';
import furkoLogo from '../../assets/furko-logo.png';

// ── Nav item ───────────────────────────────────
function NavItem({ to, icon, label, badge, end = false, collapsed = false }) {
  return (
    <NavLink
      to={to}
      end={end}
      title={collapsed ? label : undefined}
      className={({ isActive }) =>
        `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
          isActive
            ? 'bg-white/20 text-white font-semibold'
            : 'text-white/75 hover:bg-white/10 hover:text-white'
        } ${collapsed ? 'justify-center' : ''}`
      }
    >
      <span className="flex-shrink-0">{icon}</span>
      {!collapsed && <span className="flex-1 truncate">{label}</span>}
      {!collapsed && badge != null && badge > 0 && (
        <span className="bg-red-500 text-white text-[10px] font-bold rounded-full px-1.5 py-0.5 leading-none min-w-[18px] text-center">
          {badge}
        </span>
      )}
    </NavLink>
  );
}

// ── Section label ──────────────────────────────
function SectionLabel({ label, collapsed }) {
  if (collapsed) return <div className="my-3 border-t border-white/10" />;
  return (
    <p className="text-white/40 text-[10px] uppercase tracking-widest font-semibold px-3 mt-5 mb-1.5">
      {label}
    </p>
  );
}

export default function Sidebar({ collapsed, onToggle }) {
  const { reports, currentUser } = useApp();

  const isAdmin = isInstitutionSuperAdmin();
  const isManager = isBranchManager();
  const canManageDispatch = isAdmin || isManager;

  const inboxCount = reports.filter(
    (r) =>
      r.status === REPORT_STATUS.NEW ||
      r.status === REPORT_STATUS.ROUTED ||
      r.status === REPORT_STATUS.UNDER_REVIEW
  ).length;

  const myAssignedCount = reports.filter(
    (r) => r.assigned_staff_id === currentUser?.id && r.status !== REPORT_STATUS.RESOLVED
  ).length;

  return (
    <aside
      className={`flex flex-col bg-[#1a5c35] transition-all duration-300 ${
        collapsed ? 'w-16' : 'w-60'
      } min-h-screen flex-shrink-0`}
    >
      {/* Logo */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-white/10">
        {!collapsed && (
          <div className="flex items-center gap-3">
            <div className="bg-white rounded-lg p-1 shadow-sm flex items-center justify-center">
              <img
                src={furkoLogo}
                alt="FURKO"
                className="h-9 w-auto object-contain"
              />
            </div>
            <span className="font-bold text-white text-base tracking-wide">FURKO</span>
          </div>
        )}
        <button
          onClick={onToggle}
          className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors ml-auto"
          aria-label="Toggle sidebar"
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Navigation — organized by operational importance */}
      <nav className="flex-1 overflow-y-auto px-2 py-4 space-y-0.5">
        {/* 1. Primary Overview */}
        <NavItem
          to="/dashboard"
          end
          icon={<LayoutDashboard className="w-5 h-5" />}
          label="Dashboard"
          collapsed={collapsed}
        />

        {/* 2. Core Operations (Dispatch & Reports) */}
        {canManageDispatch ? (
          <>
            <SectionLabel label="Operations" collapsed={collapsed} />
            <NavItem
              to="/reports/inbox"
              icon={<Inbox className="w-5 h-5" />}
              label="Dispatch Inbox"
              badge={inboxCount}
              collapsed={collapsed}
            />
            <NavItem
              to="/reports"
              end
              icon={<Files className="w-5 h-5" />}
              label="All Reports"
              collapsed={collapsed}
            />
          </>
        ) : (
          <>
            <SectionLabel label="My Work" collapsed={collapsed} />
            <NavItem
              to="/reports?assigned_to_me=true"
              icon={<ClipboardList className="w-5 h-5" />}
              label="My Assigned Tasks"
              badge={myAssignedCount}
              collapsed={collapsed}
            />
            <NavItem
              to="/reports"
              end
              icon={<Files className="w-5 h-5" />}
              label="All My Reports"
              collapsed={collapsed}
            />
          </>
        )}

        {/* 3. Organization Management */}
        {canManageDispatch && (
          <>
            <SectionLabel label="Organization" collapsed={collapsed} />
            {isAdmin && (
              <NavItem
                to="/staff"
                icon={<Users className="w-5 h-5" />}
                label="Staff & Roles"
                collapsed={collapsed}
              />
            )}
            <NavItem
              to="/profile"
              icon={<Building2 className="w-5 h-5" />}
              label="Bureau Profile"
              collapsed={collapsed}
            />
          </>
        )}

        {/* 4. Account & Support */}
        <SectionLabel label="Account & Support" collapsed={collapsed} />
        <NavItem
          to="/settings"
          icon={<Settings className="w-5 h-5" />}
          label="Account & Preferences"
          collapsed={collapsed}
        />
        <NavItem
          to="/support"
          icon={<CircleHelp className="w-5 h-5" />}
          label="Help & Support"
          collapsed={collapsed}
        />
      </nav>

      {/* Current user footer */}
      {currentUser && (
        <div className="border-t border-white/10 px-3 py-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0 text-white font-bold text-sm">
              {(currentUser.full_name || currentUser.name || 'U').charAt(0).toUpperCase()}
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="text-white text-xs font-semibold truncate">
                  {currentUser.full_name || currentUser.name || 'Staff User'}
                </p>
                <p className="text-emerald-200 text-[10px] font-medium truncate">
                  {currentUser.role === 'institution_super_admin'
                    ? 'Super Administrator'
                    : currentUser.role === 'branch_manager'
                    ? 'Branch Manager'
                    : 'Field Operative'}
                </p>
                <p className="text-white/40 text-[10px] truncate">
                  {currentUser.branch_name
                    ? currentUser.branch_name
                    : currentUser.institution || currentUser.institution_name || 'Jimma Municipality'}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}
