import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { Search } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { cmsKeys, fetchPublicBlogs } from '@/features/cms/api';
import { PublicLayout } from '@/layouts/PublicLayout';
import { assetUrl } from '@/lib/api';

export function BlogsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [tag, setTag] = useState('');

  const query = useQuery({
    queryKey: cmsKeys.publicBlogs({ page, search, tag }),
    queryFn: () => fetchPublicBlogs({ page, search, tag }),
  });

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Badge tone="teal">Knowledge Hub</Badge>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Pharmacy &amp; Business Insights
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {tag && (
              <Button size="sm" variant="secondary" onClick={() => setTag('')}>
                Tag: {tag} &times;
              </Button>
            )}
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                placeholder="Search articles..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {(query.data?.data ?? []).map((blog) => (
            <Link
              key={blog.id}
              to="/blogs/$slug"
              params={{ slug: blog.slug }}
              className="group overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition-shadow hover:shadow-lg dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="aspect-video overflow-hidden bg-slate-100 dark:bg-slate-800">
                <img
                  src={assetUrl(blog.image) ?? ''}
                  alt={blog.title}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="space-y-2 p-5">
                <div className="flex flex-wrap gap-1.5">
                  {(blog.tags ?? []).slice(0, 2).map((t) => (
                    <Badge key={t} tone="sky">
                      {t}
                    </Badge>
                  ))}
                </div>
                <h2 className="line-clamp-2 text-lg font-bold text-slate-900 group-hover:text-teal-600 dark:text-white dark:group-hover:text-teal-400">
                  {blog.title}
                </h2>
                <p className="text-xs text-slate-400">
                  By {blog.user?.name ?? 'Admin'} &bull; {blog.created_at?.slice(0, 10)}
                </p>
              </div>
            </Link>
          ))}
        </div>

        {query.data && query.data.meta.last_page > 1 && (
          <div className="flex justify-center gap-2">
            <Button
              variant="secondary"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              disabled={page >= query.data.meta.last_page}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
