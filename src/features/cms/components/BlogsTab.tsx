import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { MessageSquare, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { StatusToggle } from '@/components/ui/StatusToggle';
import {
  cmsKeys,
  deleteCmsBlog,
  deleteCmsComment,
  fetchCmsBlogComments,
  fetchCmsBlogs,
  saveCmsBlog,
  toggleCmsBlogStatus,
  toggleCmsCommentStatus,
} from '@/features/cms/api';
import type { CmsBlog } from '@/features/cms/types';
import { assetUrl, extractApiError } from '@/lib/api';

export function BlogsTab({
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
  const [editing, setEditing] = useState<CmsBlog | null>(null);
  const [title, setTitle] = useState('');
  const [descriptions, setDescriptions] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [status, setStatus] = useState(true);
  const [imageFile, setImageFile] = useState<File | null>(null);

  const [commentsBlog, setCommentsBlog] = useState<CmsBlog | null>(null);

  const query = useQuery({
    queryKey: cmsKeys.blogs({ page, search }),
    queryFn: () => fetchCmsBlogs({ page, search }),
  });

  const commentsQuery = useQuery({
    queryKey: cmsKeys.blogComments(commentsBlog?.id ?? 0),
    queryFn: () => fetchCmsBlogComments(commentsBlog!.id),
    enabled: Boolean(commentsBlog),
  });

  const saveMut = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      fd.append('title', title);
      fd.append('descriptions', descriptions);
      fd.append('status', status ? '1' : '0');
      tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .forEach((tag) => fd.append('tags[]', tag));
      if (imageFile) fd.append('image', imageFile);
      return saveCmsBlog(editing?.id ?? null, fd);
    },
    onSuccess: (res) => {
      onSuccess(res.message);
      setModalOpen(false);
      qc.invalidateQueries({ queryKey: ['admin', 'cms', 'blogs'] });
    },
    onError: (e) => onError(extractApiError(e)),
  });

  const toggleMut = useMutation({
    mutationFn: toggleCmsBlogStatus,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'cms', 'blogs'] }),
    onError: (e) => onError(extractApiError(e)),
  });

  const deleteMut = useMutation({
    mutationFn: deleteCmsBlog,
    onSuccess: (res) => {
      onSuccess(res.message);
      qc.invalidateQueries({ queryKey: ['admin', 'cms', 'blogs'] });
    },
    onError: (e) => onError(extractApiError(e)),
  });

  const toggleCommentMut = useMutation({
    mutationFn: toggleCmsCommentStatus,
    onSuccess: () => {
      if (commentsBlog) {
        qc.invalidateQueries({ queryKey: cmsKeys.blogComments(commentsBlog.id) });
      }
    },
    onError: (e) => onError(extractApiError(e)),
  });

  const deleteCommentMut = useMutation({
    mutationFn: deleteCmsComment,
    onSuccess: () => {
      if (commentsBlog) {
        qc.invalidateQueries({ queryKey: cmsKeys.blogComments(commentsBlog.id) });
        qc.invalidateQueries({ queryKey: ['admin', 'cms', 'blogs'] });
      }
    },
    onError: (e) => onError(extractApiError(e)),
  });

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setDescriptions('');
    setTagsText('');
    setStatus(true);
    setImageFile(null);
    setModalOpen(true);
  };

  const openEdit = (b: CmsBlog) => {
    setEditing(b);
    setTitle(b.title);
    setDescriptions(b.descriptions ?? '');
    setTagsText((b.tags ?? []).join(', '));
    setStatus(Boolean(b.status));
    setImageFile(null);
    setModalOpen(true);
  };

  const columns = useMemo<ColumnDef<CmsBlog, unknown>[]>(
    () => [
      {
        header: 'Article',
        cell: ({ row }) => {
          const img = assetUrl(row.original.image);
          return (
            <div className="flex items-center gap-3">
              {img && (
                <img
                  src={img}
                  alt={row.original.title}
                  className="h-10 w-14 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                />
              )}
              <div>
                <p className="font-semibold text-slate-900 dark:text-white line-clamp-1">
                  {row.original.title}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  By {row.original.user?.name ?? 'Admin'} &bull; {row.original.created_at?.slice(0, 10)}
                </p>
              </div>
            </div>
          );
        },
      },
      {
        header: 'Tags',
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-1">
            {(row.original.tags ?? []).slice(0, 3).map((t) => (
              <Badge key={t} tone="sky">
                {t}
              </Badge>
            ))}
          </div>
        ),
      },
      {
        header: 'Comments',
        cell: ({ row }) => (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setCommentsBlog(row.original)}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            {row.original.comments_count ?? 0}
          </Button>
        ),
      },
      {
        header: 'Status',
        cell: ({ row }) => (
          <StatusToggle
            checked={Boolean(row.original.status)}
            disabled={toggleMut.isPending}
            label={row.original.title}
            activeText="Published"
            inactiveText="Draft"
            onChange={() => toggleMut.mutate(row.original.id)}
          />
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
                if (window.confirm(`Delete blog "${row.original.title}"?`)) {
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
        searchPlaceholder="Search blog posts..."
        toolbarExtra={
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New Post
          </Button>
        }
        meta={query.data?.meta}
        onPageChange={setPage}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Blog Post' : 'Create Blog Post'}
        maxWidth="lg"
      >
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            saveMut.mutate();
          }}
          className="space-y-4"
        >
          <Input label="Title" required value={title} onChange={(e) => setTitle(e.target.value)} />
          <Input
            label="Tags (comma-separated)"
            placeholder="Pharmacy, Inventory, POS"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
          />
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Content
            </label>
            <textarea
              rows={6}
              value={descriptions}
              onChange={(e) => setDescriptions(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
              className="block text-xs text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-teal-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-teal-700"
            />
            <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={status}
                onChange={(e) => setStatus(e.target.checked)}
                className="rounded border-slate-300 text-teal-600"
              />
              Publish Immediately
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saveMut.isPending}>
              {editing ? 'Update Post' : 'Create Post'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(commentsBlog)}
        onClose={() => setCommentsBlog(null)}
        title="Blog Comments"
        subtitle={commentsBlog?.title}
        maxWidth="lg"
      >
        <div className="space-y-3">
          {commentsQuery.isLoading ? (
            <p className="py-6 text-center text-sm text-slate-500">Loading comments...</p>
          ) : (commentsQuery.data ?? []).length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">No comments on this post.</p>
          ) : (
            commentsQuery.data?.map((c) => (
              <div
                key={c.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-slate-200/80 p-3 dark:border-slate-800"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      {c.name}
                    </span>
                    <span className="text-xs text-slate-400">{c.email}</span>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300">{c.comment}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <StatusToggle
                    checked={Boolean(c.status)}
                    disabled={toggleCommentMut.isPending}
                    label={c.name}
                    activeText="Approved"
                    inactiveText="Hidden"
                    onChange={() => toggleCommentMut.mutate(c.id)}
                  />
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => deleteCommentMut.mutate(c.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </Modal>
    </div>
  );
}
