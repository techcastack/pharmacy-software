import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  cmsKeys,
  fetchCmsLegal,
  fetchWebsiteSettings,
  updateCmsLegal,
  updateWebsiteSettings,
} from '@/features/cms/api';
import { extractApiError } from '@/lib/api';

const HEADING_FIELDS = [
  { key: 'slider_title', label: 'Hero Title' },
  { key: 'slider_description', label: 'Hero Description' },
  { key: 'slider_btn1', label: 'Hero Primary Button' },
  { key: 'slider_btn2', label: 'Hero Secondary Button' },
  { key: 'feature_title_start', label: 'Features Heading Start' },
  { key: 'feature_title_end', label: 'Features Heading Highlight' },
  { key: 'pricing_title', label: 'Pricing Section Title' },
  { key: 'about_title', label: 'About Section Title' },
  { key: 'about_desc_one', label: 'About Description' },
  { key: 'contact_us_title', label: 'Contact Section Title' },
  { key: 'contact_us_description', label: 'Contact Section Description' },
];

export function LegalHeadingsTab({
  mode,
  onSuccess,
  onError,
}: {
  mode: 'legal' | 'headings';
  onSuccess: (m: string) => void;
  onError: (e: string) => void;
}) {
  const qc = useQueryClient();

  // Legal
  const legalQuery = useQuery({
    queryKey: cmsKeys.legal,
    queryFn: fetchCmsLegal,
    enabled: mode === 'legal',
  });
  const [terms, setTerms] = useState('');
  const [privacy, setPrivacy] = useState('');

  useEffect(() => {
    if (legalQuery.data) {
      setTerms(legalQuery.data.term_condition);
      setPrivacy(legalQuery.data.privacy_policy);
    }
  }, [legalQuery.data]);

  const saveLegalMut = useMutation({
    mutationFn: updateCmsLegal,
    onSuccess: (res) => {
      onSuccess(res.message);
      qc.invalidateQueries({ queryKey: cmsKeys.legal });
    },
    onError: (e) => onError(extractApiError(e)),
  });

  // Headings
  const settingsQuery = useQuery({
    queryKey: cmsKeys.websiteSettings,
    queryFn: fetchWebsiteSettings,
    enabled: mode === 'headings',
  });
  const [headings, setHeadings] = useState<Record<string, string>>({});

  useEffect(() => {
    if (settingsQuery.data?.headings) {
      const next: Record<string, string> = {};
      for (const f of HEADING_FIELDS) {
        const val = settingsQuery.data.headings[f.key];
        next[f.key] = typeof val === 'string' ? val : '';
      }
      setHeadings(next);
    }
  }, [settingsQuery.data]);

  const saveHeadingsMut = useMutation({
    mutationFn: () => updateWebsiteSettings(headings),
    onSuccess: (res) => {
      onSuccess(res.message);
      qc.invalidateQueries({ queryKey: cmsKeys.websiteSettings });
      qc.invalidateQueries({ queryKey: cmsKeys.publicHome });
    },
    onError: (e) => onError(extractApiError(e)),
  });

  if (mode === 'legal') {
    return (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            saveLegalMut.mutate({ type: 'term-condition', description: terms });
          }}
          className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Terms &amp; Conditions (HTML / Text)
          </h3>
          <textarea
            rows={12}
            value={terms}
            onChange={(e) => setTerms(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white p-3 font-mono text-xs focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
          />
          <Button type="submit" loading={saveLegalMut.isPending}>
            Save Terms &amp; Conditions
          </Button>
        </form>

        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            saveLegalMut.mutate({ type: 'privacy-policy', description: privacy });
          }}
          className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Privacy Policy (HTML / Text)
          </h3>
          <textarea
            rows={12}
            value={privacy}
            onChange={(e) => setPrivacy(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white p-3 font-mono text-xs focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
          />
          <Button type="submit" loading={saveLegalMut.isPending}>
            Save Privacy Policy
          </Button>
        </form>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        saveHeadingsMut.mutate();
      }}
      className="max-w-3xl space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <h3 className="text-base font-bold text-slate-900 dark:text-white">
        Landing Page Copy &amp; Headings
      </h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {HEADING_FIELDS.map((field) => (
          <Input
            key={field.key}
            label={field.label}
            value={headings[field.key] ?? ''}
            onChange={(e) =>
              setHeadings((prev) => ({ ...prev, [field.key]: e.target.value }))
            }
          />
        ))}
      </div>
      <Button type="submit" loading={saveHeadingsMut.isPending}>
        Save Website Headings
      </Button>
    </form>
  );
}
