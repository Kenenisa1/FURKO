import React, { useEffect, useState } from 'react';
import CategoryTable from './CategoryTable.jsx';
import CategoryFormModal from './CategoryFormModal.jsx';
import Breadcrumb from '../../components/ui/Breadcrumb.jsx';
import * as categoryService from '../../services/categoryService.js';
import { useApp } from '../../context/AppContext.jsx';
import { Plus, RefreshCw, Layers } from 'lucide-react';

export default function CategoriesPage() {
  const { showToast } = useApp();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(undefined);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function refresh() {
    setLoading(true);
    try {
      const data = await categoryService.getCategories();
      setCategories(data);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error(err);
      showToast && showToast('Failed to load categories', 'error');
    } finally {
      setLoading(false);
    }
  }

  function openCreate() {
    setEditing(undefined);
    setModalOpen(true);
  }

  function openEdit(c) {
    setEditing(c);
    setModalOpen(true);
  }

  async function handleSave(payload) {
    setSaving(true);
    try {
      if (editing && editing.id) {
        await categoryService.updateCategory(editing.id, payload);
        showToast && showToast('Category updated');
      } else {
        await categoryService.createCategory(payload);
        showToast && showToast('Category created');
      }
      setModalOpen(false);
      await refresh();
    } catch (err) {
      // bubble up to modal to show error
      // eslint-disable-next-line no-console
      console.error(err);
      throw err;
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(c) {
    try {
      await categoryService.updateCategory(c.id, { is_active: !c.is_active });
      showToast && showToast(`${c.name} ${c.is_active ? 'deactivated' : 'activated'}`);
      await refresh();
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error(err);
      showToast && showToast('Failed to update status', 'error');
    }
  }

  async function handleDelete(c) {
    try {
      // Safe-delete: check usage first
      const usageCount = await categoryService.checkCategoryUsage(c.id);
      if (usageCount > 0) {
        // Block deletion — inform admin and suggest deactivation
        showToast && showToast(`Cannot delete "${c.name}" — it is used by ${usageCount} existing report(s).`, 'error');
        return;
      }

      // Confirm deletion
      const confirmed = window.confirm(`Delete category "${c.name}"? This action cannot be undone.`);
      if (!confirmed) return;

      await categoryService.deleteCategory(c.id);
      showToast && showToast('Category deleted');
      await refresh();
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error(err);
      showToast && showToast((err && err.message) || 'Deletion failed', 'error');
    }
  }

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Routing & Categories' }]} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-gray-900">Routing & Problem Categories</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#1a6b3c]/10 text-[#1a6b3c] border border-[#1a6b3c]/20">
              Taxonomy
            </span>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            Configure incident classifications, routing priorities, and SLAs across municipal departments.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={refresh}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-gray-200 text-sm font-medium bg-white text-gray-700 hover:bg-gray-50 transition-colors shadow-sm cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 text-gray-500 ${loading ? 'animate-spin text-[#1a6b3c]' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white bg-[#1a6b3c] hover:bg-[#15502a] shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Category</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden p-6">
        {loading ? (
          <div className="py-16 text-center text-gray-500">
            <RefreshCw className="w-8 h-8 mx-auto mb-3 animate-spin text-[#1a6b3c]" />
            <p className="text-sm font-medium">Synchronizing problem categories...</p>
          </div>
        ) : (
          <CategoryTable
            categories={categories}
            onEdit={(c) => openEdit(c)}
            onDelete={(c) => handleDelete(c)}
            onToggleActive={(c) => handleToggleActive(c)}
          />
        )}
      </div>

      <CategoryFormModal
        open={modalOpen}
        initial={editing}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        saving={saving}
      />
    </div>
  );
}