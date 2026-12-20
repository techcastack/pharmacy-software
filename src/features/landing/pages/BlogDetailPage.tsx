import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { cmsKeys, fetchPublicBlogDetail, submitBlogComment } from '@/features/cms/api';
import { PublicLayout } from '@/layouts/PublicLayout';
import { assetUrl, extractApiError } from '@/lib/api';

export function BlogDetailPage() {
  const { slug } = useParams({ from: '/blogs/$slug' });
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: cmsKeys.publicBlog(slug),
    queryFn: () => fetchPublicBlogDetail(slug),
  });

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [comment, setComment] = useState('');
  const [okMsg, setOkMsg] = useState<string | null>(null);

  const commentMut = useMutation({
    mutationFn: () =>
      submitBlogComment(query.data!.blog.id, { name, email, comment }),
    onSuccess: (res) => {
      setOkMsg(res.message);
      setName('');
      setEmail('');
      setComment('');
      qc.invalidateQueries({ queryKey: cmsKeys.publicBlog(slug) });
    },
  });

  const blog = query.data?.blog;

  return (
    <PublicLayout>
      <div className="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
        <Link
          to="/blogs"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-600 hover:text-teal-700 dark:text-teal-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Blogs
        </Link>

        {query.isLoading || !blog ? (
          <div className="h-64 animate-pulse rounded-3xl bg-slate-200 dark:bg-slate-800" />
        ) : (
          <>
            <article className="space-y-6 rounded-3xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:p-8">
              <div className="flex flex-wrap gap-2">
                {(blog.tags ?? []).map((t) => (
                  <Badge key={t} tone="teal">
                    {t}
                  </Badge>
                ))}
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                {blog.title}
              </h1>
              <p className="text-xs text-slate-400">
                By {blog.user?.name ?? 'Admin'} &bull; {blog.created_at?.slice(0, 10)}
              </p>
              <img
                src={assetUrl(blog.image) ?? ''}
                alt={blog.title}
                className="max-h-96 w-full rounded-2xl object-cover"
              />
              <div
                className="prose prose-slate max-w-none dark:prose-invert"
                dangerouslySetInnerHTML={{ __html: blog.descriptions ?? '' }}
              />
            </article>

            {/* Comments */}
            <section className="space-y-6 rounded-3xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:p-8">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Comments ({query.data?.comments.length ?? 0})
              </h2>

              <div className="space-y-3">
                {query.data?.comments.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-slate-900 dark:text-white">
                        {c.name}
                      </span>
                      <span className="text-xs text-slate-400">{c.created_at?.slice(0, 10)}</span>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">{c.comment}</p>
                  </div>
                ))}
              </div>

              <form
                onSubmit={(e: FormEvent) => {
                  e.preventDefault();
                  commentMut.mutate();
                }}
                className="space-y-4 border-t border-slate-100 pt-6 dark:border-slate-800"
              >
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Leave a Comment
                </h3>
                {okMsg && <Alert variant="success">{okMsg}</Alert>}
                {commentMut.isError && (
                  <Alert variant="error">{extractApiError(commentMut.error)}</Alert>
                )}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Input label="Name" required value={name} onChange={(e) => setName(e.target.value)} />
                  <Input
                    label="Email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <textarea
                  rows={3}
                  required
                  placeholder="Write your comment..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
                />
                <Button type="submit" loading={commentMut.isPending}>
                  Post Comment
                </Button>
              </form>
            </section>
          </>
        )}
      </div>
    </PublicLayout>
  );
}
