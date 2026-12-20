import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { Banknote, Download, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import {
  bizKeys,
  bulkUploadParties,
  collectDue,
  deleteParty,
  fetchDues,
  fetchParties,
  saveParty,
} from '@/features/business/api';
import type { StoreParty, StoreSale } from '@/features/business/types';
import { AppShell, BUSINESS_NAV } from '@/layouts/AppShell';
import { extractApiError } from '@/lib/api';
import { useSiteConfig } from '@/lib/siteConfig';

type Tab = 'parties' | 'customers' | 'suppliers' | 'dues';

export function PartiesDuesPage({ initialTab = 'parties' }: { initialTab?: Tab }) {
  const qc = useQueryClient();
  const { money } = useSiteConfig();
  const tab = initialTab;
  const [partyFilter, setPartyFilter] = useState<'all' | 'Customer' | 'Supplier'>('all');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Party Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StoreParty | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<'Retailer' | 'Dealer' | 'Wholesaler' | 'Supplier'>('Retailer');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [due, setDue] = useState('0');

  // Collect Due Modal
  const [collectTarget, setCollectTarget] = useState<{
    party?: StoreParty;
    walkIn?: StoreSale;
  } | null>(null);
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [payAmount, setPayAmount] = useState('');
  const [paymentTypeId, setPaymentTypeId] = useState<number | ''>('');

  // Bulk Upload
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkFile, setBulkFile] = useState<File | null>(null);

  const bulkMut = useMutation({
    mutationFn: () => bulkUploadParties(bulkFile!),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setBulkOpen(false);
      setBulkFile(null);
      qc.invalidateQueries({ queryKey: ['business', 'parties'] });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const downloadSampleCsv = () => {
    const sample = 'name,type,phone,email,address,due\nJohn Doe,Retailer,+15551234,john@example.com,123 Main St,0\nMedSupply Co,Supplier,+15559876,supply@example.com,45 Oak Ave,150\n';
    const blob = new Blob([sample], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'parties-sample.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const partiesQuery = useQuery({
    queryKey: bizKeys.parties({ page, search, type: partyFilter }),
    queryFn: () => fetchParties({ page, search, type: partyFilter }),
    enabled: tab !== 'dues',
  });

  const duesQuery = useQuery({
    queryKey: bizKeys.dues(search),
    queryFn: () => fetchDues(search),
    enabled: tab === 'dues',
  });

  const saveMut = useMutation({
    mutationFn: () =>
      saveParty(editing?.id ?? null, {
        name,
        type,
        phone: phone || null,
        email: email || null,
        address: address || null,
        ...(!editing ? { due: Number(due || 0) } : {}),
      }),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setModalOpen(false);
      qc.invalidateQueries({ queryKey: ['business', 'parties'] });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const delMut = useMutation({
    mutationFn: deleteParty,
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      qc.invalidateQueries({ queryKey: ['business', 'parties'] });
    },
  });

  const collectMut = useMutation({
    mutationFn: () =>
      collectDue({
        party_id: collectTarget?.party?.id ?? null,
        invoiceNumber: invoiceNumber || undefined,
        payment_type_id: paymentTypeId || duesQuery.data?.payment_types[0]?.id,
        payDueAmount: Number(payAmount),
      }),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setCollectTarget(null);
      qc.invalidateQueries({ queryKey: ['business', 'dues'] });
      qc.invalidateQueries({ queryKey: ['business', 'parties'] });
      qc.invalidateQueries({ queryKey: ['business', 'dashboard'] });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const partyCols = useMemo<ColumnDef<StoreParty, unknown>[]>(
    () => [
      {
        header: 'Name',
        cell: ({ row }) => <span>{row.original.name}</span>,
      },
      {
        header: 'Mobile No',
        cell: ({ row }) => <span>{row.original.phone || '-'}</span>,
      },
      {
        header: 'Type',
        cell: ({ row }) => (
          <Badge tone={row.original.type === 'Supplier' ? 'sky' : 'teal'}>
            {row.original.type}
          </Badge>
        ),
      },
      { header: 'Address', cell: ({ row }) => row.original.address || '—' },
      {
        header: 'Due Balance',
        cell: ({ row }) => (
          <Badge tone={row.original.due > 0 ? 'amber' : 'emerald'}>
            {money(row.original.due)}
          </Badge>
        ),
      },
      {
        header: 'Actions',
        id: 'party_actions',
        cell: ({ row }) => (
          <div className="flex gap-1.5">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setEditing(row.original);
                setName(row.original.name);
                setType(row.original.type as 'Retailer');
                setPhone(row.original.phone ?? '');
                setEmail(row.original.email ?? '');
                setAddress(row.original.address ?? '');
                setModalOpen(true);
              }}
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button size="sm" variant="danger" onClick={() => delMut.mutate(row.original.id)}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        ),
      },
    ],
    [money],
  );

  return (
    <AppShell title="Parties & Dues" navItems={BUSINESS_NAV}>
      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader
          title={
            tab === 'customers'
              ? 'Customers'
              : tab === 'suppliers'
              ? 'Vendors'
              : tab === 'dues'
              ? 'Pending Settlements'
              : 'Customers & Vendors'
          }
          actions={
            tab !== 'dues' && (
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={() => setBulkOpen(true)}>
                  <Upload className="h-4 w-4" />
                  Bulk Import
                </Button>
                <Button
                  onClick={() => {
                    setEditing(null);
                    setName('');
                    setType(tab === 'suppliers' ? 'Supplier' : 'Retailer');
                    setPhone('');
                    setEmail('');
                    setAddress('');
                    setDue('0');
                    setModalOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" />
                  {tab === 'suppliers' ? 'Add Vendor' : 'Add Customer'}
                </Button>
              </div>
            )
          }
        />

        {tab === 'parties' && (
          <div className="flex justify-end gap-1.5">
            {(['all', 'Customer', 'Supplier'] as const).map((f) => (
              <Button
                key={f}
                size="sm"
                variant={partyFilter === f ? 'primary' : 'secondary'}
                onClick={() => {
                  setPartyFilter(f);
                  setPage(1);
                }}
              >
                {f === 'all' ? 'All' : `${f}s`}
              </Button>
            ))}
          </div>
        )}

        {msg && <Alert variant="success">{msg}</Alert>}
        {err && <Alert variant="error">{err}</Alert>}

        {tab !== 'dues' ? (
          <DataTable
            columns={partyCols}
            data={
              tab === 'customers'
                ? (partiesQuery.data?.data ?? []).filter((p) => p.type !== 'Supplier')
                : tab === 'suppliers'
                ? (partiesQuery.data?.data ?? []).filter((p) => p.type === 'Supplier')
                : (partiesQuery.data?.data ?? [])
            }
            isLoading={partiesQuery.isLoading}
            search={search}
            onSearchChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            meta={partiesQuery.data?.meta}
            onPageChange={setPage}
          />
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs font-semibold uppercase text-slate-500">Customer Receivable</p>
                <p className="mt-2 text-2xl font-bold text-amber-600">
                  {money(duesQuery.data?.total_customer_due ?? 0)}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs font-semibold uppercase text-slate-500">Vendor Payable</p>
                <p className="mt-2 text-2xl font-bold text-rose-600">
                  {money(duesQuery.data?.total_supplier_due ?? 0)}
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Party Dues</h3>
              <DataTable
                columns={[
                  { header: 'Party Name', cell: ({ row }) => row.original.name },
                  {
                    header: 'Type',
                    cell: ({ row }) => (
                      <Badge tone={row.original.type === 'Supplier' ? 'sky' : 'teal'}>
                        {row.original.type}
                      </Badge>
                    ),
                  },
                  { header: 'Mobile No', cell: ({ row }) => row.original.phone || '-' },
                  {
                    header: 'Due Amount',
                    cell: ({ row }) => <span className="text-rose-600">{money(row.original.due)}</span>,
                  },
                  {
                    header: 'Actions',
                    id: 'party_due_actions',
                    cell: ({ row }) => {
                      const p = row.original;
                      return (
                        <Button
                          size="sm"
                          onClick={() => {
                            setCollectTarget({ party: p });
                            const firstInv =
                              p.type === 'Supplier'
                                ? p.purchases_dues?.[0]?.invoiceNumber
                                : p.sales_dues?.[0]?.invoiceNumber;
                            setInvoiceNumber(firstInv ?? '');
                            setPayAmount(String(p.due));
                            setPaymentTypeId(duesQuery.data?.payment_types[0]?.id ?? '');
                          }}
                        >
                          <Banknote className="h-3.5 w-3.5" />
                          {p.type === 'Supplier' ? 'Pay' : 'Collect'}
                        </Button>
                      );
                    },
                  },
                ]}
                data={duesQuery.data?.party_dues ?? []}
                isLoading={duesQuery.isLoading}
                emptyMessage="No party dues."
              />
            </div>

            <div className="space-y-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Walk-in Customer Dues</h3>
              <DataTable
                columns={[
                  { header: 'Invoice No', cell: ({ row }) => row.original.invoiceNumber },
                  { header: 'Total Amount', cell: ({ row }) => money(row.original.totalAmount) },
                  { header: 'Paid Amount', cell: ({ row }) => money(row.original.paidAmount) },
                  {
                    header: 'Due Amount',
                    cell: ({ row }) => <span className="text-rose-600">{money(row.original.dueAmount)}</span>,
                  },
                  {
                    header: 'Actions',
                    id: 'walkin_due_actions',
                    cell: ({ row }) => {
                      const s = row.original;
                      return (
                        <Button
                          size="sm"
                          onClick={() => {
                            setCollectTarget({ walkIn: s });
                            setInvoiceNumber(s.invoiceNumber);
                            setPayAmount(String(s.dueAmount));
                            setPaymentTypeId(duesQuery.data?.payment_types[0]?.id ?? '');
                          }}
                        >
                          <Banknote className="h-3.5 w-3.5" />
                          Collect
                        </Button>
                      );
                    },
                  },
                ]}
                data={duesQuery.data?.walk_in_dues ?? []}
                isLoading={duesQuery.isLoading}
                emptyMessage="No walk-in dues."
              />
            </div>
          </div>
        )}
      </div>

      {/* Party Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Party' : 'Add Customer / Supplier'}
      >
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            saveMut.mutate();
          }}
          className="space-y-4"
        >
          <Input label="Name" required value={name} onChange={(e) => setName(e.target.value)} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <select
              value={type}
              onChange={(e) => setType(e.target.value as 'Retailer')}
              className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="Retailer">Retailer (Customer)</option>
              <option value="Dealer">Dealer (Customer)</option>
              <option value="Wholesaler">Wholesaler (Customer)</option>
              <option value="Supplier">Supplier</option>
            </select>
            <Input label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label={type === 'Supplier' ? 'Email (Required for Vendor)' : 'Email'}
              type="email"
              required={type === 'Supplier'}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {!editing && (
              <Input label="Opening Due" type="number" step="0.01" value={due} onChange={(e) => setDue(e.target.value)} />
            )}
          </div>
          <Input label="Address" value={address} onChange={(e) => setAddress(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saveMut.isPending}>Save Party</Button>
          </div>
        </form>
      </Modal>

      {/* Collect Due Modal */}
      <Modal
        open={Boolean(collectTarget)}
        onClose={() => setCollectTarget(null)}
        title="Record Due Payment"
        subtitle={collectTarget?.party?.name ?? collectTarget?.walkIn?.invoiceNumber}
      >
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            collectMut.mutate();
          }}
          className="space-y-4"
        >
          <Input
            label="Invoice Number (Optional for Party Opening Balance)"
            value={invoiceNumber}
            onChange={(e) => setInvoiceNumber(e.target.value)}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Amount"
              type="number"
              step="0.01"
              required
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
            />
            <select
              value={paymentTypeId}
              onChange={(e) => setPaymentTypeId(Number(e.target.value))}
              className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
              {duesQuery.data?.payment_types.map((pt) => (
                <option key={pt.id} value={pt.id}>{pt.name}</option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setCollectTarget(null)}>Cancel</Button>
            <Button type="submit" loading={collectMut.isPending}>Record Payment</Button>
          </div>
        </form>
      </Modal>

      <Modal open={bulkOpen} onClose={() => setBulkOpen(false)} title="Bulk Import Parties (CSV / XLSX)">
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (bulkFile) bulkMut.mutate();
          }}
          className="space-y-4"
        >
          <div className="flex justify-end">
            <Button type="button" size="sm" variant="secondary" onClick={downloadSampleCsv}>
              <Download className="h-3.5 w-3.5" />
              Sample CSV
            </Button>
          </div>
          <input
            type="file"
            required
            accept=".csv,.xlsx,.xls"
            onChange={(e) => setBulkFile(e.target.files?.[0] ?? null)}
            className="block w-full text-sm text-slate-500 file:mr-4 file:rounded-xl file:border-0 file:bg-teal-50 file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-teal-700"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setBulkOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={!bulkFile} loading={bulkMut.isPending}>Import</Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
