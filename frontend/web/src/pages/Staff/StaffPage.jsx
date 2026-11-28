import { useState, useEffect, useMemo } from 'react';
import Breadcrumb from '../../components/ui/Breadcrumb.jsx';
import Modal from '../../components/ui/Modal.jsx';
import LoadingSpinner from '../../components/ui/LoadingSpinner.jsx';
import { getStaff, addStaff, updateStaff, deleteStaff, INSTITUTION_ROLES } from '../../services/staffService.js';
import { getBranches } from '../../services/reportService.js';
import { useApp } from '../../context/AppContext.jsx';
import {
  Plus, Search, User, Loader2, Shield, MapPin, Briefcase,
  RefreshCw, AlertCircle, Users, CheckCircle2, XCircle,
  Edit3, UserX, UserCheck, ChevronDown, ClipboardList,
  Eye, EyeOff, Copy, KeyRound,
} from 'lucide-react';

// ── Role badge ────────────────────────────────────────────────────────────────
function RoleBadge({ role }) {
  if (role === 'institution_super_admin')
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
        <Shield className="w-3 h-3 text-amber-600" /> Super Admin
      </span>
    );
  if (role === 'branch_manager')
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
        <Briefcase className="w-3 h-3 text-blue-500" /> Branch Manager
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
      Field Operative
    </span>
  );
}

// ── Status badge ──────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const isActive = status === 'Active' || status === true;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${
      isActive
        ? 'bg-green-50 text-green-700 border border-green-200'
        : 'bg-gray-100 text-gray-500 border border-gray-200'
    }`}>
      <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-green-500' : 'bg-gray-400'}`} />
      {isActive ? 'Active' : 'Inactive'}
    </span>
  );
}

// ── Summary stat card ─────────────────────────────────────────────────────────
function StatCard({ icon, label, value, color }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm px-5 py-4 flex items-center gap-4">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}>
        {icon}
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900 leading-none">{value}</p>
        <p className="text-xs text-gray-500 mt-0.5">{label}</p>
      </div>
    </div>
  );
}

const BLANK_FORM = {
  name: '', role: 'institution_staff', branch_id: '',
  email: '', phone: '', status: 'Active', password: '',
};

