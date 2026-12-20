import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ExternalLink } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { BannersTab } from '@/features/cms/components/BannersTab';
import { BlogsTab } from '@/features/cms/components/BlogsTab';
import { FeaturesTab } from '@/features/cms/components/FeaturesTab';
import { InterfacesTab, MessagesTab } from '@/features/cms/components/InterfacesMessagesTab';
import { LegalHeadingsTab } from '@/features/cms/components/LegalHeadingsTab';
import { TestimonialsTab } from '@/features/cms/components/TestimonialsTab';
import { ADMIN_NAV, AppShell } from '@/layouts/AppShell';

type CmsTab =
  | 'features'
  | 'banners'
  | 'blogs'
  | 'testimonials'
  | 'interfaces'
  | 'messages'
  | 'legal'
  | 'headings';

export function CmsManagerPage({ initialTab = 'features' }: { initialTab?: CmsTab }) {
  const tab = initialTab;
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const handleSuccess = (m: string) => {
    setErr(null);
    setMsg(m);
  };

  const handleError = (e: string) => {
    setMsg(null);
    setErr(e);
  };

  return (
    <AppShell title="Landing & CMS" navItems={ADMIN_NAV}>
      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader
          title="Landing Page & CMS"
          subtitle="Manage public marketing content, blog posts, testimonials, and contact inbox"
          actions={
            <Link to="/">
              <Button variant="secondary" size="sm">
                <ExternalLink className="h-4 w-4" />
                View Live Landing Page
              </Button>
            </Link>
          }
        />

        {msg && <Alert variant="success">{msg}</Alert>}
        {err && <Alert variant="error">{err}</Alert>}

        {tab === 'features' && <FeaturesTab onSuccess={handleSuccess} onError={handleError} />}
        {tab === 'banners' && <BannersTab onSuccess={handleSuccess} onError={handleError} />}
        {tab === 'blogs' && <BlogsTab onSuccess={handleSuccess} onError={handleError} />}
        {tab === 'testimonials' && (
          <TestimonialsTab onSuccess={handleSuccess} onError={handleError} />
        )}
        {tab === 'interfaces' && <InterfacesTab onSuccess={handleSuccess} onError={handleError} />}
        {tab === 'messages' && <MessagesTab onSuccess={handleSuccess} onError={handleError} />}
        {(tab === 'legal' || tab === 'headings') && (
          <LegalHeadingsTab mode={tab} onSuccess={handleSuccess} onError={handleError} />
        )}
      </div>
    </AppShell>
  );
}
