import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Send } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { submitContactMessage } from '@/features/cms/api';
import { PublicLayout } from '@/layouts/PublicLayout';
import { extractApiError } from '@/lib/api';
import { useSiteConfig } from '@/lib/siteConfig';

export function ContactPage() {
  const { headings } = useSiteConfig();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [message, setMessage] = useState('');
  const [sentMsg, setSentMsg] = useState<string | null>(null);

  const mut = useMutation({
    mutationFn: () =>
      submitContactMessage({
        name,
        phone,
        email,
        company_name: companyName || undefined,
        message,
      }),
    onSuccess: (res) => {
      setSentMsg(res.message);
      setName('');
      setPhone('');
      setEmail('');
      setCompanyName('');
      setMessage('');
    },
  });

  const contactTitle =
    typeof headings.contact_us_title === 'string' && headings.contact_us_title
      ? headings.contact_us_title
      : 'Contact Us';
  const contactDesc =
    typeof headings.contact_us_description === 'string' ? headings.contact_us_description : '';
  const contactBtn =
    typeof headings.contact_us_btn_text === 'string' && headings.contact_us_btn_text
      ? headings.contact_us_btn_text
      : 'Send Message';

  return (
    <PublicLayout>
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="space-y-4 lg:col-span-5">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {contactTitle}
          </h1>
          {contactDesc && (
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {contactDesc}
            </p>
          )}
        </div>

        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            mut.mutate();
          }}
          className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8 lg:col-span-7"
        >
          {sentMsg && <Alert variant="success">{sentMsg}</Alert>}
          {mut.isError && <Alert variant="error">{extractApiError(mut.error)}</Alert>}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Full Name" required value={name} onChange={(e) => setName(e.target.value)} />
            <Input label="Phone" required value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              label="Company / Pharmacy Name"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Message
            </label>
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <Button type="submit" size="lg" loading={mut.isPending}>
            <Send className="h-4 w-4" />
            {contactBtn}
          </Button>
        </form>
      </div>
    </PublicLayout>
  );
}
