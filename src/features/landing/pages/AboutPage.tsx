import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { cmsKeys, fetchLandingHome } from '@/features/cms/api';
import { PublicLayout } from '@/layouts/PublicLayout';
import { assetUrl } from '@/lib/api';

export function AboutPage() {
  const { data } = useQuery({
    queryKey: cmsKeys.publicHome,
    queryFn: fetchLandingHome,
  });

  const h = data?.page_data?.headings ?? {};
  const title = typeof h.about_title === 'string' ? h.about_title : '';
  const desc1 = typeof h.about_desc_one === 'string' ? h.about_desc_one : '';
  const desc2 = typeof h.about_desc_two === 'string' ? h.about_desc_two : '';
  const bullets = Array.isArray(h.about_us_options_text)
    ? (h.about_us_options_text as string[])
    : [];

  return (
    <PublicLayout>
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="space-y-5 lg:col-span-6">
          <Badge tone="teal">{typeof h.about_short_title === 'string' ? h.about_short_title : 'About Us'}</Badge>
          {title && (
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              {title}
            </h1>
          )}
          {desc1 && <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{desc1}</p>}
          {desc2 && <p className="text-sm leading-relaxed text-slate-500 dark:text-slate-400">{desc2}</p>}
          {bullets.length > 0 && (
            <ul className="space-y-2.5 pt-2">
              {bullets.map((b, i) => (
                <li key={i} className="flex items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-slate-200">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-600" />
                  {b}
                </li>
              ))}
            </ul>
          )}
          <div className="pt-2">
            <Link to="/register">
              <Button size="lg">
                {typeof h.slider_btn1 === 'string' && h.slider_btn1 ? h.slider_btn1 : 'Get Started'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            {data?.page_data?.about_image ? (
              <img
                src={assetUrl(String(data.page_data.about_image)) ?? ''}
                alt={title || 'About'}
                className="mx-auto max-h-80 w-full rounded-2xl object-contain"
              />
            ) : (
              <div className="flex h-64 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-600 to-emerald-700 text-white">
                <p className="text-lg font-bold">{data?.general?.title || 'Pharmacy Store'}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
