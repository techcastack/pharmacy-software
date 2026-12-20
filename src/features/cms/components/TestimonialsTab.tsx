import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import {
  cmsKeys,
  deleteCmsTestimonial,
  fetchCmsTestimonials,
  saveCmsTestimonial,
} from '@/features/cms/api';
import type { CmsTestimonial } from '@/features/cms/types';
import { assetUrl, extractApiError } from '@/lib/api';

export function TestimonialsTab({
  onSuccess,
  onError,
}: {
  onSuccess: (m: string) => void;
  onError: (e: string) => void;
}) {
  const qc = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CmsTestimonial | null>(null);
  const [clientName, setClientName] = useState('');
  const [workAt, setWorkAt] = useState('');
  const [star, setStar] = useState(5);
  const [text, setText] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);

  const query = useQuery({
    queryKey: cmsKeys.testimonials({ page: 1, search: '' }),
    queryFn: () => fetchCmsTestimonials({ page: 1, search: '' }),
  });

  const saveMut = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      fd.append('client_name', clientName);
      fd.append('work_at', workAt);
      fd.append('star', String(star));
      fd.append('text', text);
      if (imageFile) fd.append('client_image', imageFile);
      return saveCmsTestimonial(editing?.id ?? null, fd);
    },
    onSuccess: (res) => {
      onSuccess(res.message);
      setModalOpen(false);
      qc.invalidateQueries({ queryKey: ['admin', 'cms', 'testimonials'] });
    },
    onError: (e) => onError(extractApiError(e)),
  });

  const deleteMut = useMutation({
    mutationFn: deleteCmsTestimonial,
    onSuccess: (res) => {
      onSuccess(res.message);
      qc.invalidateQueries({ queryKey: ['admin', 'cms', 'testimonials'] });
    },
    onError: (e) => onError(extractApiError(e)),
  });

  const openCreate = () => {
    setEditing(null);
    setClientName('');
    setWorkAt('');
    setStar(5);
    setText('');
    setImageFile(null);
    setModalOpen(true);
  };

  const openEdit = (t: CmsTestimonial) => {
    setEditing(t);
    setClientName(t.client_name);
    setWorkAt(t.work_at);
    setStar(t.star);
    setText(t.text ?? '');
    setImageFile(null);
    setModalOpen(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Testimonial
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {(query.data?.data ?? []).map((t) => {
          const img = assetUrl(t.client_image);
          return (
            <div
              key={t.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-center gap-1 text-amber-400">
                  {Array.from({ length: t.star }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  &ldquo;{t.text}&rdquo;
                </p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  {img && (
                    <img
                      src={img}
                      alt={t.client_name}
                      className="h-9 w-9 rounded-full object-cover"
                    />
                  )}
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {t.client_name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{t.work_at}</p>
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button size="sm" variant="secondary" onClick={() => openEdit(t)}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => {
                      if (window.confirm(`Delete testimonial from "${t.client_name}"?`)) {
                        deleteMut.mutate(t.id);
                      }
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Testimonial' : 'Add Testimonial'}
      >
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            saveMut.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Client Name"
              required
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
            />
            <Input
              label="Role / Company"
              required
              value={workAt}
              onChange={(e) => setWorkAt(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Rating (1-5)"
              type="number"
              min={1}
              max={5}
              required
              value={star}
              onChange={(e) => setStar(Number(e.target.value))}
            />
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Avatar Image
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
                className="block w-full text-xs text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-teal-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-teal-700"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Quote
            </label>
            <textarea
              rows={3}
              required
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saveMut.isPending}>
              Save Testimonial
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
