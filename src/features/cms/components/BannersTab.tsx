import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { StatusToggle } from '@/components/ui/StatusToggle';
import {
  cmsKeys,
  deleteCmsBanner,
  fetchCmsBanners,
  saveCmsBanner,
  toggleCmsBannerStatus,
} from '@/features/cms/api';
import type { CmsBanner } from '@/features/cms/types';
import { assetUrl, extractApiError } from '@/lib/api';

export function BannersTab({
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
  const [editing, setEditing] = useState<CmsBanner | null>(null);
  const [name, setName] = useState('');
  const [status, setStatus] = useState(true);
  const [file, setFile] = useState<File | null>(null);

  const query = useQuery({
    queryKey: cmsKeys.banners({ page, search }),
    queryFn: () => fetchCmsBanners({ page, search }),
  });

  const saveMut = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      fd.append('name', name);
      fd.append('status', status ? '1' : '0');
      if (file) fd.append('imageUrl', file);
      return saveCmsBanner(editing?.id ?? null, fd);
    },
    onSuccess: (res) => {
      onSuccess(res.message);
      setModalOpen(false);
      qc.invalidateQueries({ queryKey: ['admin', 'cms', 'banners'] });
    },
    onError: (e) => onError(extractApiError(e)),
  });

  const toggleMut = useMutation({
    mutationFn: toggleCmsBannerStatus,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'cms', 'banners'] }),
    onError: (e) => onError(extractApiError(e)),
  });

  const delMut = useMutation({
    mutationFn: deleteCmsBanner,
    onSuccess: (res) => {
      onSuccess(res.message);
      qc.invalidateQueries({ queryKey: ['admin', 'cms', 'banners'] });
    },
    onError: (e) => onError(extractApiError(e)),
  });

  const cols = useMemo<ColumnDef<CmsBanner, unknown>[]>(
    () => [
      {
        header: 'Banner',
        cell: ({ row }) => {
          const img = assetUrl(row.original.imageUrl);
          return (
            <div className="flex items-center gap-3">
              {img && (
                <img
                  src={img}
                  alt={row.original.name}
                  className="h-10 w-16 rounded-lg border object-cover dark:border-slate-700"
                />
              )}
              <span className="font-semibold text-slate-900 dark:text-white">
                {row.original.name}
              </span>
            </div>
          );
        },
      },
      {
        header: 'Status',
        cell: ({ row }) => (
          <StatusToggle
            checked={Boolean(row.original.status)}
            disabled={toggleMut.isPending}
            label={row.original.name}
            onChange={() => toggleMut.mutate(row.original.id)}
          />
        ),
      },
      {
        header: 'Actions',
        id: 'actions',
        cell: ({ row }) => (
          <div className="flex gap-1.5">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setEditing(row.original);
                setName(row.original.name);
                setStatus(Boolean(row.original.status));
                setFile(null);
                setModalOpen(true);
              }}
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => {
                if (window.confirm(`Delete banner "${row.original.name}"?`)) {
                  delMut.mutate(row.original.id);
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
        columns={cols}
        data={query.data?.data ?? []}
        isLoading={query.isLoading}
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        toolbarExtra={
          <Button
            size="sm"
            onClick={() => {
              setEditing(null);
              setName('');
              setStatus(true);
              setFile(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Banner
          </Button>
        }
        meta={query.data?.meta}
        onPageChange={setPage}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Banner' : 'Add Promotional Banner'}
      >
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            saveMut.mutate();
          }}
          className="space-y-4"
        >
          <Input label="Banner Name" required value={name} onChange={(e) => setName(e.target.value)} />
          <input
            type="file"
            required={!editing}
            accept="image/*"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="block w-full text-xs text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-teal-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-teal-700"
          />
          <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 dark:border-slate-800">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Active Banner
            </span>
            <StatusToggle
              checked={status}
              label="Active Banner"
              onChange={() => setStatus((prev) => !prev)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saveMut.isPending}>Save Banner</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