export default function StaffPage() {
  const { showToast } = useApp();
  const [staff, setStaff]       = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);
  const [search, setSearch]     = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [showModal, setShowModal]   = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [form, setForm]             = useState(BLANK_FORM);
  const [saving, setSaving]         = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState(null);

  async function loadData() {
    setLoading(true);
    setError(null);
    try {
      const [staffData, branchData] = await Promise.all([
        getStaff(),
        getBranches().catch(() => []),
      ]);
      setStaff(Array.isArray(staffData) ? staffData : []);
      setBranches(Array.isArray(branchData) ? branchData : []);
    } catch (err) {
      setError(err.message || 'Failed to load staff data.');
      showToast(err.message || 'Failed to load staff data.', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadData(); }, []);

  function openAdd() {
    setEditTarget(null);
    setShowPassword(false);
    setForm({ ...BLANK_FORM, branch_id: branches[0]?.id || '' });
    setShowModal(true);
  }

  function openEdit(member) {
    setEditTarget(member);
    setShowPassword(false);
    setForm({
      name: member.name || '',
      role: member.role || 'institution_staff',
      branch_id: member.branch_id || '',
      email: member.email || '',
      phone: member.phone || '',
      status: member.status || 'Active',
      password: '',
    });
    setShowModal(true);
  }

  async function handleSave() {
    if (!form.name.trim() || !form.email.trim()) {
      showToast('Full name and email are required.', 'error');
      return;
    }
    const trimmedPassword = form.password.trim();
    if (trimmedPassword && trimmedPassword.length < 6) {
      showToast('Password must be at least 6 characters.', 'error');
      return;
    }
    setSaving(true);
    try {
      if (editTarget) {
        const updated = await updateStaff(editTarget.id, {
          name: form.name.trim(), email: form.email.trim(),
          phone: form.phone.trim(), role: form.role,
          branch_id: form.branch_id || null, status: form.status,
          ...(trimmedPassword ? { password: trimmedPassword } : {}),
        });
        setStaff((s) => s.map((m) => (m.id === updated.id ? { ...m, ...updated } : m)));
        showToast(trimmedPassword ? 'Staff member and password updated.' : 'Staff member updated successfully.', 'success');
      } else {
        const usedPassword = trimmedPassword || 'FurkoStaffJimma2026!';
        const created = await addStaff({
          name: form.name.trim(), email: form.email.trim(),
          phone: form.phone.trim(), role: form.role,
          branch_id: form.branch_id || null,
          password: usedPassword,
        });
        setStaff((s) => [created, ...s]);
        setCreatedCredentials({
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          password: usedPassword,
          role: form.role,
        });
        showToast('Staff account created successfully.', 'success');
      }
      setShowModal(false);
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus(member) {
    const isActive = member.status === 'Active';
    if (!confirm(`${isActive ? 'Deactivate' : 'Reactivate'} ${member.name}?`)) return;
    try {
      if (isActive) {
        await deleteStaff(member.id);
        showToast(`${member.name} deactivated.`, 'success');
      } else {
        await updateStaff(member.id, { status: 'Active' });
        showToast(`${member.name} reactivated.`, 'success');
      }
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // ── Stats ──────────────────────────────────────────────────────────────────
  const stats = useMemo(() => ({
    total:    staff.length,
    active:   staff.filter((s) => s.status === 'Active').length,
    inactive: staff.filter((s) => s.status !== 'Active').length,
    admins:   staff.filter((s) => s.role === 'institution_super_admin').length,
  }), [staff]);

  // ── Filter ─────────────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    let list = [...staff];
    if (roleFilter) list = list.filter((s) => s.role === roleFilter);
    if (search) {
      const q = search.toLowerCase();
      list = list.filter((s) =>
        s.name?.toLowerCase().includes(q) ||
        s.email?.toLowerCase().includes(q) ||
        s.branch_name?.toLowerCase().includes(q) ||
        s.role?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [staff, search, roleFilter]);

  // ── Error State ────────────────────────────────────────────────────────────
  if (!loading && error) {
    return (
      <div className="max-w-6xl mx-auto pb-12">
        <Breadcrumb items={[{ label: 'Staff & Roles' }]} />
        <div className="bg-white rounded-2xl border border-red-100 shadow-sm p-12 text-center">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-gray-800">Unable to Load Staff</h2>
          <p className="text-sm text-gray-500 mt-1 mb-6">{error}</p>
          <button
            onClick={loadData}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#1a6b3c] text-white text-sm font-semibold rounded-lg hover:bg-[#145230] transition-colors"
          >
            <RefreshCw className="w-4 h-4" /> Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto pb-12">
      <Breadcrumb items={[{ label: 'Staff & Roles' }]} />

      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Staff & Roles</h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage institutional personnel, branch assignments, and access roles.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={loadData}
            disabled={loading}
            className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 hover:text-gray-700 transition-colors disabled:opacity-50"
            title="Refresh staff list"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#1a6b3c]' : ''}`} />
          </button>
          <button
            onClick={openAdd}
            className="flex items-center gap-2 px-4 py-2 bg-[#1a6b3c] hover:bg-[#145230] text-white text-sm font-semibold rounded-lg shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" /> Add Staff Member
          </button>
        </div>
      </div>

      {/* ── Stats Row ── */}
      {!loading && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <StatCard icon={<Users className="w-5 h-5 text-[#1a6b3c]" />}         label="Total Staff"    value={stats.total}    color="bg-[#EBF5EE]" />
          <StatCard icon={<CheckCircle2 className="w-5 h-5 text-green-600" />}   label="Active"         value={stats.active}   color="bg-green-50" />
          <StatCard icon={<XCircle className="w-5 h-5 text-gray-400" />}         label="Inactive"       value={stats.inactive} color="bg-gray-100" />
          <StatCard icon={<Shield className="w-5 h-5 text-amber-600" />}         label="Super Admins"   value={stats.admins}   color="bg-amber-50" />
        </div>
      )}

      {/* ── Main Table Card ── */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">

        {/* Search & Filter Bar */}
        <div className="px-6 py-4 border-b border-gray-100 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name, email, or branch..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1a6b3c]/30 focus:border-[#1a6b3c]"
            />
          </div>

          <div className="relative">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="appearance-none pl-3 pr-8 py-2 border border-gray-200 rounded-lg text-sm bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#1a6b3c]/30 focus:border-[#1a6b3c] cursor-pointer"
            >
              <option value="">All Roles</option>
              {INSTITUTION_ROLES.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
          </div>

          <p className="text-xs text-gray-400 ml-auto whitespace-nowrap">
            Showing <span className="font-semibold text-gray-700">{filtered.length}</span> of {staff.length}
          </p>
        </div>

        {/* Table Body */}
        {loading ? (
          <div className="py-20">
            <LoadingSpinner message="Loading staff roster..." />
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-20 text-center">
            <User className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            {staff.length === 0 ? (
              <>
                <h3 className="text-base font-semibold text-gray-700">No staff members yet</h3>
                <p className="text-sm text-gray-400 mt-1 mb-5">Add the first staff member to get started.</p>
                <button
                  onClick={openAdd}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#1a6b3c] text-white text-sm font-semibold rounded-lg hover:bg-[#145230] transition-colors"
                >
                  <Plus className="w-4 h-4" /> Add Staff Member
                </button>
              </>
            ) : (
              <>
                <h3 className="text-base font-semibold text-gray-700">No results found</h3>
                <p className="text-sm text-gray-400 mt-1">Try adjusting your search or role filter.</p>
              </>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50/60">
                  {['Staff Member', 'Role & Permissions', 'Branch', 'Workload', 'Status', ''].map((h, i) => (
                    <th
                      key={i}
                      className={`text-xs font-semibold text-gray-500 uppercase tracking-wide py-3 ${i === 5 ? 'pr-6 text-right' : 'px-4 md:px-6 text-left'} ${i === 0 ? 'pl-6' : ''}`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((member) => (
                  <tr key={member.id} className="hover:bg-gray-50/70 transition-colors group">
                    {/* Staff Member */}
                    <td className="py-4 pl-6 pr-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-[#1a6b3c] text-white font-bold text-sm flex items-center justify-center flex-shrink-0 shadow-sm">
                          {(member.name || 'U').charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900">{member.name}</p>
                          <p className="text-xs text-gray-500">{member.email}</p>
                          {member.phone && <p className="text-[11px] text-gray-400">{member.phone}</p>}
                        </div>
                      </div>
                    </td>

                    {/* Role */}
                    <td className="py-4 px-4">
                      <RoleBadge role={member.role} />
                    </td>

                    {/* Branch */}
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-1.5 text-xs text-gray-700">
                        <MapPin className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                        <span className="font-medium">{member.branch_name || 'Central HQ'}</span>
                      </div>
                    </td>

                    {/* Workload */}
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        <ClipboardList className="w-3.5 h-3.5 text-gray-400" />
                        <span className="text-xs font-semibold text-gray-800">{member.activeReportsCount || 0}</span>
                        <span className="text-[11px] text-gray-400">active</span>
                        <span className="text-[11px] text-gray-300">·</span>
                        <span className="text-[11px] text-gray-400">{member.reportsHandled || 0} total</span>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="py-4 px-4">
                      <StatusBadge status={member.status} />
                    </td>

                    {/* Actions */}
                    <td className="py-4 pr-6 pl-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openEdit(member)}
                          className="p-1.5 rounded-lg text-gray-500 hover:text-gray-800 hover:bg-gray-100 transition-colors"
                          title="Edit staff member"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleToggleStatus(member)}
                          title={member.status === 'Active' ? 'Deactivate' : 'Reactivate'}
                          className={`p-1.5 rounded-lg transition-colors ${
                            member.status === 'Active'
                              ? 'text-red-500 hover:text-red-700 hover:bg-red-50'
                              : 'text-green-600 hover:text-green-700 hover:bg-green-50'
                          }`}
                        >
                          {member.status === 'Active'
                            ? <UserX className="w-4 h-4" />
                            : <UserCheck className="w-4 h-4" />
                          }
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Add / Edit Modal ── */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editTarget ? 'Edit Staff Member' : 'Add Staff Member'}
        maxWidth="max-w-lg"
      >
        <div className="space-y-4">
          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Full Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Abebe Bikila"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1a6b3c]/30 focus:border-[#1a6b3c]"
            />
          </div>

          {/* Role + Branch */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Institutional Role <span className="text-red-500">*</span>
              </label>
              <select
                value={form.role}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1a6b3c]/30 bg-white"
              >
                {INSTITUTION_ROLES.map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Assigned Branch</label>
              <select
                value={form.branch_id}
                onChange={(e) => setForm((f) => ({ ...f, branch_id: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1a6b3c]/30 bg-white"
              >
                <option value="">Central / Unassigned</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name} ({b.code})</option>
                ))}
              </select>
            </div>
          </div>

          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email Address <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="staff@jimma.gov.et"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1a6b3c]/30 focus:border-[#1a6b3c]"
            />
          </div>

          {/* Phone */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              placeholder="+251 91 123 4567"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1a6b3c]/30 focus:border-[#1a6b3c]"
            />
          </div>

          {/* Password (add or optional reset on edit) */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {editTarget ? 'Reset Password' : 'Initial Password'}
              <span className="text-gray-400 font-normal ml-1">
                {editTarget
                  ? '(leave blank to keep current password)'
                  : '(optional — defaults to FurkoStaffJimma2026!)'}
              </span>
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                placeholder={editTarget ? 'Enter new password (min 6 chars)' : 'Min 6 chars, or leave blank for default'}
                className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1a6b3c]/30 focus:border-[#1a6b3c]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1"
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Status (edit only) */}
          {editTarget && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Account Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1a6b3c]/30 bg-white"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          )}
        </div>

        {/* Modal Actions */}
        <div className="flex gap-3 justify-end mt-6 pt-4 border-t border-gray-100">
          <button
            onClick={() => setShowModal(false)}
            className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2 rounded-lg bg-[#1a6b3c] hover:bg-[#145230] text-white text-sm font-semibold disabled:opacity-50 flex items-center gap-2"
          >
            {saving && <Loader2 className="animate-spin w-4 h-4" />}
            {editTarget ? 'Save Changes' : 'Create Staff Account'}
          </button>
        </div>
      </Modal>

      {/* ── Created Staff Login Credentials Modal ── */}
      <Modal
        isOpen={Boolean(createdCredentials)}
        onClose={() => setCreatedCredentials(null)}
        title="Staff Login Credentials Ready"
        maxWidth="max-w-md"
      >
        {createdCredentials && (
          <div className="space-y-4">
            <div className="flex items-start gap-3 p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl">
              <KeyRound className="w-5 h-5 text-emerald-700 flex-shrink-0 mt-0.5" />
              <div className="text-xs text-emerald-900 leading-relaxed">
                <p className="font-semibold text-sm">{createdCredentials.name} can sign in immediately</p>
                <p className="mt-0.5 text-emerald-800">
                  Share these credentials with the staff member so they can sign in at the Institution Portal and work on assigned reports.
                </p>
              </div>
            </div>

            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-2.5 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-500">Email</span>
                <span className="font-mono font-semibold text-gray-900">{createdCredentials.email}</span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-gray-200/70">
                <span className="text-xs text-gray-500">Password</span>
                <span className="font-mono font-semibold text-[#1a6b3c]">{createdCredentials.password}</span>
              </div>
            </div>

            <div className="flex gap-3 justify-end pt-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(
                    `FURKO Portal Login\nEmail: ${createdCredentials.email}\nPassword: ${createdCredentials.password}`
                  );
                  showToast('Credentials copied to clipboard.', 'success');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-50"
              >
                <Copy className="w-4 h-4" />
                Copy Credentials
              </button>
              <button
                type="button"
                onClick={() => setCreatedCredentials(null)}
                className="px-5 py-2 rounded-lg bg-[#1a6b3c] hover:bg-[#145230] text-white text-sm font-semibold"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
