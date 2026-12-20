import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { ArrowRight, Check, Sparkles, Star, X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { cmsKeys, fetchLandingHome } from '@/features/cms/api';
import { PublicLayout } from '@/layouts/PublicLayout';
import { assetUrl } from '@/lib/api';
import { useSiteConfig } from '@/lib/siteConfig';

function parsePlanFeatures(raw: unknown): { label: string; enabled: boolean }[] {
  if (!raw || typeof raw !== 'object') return [];
  const list = Array.isArray(raw) ? raw : Object.values(raw);
  return list
    .map((entry) => {
      if (Array.isArray(entry) && entry[0]) {
        return { label: String(entry[0]), enabled: String(entry[1] ?? '0') === '1' };
      }
      if (typeof entry === 'string') return { label: entry, enabled: true };
      return null;
    })
    .filter((v): v is { label: string; enabled: boolean } => Boolean(v));
}

function strHeading(val: unknown, fallback: string): string {
  return typeof val === 'string' && val.trim() ? val : fallback;
}

export function LandingHomePage() {
  const { money } = useSiteConfig();
  const { data, isLoading } = useQuery({
    queryKey: cmsKeys.publicHome,
    queryFn: fetchLandingHome,
  });

  const h = data?.page_data?.headings ?? {};
  const heroTitle = strHeading(h.slider_title, 'Modern Online Software for');
  const heroDesc = strHeading(
    h.slider_description,
    'Complete pharmacy POS, batch expiry tracking, purchases, dues, and multi-store SaaS control.',
  );

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-teal-50/70 via-white to-slate-50 py-16 dark:from-teal-950/30 dark:via-slate-950 dark:to-slate-950 sm:py-24">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-6 lg:col-span-6">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/10 px-3.5 py-1 text-xs font-semibold text-teal-700 ring-1 ring-teal-500/20 dark:text-teal-300">
              <Sparkles className="h-3.5 w-3.5" />
              Pharmacy &amp; Retail SaaS
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
              {heroTitle}{' '}
              <span className="bg-gradient-to-r from-teal-600 to-emerald-500 bg-clip-text text-transparent">
                Pharmacy Stores
              </span>
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
              {heroDesc}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link to="/register">
                <Button size="lg">
                  {strHeading(h.slider_btn1, 'Start Free Trial')}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/contact">
                <Button variant="secondary" size="lg">
                  Book a Demo
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-3xl border border-slate-200/80 bg-white p-4 shadow-2xl shadow-teal-900/10 dark:border-slate-800 dark:bg-slate-900">
              {data?.page_data?.slider_image ? (
                <img
                  src={assetUrl(data.page_data.slider_image) ?? ''}
                  alt="Pharmacy software preview"
                  className="mx-auto max-h-80 w-full rounded-2xl object-contain"
                />
              ) : (
                <div className="flex h-72 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-600 to-emerald-700 text-white">
                  <p className="text-lg font-bold">{data?.general?.title || 'Pharmacy POS'}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <Badge tone="teal">Capabilities</Badge>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            {strHeading(h.feature_title_start, 'Our Amazing')}{' '}
            <span className="text-teal-600 dark:text-teal-400">
              {strHeading(h.feature_title_end, 'Features')}
            </span>
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-36 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800"
                />
              ))
            : data?.features.map((feat) => {
                const img = assetUrl(feat.image);
                return (
                  <div
                    key={feat.id}
                    className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs transition-transform hover:-translate-y-1 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div
                      style={{ backgroundColor: feat.bg_color || '#0d9488' }}
                      className="flex h-12 w-12 items-center justify-center rounded-2xl text-white"
                    >
                      {img ? (
                        <img src={img} alt={feat.title} className="h-7 w-7 object-contain" />
                      ) : (
                        <Sparkles className="h-5 w-5" />
                      )}
                    </div>
                    <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                      {feat.title}
                    </h3>
                  </div>
                );
              })}
        </div>
      </section>

      {/* Promotional Banners */}
      {(data?.banners?.length ?? 0) > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-6 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data?.banners?.map((banner) => (
              <div
                key={banner.id}
                className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <img
                  src={assetUrl(banner.imageUrl) ?? ''}
                  alt={banner.name}
                  className="h-40 w-full object-cover"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* App Interfaces */}
      {(data?.interfaces.length ?? 0) > 0 && (
        <section className="bg-white py-16 dark:bg-slate-900/50">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                {strHeading(h.interface_title_start, 'Beautiful Interface of Our')}{' '}
                <span className="text-teal-600 dark:text-teal-400">
                  {strHeading(h.interface_title_end, 'Pharmacy App')}
                </span>
              </h2>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {strHeading(h.interface_description, '')}
              </p>
            </div>
            <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {data?.interfaces.map((item) => (
                <div
                  key={item.id}
                  className="overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-50 shadow-sm dark:border-slate-800 dark:bg-slate-950"
                >
                  <img
                    src={assetUrl(item.image) ?? ''}
                    alt="App screenshot"
                    className="aspect-[9/16] w-full object-cover"
                  />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Pricing Plans */}
      <section id="pricing" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <Badge tone="emerald">Pricing</Badge>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            {strHeading(h.pricing_title, 'Flexible Plans for Every Pharmacy')}
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {data?.plans.map((plan, idx) => {
            const effectivePrice = plan.offerPrice ?? plan.subscriptionPrice;
            const featured = idx === 1;
            const features = parsePlanFeatures(plan.features);
            return (
              <div
                key={plan.id}
                className={`flex flex-col justify-between rounded-3xl border p-6 sm:p-8 ${
                  featured
                    ? 'border-teal-500 bg-white shadow-xl shadow-teal-600/10 dark:bg-slate-900'
                    : 'border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      {plan.subscriptionName}
                    </h3>
                    {featured && <Badge tone="teal">Popular</Badge>}
                  </div>
                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="text-4xl font-extrabold text-slate-900 dark:text-white">
                      {money(effectivePrice, 0)}
                    </span>
                    <span className="text-sm text-slate-500">/ {plan.duration} days</span>
                  </div>
                  <ul className="mt-6 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                    {features.map((feat, fi) => (
                      <li
                        key={fi}
                        className={`flex items-center gap-2 ${!feat.enabled ? 'opacity-50 line-through' : ''}`}
                      >
                        {feat.enabled ? (
                          <Check className="h-4 w-4 shrink-0 text-teal-600" />
                        ) : (
                          <X className="h-4 w-4 shrink-0 text-slate-400" />
                        )}
                        <span>{feat.label}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link to="/register" className="mt-8 block">
                  <Button variant={featured ? 'primary' : 'secondary'} className="w-full" size="lg">
                    Get Started
                  </Button>
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* Testimonials */}
      {(data?.testimonials.length ?? 0) > 0 && (
        <section className="bg-white py-16 dark:bg-slate-900/50">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-center text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {strHeading(h.testimonial_title_start, 'What Our')}{' '}
              <span className="text-teal-600 dark:text-teal-400">
                {strHeading(h.testimonial_title_end, 'Customers Say')}
              </span>
            </h2>
            <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
              {data?.testimonials.map((t) => (
                <div
                  key={t.id}
                  className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-6 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex gap-1 text-amber-400">
                    {Array.from({ length: t.star }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    &ldquo;{t.text}&rdquo;
                  </p>
                  <div className="mt-4">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {t.client_name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{t.work_at}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Latest Blogs */}
      {(data?.blogs.length ?? 0) > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {strHeading(h.blog_title_start, 'Our Latest')}{' '}
              <span className="text-teal-600 dark:text-teal-400">
                {strHeading(h.blog_title_end, 'Blog Posts')}
              </span>
            </h2>
            <Link
              to="/blogs"
              className="text-sm font-semibold text-teal-600 hover:text-teal-700 dark:text-teal-400"
            >
              View All &rarr;
            </Link>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {data?.blogs.slice(0, 3).map((b) => (
              <Link
                key={b.id}
                to="/blogs/$slug"
                params={{ slug: b.slug }}
                className="group overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition-shadow hover:shadow-lg dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="aspect-video overflow-hidden bg-slate-100 dark:bg-slate-800">
                  <img
                    src={assetUrl(b.image) ?? ''}
                    alt={b.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="p-5">
                  <p className="text-xs text-slate-400">{b.created_at?.slice(0, 10)}</p>
                  <h3 className="mt-1.5 line-clamp-2 text-base font-bold text-slate-900 group-hover:text-teal-600 dark:text-white dark:group-hover:text-teal-400">
                    {b.title}
                  </h3>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </PublicLayout>
  );
}
