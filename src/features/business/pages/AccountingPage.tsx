import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, Trash2 } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { formatDateDMY } from '@/lib/format';
import {
  bizKeys,
  createAccountingCategory,
  createExpense,
  createIncome,
  deleteAccountingCategory,
  deleteExpense,
  deleteIncome,
  fetchAccountingCategories,
  fetchExpenses,
  fetchIncomes,
  fetchLossProfit,
} from '@/features/business/api';
import { AppShell, BUSINESS_NAV } from '@/layouts/AppShell';
import { extractApiError } from '@/lib/api';
import { useSiteConfig } from '@/lib/siteConfig';

type Tab = 'incomes' | 'expenses' | 'categories' | 'loss-profit';

export function AccountingPage({ initialTab = 'incomes' }: { initialTab?: Tab }) {
  const qc = useQueryClient();
  const { money } = useSiteConfig();
  const tab = initialTab;
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [entryModal, setEntryModal] = useState<'income' | 'expense' | null>(null);
  const [catId, setCatId] = useState<number | ''>('');
  const [ptId, setPtId] = useState<number | ''>('');
  const [amount, setAmount] = useState('');
  const [title, setTitle] = useState('');
  const [refNo, setRefNo] = useState('');
  const [entryDate, setEntryDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');

  const [catKind, setCatKind] = useState<'income' | 'expense'>('income');
  const [newCatName, setNewCatName] = useState('');

  const [fromDate, setFromDate] = useState('');
  const [lpSearch, setLpSearch] = useState('');
  const [toDate, setToDate] = useState('');

  const incQuery = useQuery({
    queryKey: bizKeys.incomes({ page: 1, search: '' }),
    queryFn: () => fetchIncomes({ page: 1, search: '' }),
    enabled: tab === 'incomes',
  });
  const expQuery = useQuery({
    queryKey: bizKeys.expenses({ page: 1, search: '' }),
    queryFn: () => fetchExpenses({ page: 1, search: '' }),
    enabled: tab === 'expenses',
  });
  const catQuery = useQuery({
    queryKey: bizKeys.accCategories(catKind),
    queryFn: () => fetchAccountingCategories(catKind),
    enabled: tab === 'categories',
  });
  const lpQuery = useQuery({
    queryKey: bizKeys.lossProfit({ from_date: fromDate, to_date: toDate }),
    queryFn: () => fetchLossProfit({ from_date: fromDate, to_date: toDate }),
    enabled: tab === 'loss-profit',
  });

  const saveEntryMut = useMutation({
    mutationFn: () => {
      if (entryModal === 'income') {
        return createIncome({
          income_category_id: Number(catId),
          payment_type_id: ptId ? Number(ptId) : null,
          amount: Number(amount),
          incomeFor: title,
          referenceNo: refNo || undefined,
        });
      }
      return createExpense({
        expense_category_id: Number(catId),
        payment_type_id: ptId ? Number(ptId) : null,
        amount: Number(amount),
        expanseFor: title,
        referenceNo: refNo || undefined,
      });
    },
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setEntryModal(null);
      qc.invalidateQueries({ queryKey: ['business', 'incomes'] });
      qc.invalidateQueries({ queryKey: ['business', 'expenses'] });
      qc.invalidateQueries({ queryKey: ['business', 'dashboard'] });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const addCatMut = useMutation({
    mutationFn: () => createAccountingCategory(catKind, { categoryName: newCatName }),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setNewCatName('');
      qc.invalidateQueries({ queryKey: bizKeys.accCategories(catKind) });
      qc.invalidateQueries({ queryKey: ['business', 'incomes'] });
      qc.invalidateQueries({ queryKey: ['business', 'expenses'] });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const openEntry = (kind: 'income' | 'expense') => {
    setEntryModal(kind);
    const cats = kind === 'income' ? incQuery.data?.categories : expQuery.data?.categories;
    setCatId(cats?.[0]?.id ?? '');
    setPtId('');
    setAmount('');
    setTitle('');
    setRefNo('');
  };

  return (
    <AppShell title="Income, Expense & Profit" navItems={BUSINESS_NAV}>
      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader
          title="Store Accounting"
          subtitle="Track operational incomes, expenses, categories, and sale profit/loss"
          actions={
            tab === 'incomes' ? (
              <Button onClick={() => openEntry('income')}>
                <Plus className="h-4 w-4" />
                Add Income
              </Button>
            ) : tab === 'expenses' ? (
              <Button onClick={() => openEntry('expense')}>
                <Plus className="h-4 w-4" />
                Add Expense
              </Button>
            ) : undefined
          }
        />

        {msg && <Alert variant="success">{msg}</Alert>}
        {err && <Alert variant="error">{err}</Alert>}

        {tab === 'incomes' && (() => {
          const allIncomes = incQuery.data?.data ?? [];
          const filteredIncomes = allIncomes.filter((r) => {
            const d = String(r.incomeDate ?? r.created_at ?? '').slice(0, 10);
            if (fromDate && d && d < fromDate) return false;
            if (toDate && d && d > toDate) return false;
            return true;
          });
          const totalFilteredIncome =
            fromDate || toDate
              ? filteredIncomes.reduce((s, r) => s + Number(r.amount ?? 0), 0)
              : incQuery.data?.total_amount ?? 0;
          return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-3.5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold text-slate-900 dark:text-white">Total Income</span>
                <Badge tone="emerald">{money(totalFilteredIncome)}</Badge>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <label className="font-semibold text-slate-500">From</label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
                <label className="font-semibold text-slate-500">To</label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
                {(fromDate || toDate) && (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setFromDate('');
                      setToDate('');
                    }}
                  >
                    Clear
                  </Button>
                )}
              </div>
            </div>
            <DataTable
              columns={[
                { header: 'Amount', cell: ({ row }) => money(Number(row.original.amount ?? 0)) },
                {
                  header: 'Category',
                  cell: ({ row }) =>
                    String((row.original.category as { categoryName?: string } | undefined)?.categoryName ?? '-'),
                },
                { header: 'Income For', cell: ({ row }) => String(row.original.incomeFor ?? '-') },
                {
                  header: 'Payment Type',
                  cell: ({ row }) =>
                    String((row.original.payment_type as { name?: string } | undefined)?.name ?? 'Cash'),
                },
                { header: 'Reference Number', cell: ({ row }) => String(row.original.referenceNo ?? '-') },
                { header: 'Income Date', cell: ({ row }) => formatDateDMY(String(row.original.incomeDate ?? '')) },
                {
                  header: 'Actions',
                  id: 'inc_actions',
                  cell: ({ row }) => (
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() =>
                        deleteIncome(Number(row.original.id)).then(() =>
                          qc.invalidateQueries({ queryKey: ['business', 'incomes'] }),
                        )
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  ),
                },
              ] as ColumnDef<Record<string, unknown>, unknown>[]}
              data={filteredIncomes}
              isLoading={incQuery.isLoading}
              emptyMessage="No incomes recorded yet."
            />
          </div>
          );
        })()}

        {tab === 'expenses' && (() => {
          const allExpenses = expQuery.data?.data ?? [];
          const filteredExpenses = allExpenses.filter((r) => {
            const d = String(r.expenseDate ?? r.created_at ?? '').slice(0, 10);
            if (fromDate && d && d < fromDate) return false;
            if (toDate && d && d > toDate) return false;
            return true;
          });
          const totalFilteredExpense =
            fromDate || toDate
              ? filteredExpenses.reduce((s, r) => s + Number(r.amount ?? 0), 0)
              : expQuery.data?.total_amount ?? 0;
          return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-3.5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold text-slate-900 dark:text-white">Total Expense</span>
                <Badge tone="rose">{money(totalFilteredExpense)}</Badge>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <label className="font-semibold text-slate-500">From</label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
                <label className="font-semibold text-slate-500">To</label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
                {(fromDate || toDate) && (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setFromDate('');
                      setToDate('');
                    }}
                  >
                    Clear
                  </Button>
                )}
              </div>
            </div>
            <DataTable
              columns={[
                { header: 'Amount', cell: ({ row }) => money(Number(row.original.amount ?? 0)) },
                {
                  header: 'Category',
                  cell: ({ row }) =>
                    String((row.original.category as { categoryName?: string } | undefined)?.categoryName ?? '-'),
                },
                { header: 'Expense For', cell: ({ row }) => String(row.original.expanseFor ?? '-') },
                {
                  header: 'Payment Type',
                  cell: ({ row }) =>
                    String((row.original.payment_type as { name?: string } | undefined)?.name ?? 'Cash'),
                },
                { header: 'Reference Number', cell: ({ row }) => String(row.original.referenceNo ?? '-') },
                { header: 'Expense Date', cell: ({ row }) => formatDateDMY(String(row.original.expenseDate ?? '')) },
                {
                  header: 'Actions',
                  id: 'exp_actions',
                  cell: ({ row }) => (
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() =>
                        deleteExpense(Number(row.original.id)).then(() =>
                          qc.invalidateQueries({ queryKey: ['business', 'expenses'] }),
                        )
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  ),
                },
              ] as ColumnDef<Record<string, unknown>, unknown>[]}
              data={filteredExpenses}
              isLoading={expQuery.isLoading}
              emptyMessage="No expenses recorded yet."
            />
          </div>
          );
        })()}

        {tab === 'categories' && (
          <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex gap-2">
              <Button size="sm" variant={catKind === 'income' ? 'primary' : 'secondary'} onClick={() => setCatKind('income')}>
                Income Categories
              </Button>
              <Button size="sm" variant={catKind === 'expense' ? 'primary' : 'secondary'} onClick={() => setCatKind('expense')}>
                Expense Categories
              </Button>
            </div>
            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                addCatMut.mutate();
              }}
              className="flex gap-2"
            >
              <input
                required
                placeholder={`New ${catKind} category...`}
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                className="h-10 flex-1 rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <Button type="submit" loading={addCatMut.isPending}>Add</Button>
            </form>
            <div className="space-y-2">
              {catQuery.data?.map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-xl border p-3 text-sm dark:border-slate-800">
                  <span className="font-semibold">{c.categoryName}</span>
                  <Button size="sm" variant="danger" onClick={() => deleteAccountingCategory(catKind, c.id).then(() => qc.invalidateQueries({ queryKey: bizKeys.accCategories(catKind) }))}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'loss-profit' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-3">
              <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900" />
              <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900" />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs uppercase text-slate-500">Total Profit</p>
                <p className="mt-1 text-2xl font-bold text-emerald-600">{money(lpQuery.data?.total_profit ?? 0)}</p>
              </div>
              <div className="rounded-2xl border bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs uppercase text-slate-500">Total Loss</p>
                <p className="mt-1 text-2xl font-bold text-rose-600">{money(lpQuery.data?.total_loss ?? 0)}</p>
              </div>
              <div className="rounded-2xl border bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs uppercase text-slate-500">Net</p>
                <p className="mt-1 text-2xl font-bold text-teal-600">{money(lpQuery.data?.net ?? 0)}</p>
              </div>
            </div>
            <DataTable
              columns={[
                {
                  id: 'sl',
                  header: 'SL.',
                  cell: ({ row }) => <span className="font-bold">{row.index + 1}</span>,
                },
                {
                  id: 'invoice',
                  header: 'Invoice',
                  cell: ({ row }) => (
                    <span className="font-bold">
                      {String(row.original.invoiceNumber ?? row.original.invoice_no ?? '—')}
                    </span>
                  ),
                },
                {
                  id: 'name',
                  header: 'Name',
                  cell: ({ row }) => (
                    <span>
                      {String(
                        (row.original.party as { name?: string } | undefined)?.name ??
                          row.original.party_name ??
                          'Walk-in Customer',
                      )}
                    </span>
                  ),
                },
                {
                  id: 'total',
                  header: 'Total',
                  cell: ({ row }) => (
                    <span>{money(Number(row.original.totalAmount ?? row.original.total ?? 0))}</span>
                  ),
                },
                {
                  id: 'loss_profit',
                  header: 'Loss/Profit',
                  cell: ({ row }) => {
                    const val = Number(row.original.lossProfit ?? row.original.profit ?? 0);
                    return (
                      <Badge tone={val >= 0 ? 'emerald' : 'rose'}>
                        {money(val)}
                      </Badge>
                    );
                  },
                },
                {
                  id: 'date',
                  header: 'Date',
                  cell: ({ row }) => (
                    <span>
                      {formatDateDMY(String(row.original.saleDate ?? row.original.created_at ?? ''))}
                    </span>
                  ),
                },
                {
                  id: 'status',
                  header: 'Status',
                  cell: ({ row }) => {
                    const val = Number(row.original.lossProfit ?? row.original.profit ?? 0);
                    return (
                      <Badge tone={val >= 0 ? 'emerald' : 'rose'}>
                        {val >= 0 ? 'Profit' : 'Loss'}
                      </Badge>
                    );
                  },
                },
              ]}
              data={
                ((lpQuery.data as { data?: Record<string, unknown>[] } | undefined)?.data ?? [])
              }
              isLoading={lpQuery.isLoading}
              search={lpSearch}
              onSearchChange={setLpSearch}
              searchPlaceholder="Search invoice or customer..."
              emptyMessage="No loss/profit records found."
            />
          </div>
        )}
      </div>

      <Modal
        open={Boolean(entryModal)}
        onClose={() => setEntryModal(null)}
        title={entryModal === 'income' ? 'Create Income' : 'Create Expense'}
        maxWidth="lg"
      >
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            saveEntryMut.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Amount" type="number" step="0.01" required placeholder="5000" value={amount} onChange={(e) => setAmount(e.target.value)} />
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Category</label>
              <select
                required
                value={catId}
                onChange={(e) => setCatId(Number(e.target.value))}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="">Select A Category</option>
                {(entryModal === 'income' ? incQuery.data?.categories : expQuery.data?.categories)?.map((c) => (
                  <option key={c.id} value={c.id}>{c.categoryName}</option>
                ))}
              </select>
            </div>
            <Input
              label={entryModal === 'income' ? 'Income For' : 'Expense For'}
              required
              placeholder={entryModal === 'income' ? 'Enter income for' : 'Enter expense for'}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Payment Type</label>
              <select
                value={ptId}
                onChange={(e) => setPtId(e.target.value ? Number(e.target.value) : '')}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="">Cash</option>
                {(entryModal === 'income' ? incQuery.data?.payment_types : expQuery.data?.payment_types)?.map((pt) => (
                  <option key={pt.id} value={pt.id}>{pt.name}</option>
                ))}
              </select>
            </div>
            <Input label="Reference Number" placeholder="Enter reference number" value={refNo} onChange={(e) => setRefNo(e.target.value)} />
            <Input
              label={entryModal === 'income' ? 'Income Date' : 'Expense Date'}
              type="date"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Note</label>
            <textarea
              rows={3}
              placeholder="Enter note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <div className="flex justify-center gap-3 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setAmount('');
                setTitle('');
                setRefNo('');
                setNote('');
                setCatId('');
              }}
              className="!border-rose-500 !text-rose-600 hover:!bg-rose-50"
            >
              Reset
            </Button>
            <Button type="submit" loading={saveEntryMut.isPending}>Save</Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
