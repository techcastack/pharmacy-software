import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import {
  cmsKeys,
  deleteCmsFeature,
  fetchCmsFeatures,
  saveCmsFeature,
  toggleCmsFeatureStatus,
} from '@/features/cms/api';
import type { CmsFeature } from '@/features/cms/types';
import { assetUrl, extractApiError } from '@/lib/api';

export function FeaturesTab({
  onSuccess,
  onError,
}: {
  onSuccess: (m: string) => void;
  onError: (e: string) => void;
}) {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CmsFeature | null>(null);
  const [title, setTitle] = useState('');
  const [bgColor, setBgColor] = useState('#0d9488');
  const [status, setStatus] = useState(true);
  const [imageFile, setImageFile] = useState<File | null>(null);

  const query = useQuery({
    queryKey: cmsKeys.features({ page, search }),
    queryFn: () => fetchCmsFeatures({ page, search }),
  });

  const saveMut = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      fd.append('title', title);
      fd.append('bg_color', bgColor);
      fd.append('status', status ? '1' : '0');
      if (imageFile) fd.append('image', imageFile);
      return saveCmsFeature(editing?.id ?? null, fd);
    },
    onSuccess: (res) => {
      onSuccess(res.message);
      setModalOpen(false);
      qc.invalidateQueries({ queryKey: ['admin', 'cms', 'features'] });
    },
    onError: (e) => onError(extractApiError(e)),
  });

  const toggleMut = useMutation({
    mutationFn: toggleCmsFeatureStatus,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'cms', 'features'] }),
    onError: (e) => onError(extractApiError(e)),
  });

  const deleteMut = useMutation({
    mutationFn: deleteCmsFeature,
    onSuccess: (res) => {
      onSuccess(res.message);
      qc.invalidateQueries({ queryKey: ['admin', 'cms', 'features'] });
    },
    onError: (e) => onError(extractApiError(e)),
  });

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setBgColor('#0d9488');
    setStatus(true);
    setImageFile(null);
    setModalOpen(true);
  };

  const openEdit = (f: CmsFeature) => {
    setEditing(f);
    setTitle(f.title);
    setBgColor(f.bg_color || '#0d9488');
    setStatus(Boolean(f.status));
    setImageFile(null);
    setModalOpen(true);
  };

  const columns = useMemo<ColumnDef<CmsFeature, unknown>[]>(
    () => [
      {
        header: 'Feature',
        cell: ({ row }) => {
          const img = assetUrl(row.original.image);
          return (
            <div className="flex items-center gap-3">
              <div
                style={{ backgroundColor: row.original.bg_color || '#f1f5f9' }}
                className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700"
              >
                {img ? (
                  <img src={img} alt={row.original.title} className="h-7 w-7 object-contain" />
                ) : (
                  <span className="text-xs font-bold text-white">
                    {row.original.title.slice(0, 2).toUpperCase()}
                  </span>
                )}
              </div>
              <span className="font-semibold text-slate-900 dark:text-white">
                {row.original.title}
              </span>
            </div>
          );
        },
      },
      {
        header: 'Accent',
        cell: ({ row }) => (
          <span className="inline-flex items-center gap-2 text-xs font-mono text-slate-500">
            <span
              className="h-4 w-4 rounded-md border border-slate-300"
              style={{ backgroundColor: row.original.bg_color || '#0d9488' }}
            />
            {row.original.bg_color || '—'}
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
              {row.original.status ? 'Visible' : 'Hidden'}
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
                if (window.confirm(`Delete feature "${row.original.title}"?`)) {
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
    <div className="space-y-4">
      <DataTable
        columns={columns}
        data={query.data?.data ?? []}
        isLoading={query.isLoading}
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search features..."
        toolbarExtra={
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Feature
          </Button>
        }
        meta={query.data?.meta}
        onPageChange={setPage}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Feature' : 'Add Landing Feature'}
      >
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            saveMut.mutate();
          }}
          className="space-y-4"
        >
          <Input label="Feature Title" required value={title} onChange={(e) => setTitle(e.target.value)} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Background Color
              </label>
              <input
                type="color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900 cursor-pointer"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Icon / Image
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
                className="block w-full text-xs text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-teal-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-teal-700 hover:file:bg-teal-100"
              />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={status}
              onChange={(e) => setStatus(e.target.checked)}
              className="rounded border-slate-300 text-teal-600"
            />
            Visible on Landing Page
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saveMut.isPending}>
              Save Feature
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
