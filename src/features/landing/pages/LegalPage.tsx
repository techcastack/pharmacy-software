import { useQuery } from '@tanstack/react-query';
import { cmsKeys, fetchPublicLegal } from '@/features/cms/api';
import { PublicLayout } from '@/layouts/PublicLayout';

export function LegalPage({ type }: { type: 'terms' | 'privacy' }) {
  const query = useQuery({
    queryKey: cmsKeys.publicLegal(type),
    queryFn: () => fetchPublicLegal(type),
  });

  const heading = type === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions';

  return (
    <PublicLayout>
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:p-10">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {heading}
          </h1>
          <div
            className="prose prose-slate mt-6 max-w-none dark:prose-invert"
            dangerouslySetInnerHTML={{ __html: query.data?.description ?? '' }}
          />
        </div>
      </div>
    </PublicLayout>
  );
}
