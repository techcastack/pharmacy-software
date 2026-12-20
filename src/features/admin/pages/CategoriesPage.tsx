import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import {
  adminKeys,
  createCategory,
  deleteCategory,
  fetchCategories,
  toggleCategoryStatus,
  updateCategory,
} from '@/features/admin/api';
import type { AdminCategory } from '@/features/admin/types';
import { ADMIN_NAV, AppShell } from '@/layouts/AppShell';
import { extractApiError } from '@/lib/api';

export function CategoriesPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState(true);

  const query = useQuery({
    queryKey: adminKeys.categories({ page, search }),
    queryFn: () => fetchCategories({ page, search }),
  });

  const saveMut = useMutation({
    mutationFn: async () => {
      if (editing) {
        return updateCategory(editing.id, { name, description, status });
      }
      return createCategory({ name, description, status });
    },
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setModalOpen(false);
      qc.invalidateQueries({ queryKey: ['admin', 'categories'] });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const toggleMut = useMutation({
    mutationFn: toggleCategoryStatus,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'categories'] });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const deleteMut = useMutation({
    mutationFn: deleteCategory,
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      qc.invalidateQueries({ queryKey: ['admin', 'categories'] });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setStatus(true);
    setModalOpen(true);
  };

  const openEdit = (cat: AdminCategory) => {
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description ?? '');
    setStatus(Boolean(cat.status));
    setModalOpen(true);
  };

  const columns = useMemo<ColumnDef<AdminCategory, unknown>[]>(
    () => [
      {
        header: 'Category Name',
        accessorKey: 'name',
        cell: ({ row }) => (
          <span className="font-semibold text-slate-900 dark:text-white">{row.original.name}</span>
        ),
      },
      {
        header: 'Description',
        accessorKey: 'description',
        cell: ({ row }) => (
          <span className="line-clamp-1 max-w-md text-slate-500 dark:text-slate-400">
            {row.original.description || '—'}
          </span>
        ),
      },
      {
        header: 'Status',
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => toggleMut.mutate(row.original.id)}
            className="cursor-pointer"
          >
            <Badge tone={row.original.status ? 'emerald' : 'slate'}>
              {row.original.status ? 'Active' : 'Inactive'}
            </Badge>
          </button>
        ),
      },
      {
        header: 'Actions',
        id: 'actions',
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="secondary" onClick={() => openEdit(row.original)}>
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => {
                if (window.confirm(`Delete category "${row.original.name}"?`)) {
                  deleteMut.mutate(row.original.id);
                }
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        ),
      },
    ],
    [],
  );

  return (
    <AppShell title="Business Categories" navItems={ADMIN_NAV}>
      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader
          title="Business Categories"
          subtitle="Categories shown during pharmacy store signup and administration"
          actions={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Add Category
            </Button>
          }
        />

        {msg && <Alert variant="success">{msg}</Alert>}
        {err && <Alert variant="error">{err}</Alert>}

        <DataTable
          columns={columns}
          data={query.data?.data ?? []}
          isLoading={query.isLoading}
          search={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          searchPlaceholder="Search categories..."
          meta={query.data?.meta}
          onPageChange={setPage}
        />
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Category' : 'Add Business Category'}
      >
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            saveMut.mutate();
          }}
          className="space-y-4"
        >
          <Input label="Name" required value={name} onChange={(e) => setName(e.target.value)} />
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={status}
              onChange={(e) => setStatus(e.target.checked)}
              className="rounded border-slate-300 text-teal-600"
            />
            Active Category
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saveMut.isPending}>
              {editing ? 'Update' : 'Save Category'}
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
