import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { Eye, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import {
  cmsKeys,
  deleteCmsInterface,
  deleteCmsMessage,
  fetchCmsInterfaces,
  fetchCmsMessages,
  toggleCmsInterfaceStatus,
  uploadCmsInterface,
} from '@/features/cms/api';
import type { CmsMessage } from '@/features/cms/types';
import { assetUrl, extractApiError } from '@/lib/api';

export function InterfacesTab({
  onSuccess,
  onError,
}: {
  onSuccess: (m: string) => void;
  onError: (e: string) => void;
}) {
  const qc = useQueryClient();
  const [uploadModal, setUploadModal] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  const query = useQuery({
    queryKey: cmsKeys.interfaces(1),
    queryFn: () => fetchCmsInterfaces(1),
  });

  const uploadMut = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      if (file) fd.append('image', file);
      fd.append('status', '1');
      return uploadCmsInterface(fd);
    },
    onSuccess: (res) => {
      onSuccess(res.message);
      setUploadModal(false);
      setFile(null);
      qc.invalidateQueries({ queryKey: ['admin', 'cms', 'interfaces'] });
    },
    onError: (e) => onError(extractApiError(e)),
  });

  const toggleMut = useMutation({
    mutationFn: toggleCmsInterfaceStatus,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'cms', 'interfaces'] }),
    onError: (e) => onError(extractApiError(e)),
  });

  const deleteMut = useMutation({
    mutationFn: deleteCmsInterface,
    onSuccess: (res) => {
      onSuccess(res.message);
      qc.invalidateQueries({ queryKey: ['admin', 'cms', 'interfaces'] });
    },
    onError: (e) => onError(extractApiError(e)),
  });

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" onClick={() => setUploadModal(true)}>
          <Plus className="h-4 w-4" />
          Upload App Screenshot
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {(query.data?.data ?? []).map((item) => {
          const img = assetUrl(item.image);
          return (
            <div
              key={item.id}
              className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="aspect-[3/4] bg-slate-100 dark:bg-slate-950">
                {img && <img src={img} alt="App interface" className="h-full w-full object-cover" />}
              </div>
              <div className="flex items-center justify-between p-3">
                <button
                  type="button"
                  onClick={() => toggleMut.mutate(item.id)}
                  className="cursor-pointer"
                >
                  <Badge tone={item.status ? 'emerald' : 'slate'}>
                    {item.status ? 'Visible' : 'Hidden'}
                  </Badge>
                </button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => {
                    if (window.confirm('Delete this interface screenshot?')) {
                      deleteMut.mutate(item.id);
                    }
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={uploadModal} onClose={() => setUploadModal(false)} title="Upload App Screenshot">
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            uploadMut.mutate();
          }}
          className="space-y-4"
        >
          <input
            type="file"
            required
            accept="image/*"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="block w-full text-sm text-slate-500 file:mr-4 file:rounded-xl file:border-0 file:bg-teal-50 file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-teal-700"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setUploadModal(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={uploadMut.isPending}>
              Upload
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function MessagesTab({
  onSuccess,
  onError,
}: {
  onSuccess: (m: string) => void;
  onError: (e: string) => void;
}) {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [viewing, setViewing] = useState<CmsMessage | null>(null);

  const query = useQuery({
    queryKey: cmsKeys.messages({ page, search }),
    queryFn: () => fetchCmsMessages({ page, search }),
  });

  const deleteMut = useMutation({
    mutationFn: deleteCmsMessage,
    onSuccess: (res) => {
      onSuccess(res.message);
      qc.invalidateQueries({ queryKey: ['admin', 'cms', 'messages'] });
    },
    onError: (e) => onError(extractApiError(e)),
  });

  const columns = useMemo<ColumnDef<CmsMessage, unknown>[]>(
    () => [
      {
        header: 'Sender',
        cell: ({ row }) => (
          <div>
            <p className="font-semibold text-slate-900 dark:text-white">{row.original.name}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{row.original.email}</p>
          </div>
        ),
      },
      {
        header: 'Company / Phone',
        cell: ({ row }) => (
          <div>
            <p className="text-sm">{row.original.company_name || '—'}</p>
            <p className="text-xs text-slate-500">{row.original.phone}</p>
          </div>
        ),
      },
      {
        header: 'Message',
        cell: ({ row }) => (
          <p className="line-clamp-1 max-w-xs text-slate-600 dark:text-slate-300">
            {row.original.message}
          </p>
        ),
      },
      {
        header: 'Date',
        cell: ({ row }) => row.original.created_at?.slice(0, 10),
      },
      {
        header: 'Actions',
        id: 'actions',
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="secondary" onClick={() => setViewing(row.original)}>
              <Eye className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => {
                if (window.confirm(`Delete message from "${row.original.name}"?`)) {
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
        searchPlaceholder="Search contact messages..."
        meta={query.data?.meta}
        onPageChange={setPage}
      />

      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={`Message from ${viewing?.name ?? ''}`}
        subtitle={`${viewing?.email ?? ''} • ${viewing?.phone ?? ''}`}
      >
        <div className="space-y-3 text-sm text-slate-700 dark:text-slate-200">
          {viewing?.company_name && (
            <p className="text-xs font-semibold uppercase text-slate-400">
              Company: {viewing.company_name}
            </p>
          )}
          <p className="whitespace-pre-wrap rounded-xl bg-slate-50 p-4 dark:bg-slate-950/60">
            {viewing?.message}
          </p>
        </div>
      </Modal>
    </div>
  );
}
