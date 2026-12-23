import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type ColumnOrderState,
  type SortingState,
  type VisibilityState,
} from '@tanstack/react-table';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Columns,
  FileSpreadsheet,
  Filter,
  LayoutGrid,
  Maximize2,
  MoreVertical,
  Pin,
  Printer,
  RotateCcw,
  Search,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react';

export interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

interface DataTableProps<TData> {
  columns: ColumnDef<TData, unknown>[];
  data: TData[];
  isLoading?: boolean;
  search?: string;
  onSearchChange?: (val: string) => void;
  searchPlaceholder?: string;
  toolbarExtra?: ReactNode;
  meta?: PaginationMeta;
  onPageChange?: (page: number) => void;
  emptyMessage?: string;
}

function getColumnId<TData>(col: ColumnDef<TData, unknown>, idx: number): string {
  if (col.id) return col.id;
  if ('accessorKey' in col && col.accessorKey) return String(col.accessorKey);
  return `col_${idx}`;
}

function getColumnLabel<TData>(col: ColumnDef<TData, unknown>, id: string): string {
  if (typeof col.header === 'string' && col.header.trim()) return col.header;
  return id.replace(/_/g, ' ');
}

function extractRawValue<TData>(row: TData, col: ColumnDef<TData, unknown>, id: string): string {
  const rec = row as Record<string, unknown>;
  if ('accessorFn' in col && typeof col.accessorFn === 'function') {
    const v = col.accessorFn(row, 0);
    return v === null || v === undefined ? '' : String(v).trim();
  }
  if ('accessorKey' in col && col.accessorKey) {
    const keys = String(col.accessorKey).split('.');
    let cur: unknown = rec;
    for (const k of keys) {
      if (cur && typeof cur === 'object') cur = (cur as Record<string, unknown>)[k];
      else {
        cur = undefined;
        break;
      }
    }
    return cur === null || cur === undefined ? '' : String(cur).trim();
  }
  const direct = rec?.[id];
  if (direct !== undefined && direct !== null && typeof direct !== 'object') {
    return String(direct).trim();
  }
  return '';
}

export function DataTable<TData>({
  columns,
  data,
  isLoading = false,
  search,
  onSearchChange,
  searchPlaceholder = 'Search...',
  toolbarExtra,
  meta,
  onPageChange,
  emptyMessage = 'No records found.',
}: DataTableProps<TData>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [columnOrder, setColumnOrder] = useState<ColumnOrderState>([]);
  const [columnPins, setColumnPins] = useState<Record<string, 'left' | 'right'>>({});
  const [columnWidths, setColumnWidths] = useState<Record<string, number>>({});
  const [autosizedCols, setAutosizedCols] = useState<Record<string, boolean>>({});
  const [columnFilters, setColumnFilters] = useState<Record<string, string[]>>({});

  // Popover / menu states
  const [openFilterCol, setOpenFilterCol] = useState<{ colId: string; top: number; left: number } | null>(null);
  const [openMenuCol, setOpenMenuCol] = useState<{ colId: string; top: number; left: number } | null>(null);
  const [chooseColsOpen, setChooseColsOpen] = useState(false);
  const [filterSearch, setFilterSearch] = useState<Record<string, string>>({});
  const [colPickerSearch, setColPickerSearch] = useState('');

  // Drag reorder state
  const [draggedColId, setDraggedColId] = useState<string | null>(null);
  const [dragOverColId, setDragOverColId] = useState<string | null>(null);
  const [dropIndicator, setDropIndicator] = useState<'before' | 'after' | null>(null);
  const [clientPage, setClientPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedRows, setSelectedRows] = useState<Record<number, boolean>>({});

  const containerRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenFilterCol(null);
        setOpenMenuCol(null);
        setChooseColsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const normalizedCols = useMemo(() => {
    const hasSl = columns.some(
      (c) => typeof c.header === 'string' && c.header.trim().toLowerCase().replace('.', '') === 'sl',
    );
    const selectCol: ColumnDef<TData, unknown> = {
      id: '__select',
      header: () => (
        <input
          type="checkbox"
          checked={data.length > 0 && data.every((_, idx) => selectedRows[idx])}
          onChange={(e) => {
            const checked = e.target.checked;
            const next: Record<number, boolean> = {};
            if (checked) data.forEach((_, idx) => (next[idx] = true));
            setSelectedRows(next);
          }}
          className="h-3.5 w-3.5 rounded border-white/60 accent-teal-600 cursor-pointer"
          aria-label="Select all rows"
        />
      ),
      cell: ({ row }) => (
        <input
          type="checkbox"
          checked={Boolean(selectedRows[row.index])}
          onChange={(e) =>
            setSelectedRows((prev) => ({ ...prev, [row.index]: e.target.checked }))
          }
          className="h-3.5 w-3.5 rounded border-slate-300 accent-teal-600 cursor-pointer"
          aria-label="Select row"
        />
      ),
    };
    const slCol: ColumnDef<TData, unknown> = {
      id: '__sl',
      header: 'SL.',
      cell: ({ row }) => <span>{row.index + 1}</span>,
    };
    const baseCols = hasSl ? [selectCol, ...columns] : [selectCol, slCol, ...columns];
    return baseCols.map((c, idx) => {
      const id = getColumnId(c, idx);
      return {
        ...c,
        id,
        label: id === '__select' ? '' : getColumnLabel(c, id),
      };
    });
  }, [columns, data, selectedRows]);

  // Distinct values per column for the Excel-style filter popover
  const distinctValues = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const col of normalizedCols) {
      if (col.id === 'actions' || col.id.endsWith('_actions')) continue;
      const set = new Set<string>();
      for (const row of data) {
        const val = extractRawValue(row, col, col.id);
        if (val) set.add(val);
      }
      map[col.id] = Array.from(set).sort((a, b) => a.localeCompare(b));
    }
    return map;
  }, [normalizedCols, data]);

  // Apply per-column filters
  const filteredData = useMemo(() => {
    const activeKeys = Object.keys(columnFilters).filter(
      (k) => Array.isArray(columnFilters[k]) && columnFilters[k].length > 0,
    );
    if (activeKeys.length === 0) return data;
    return data.filter((row) => {
      for (const colId of activeKeys) {
        const allowed = columnFilters[colId];
        const col = normalizedCols.find((c) => c.id === colId);
        if (!col) continue;
        const val = extractRawValue(row, col, colId);
        if (!allowed.includes(val)) return false;
      }
      return true;
    });
  }, [data, columnFilters, normalizedCols]);

  const table = useReactTable({
    data: filteredData,
    columns: normalizedCols,
    state: {
      sorting,
      columnVisibility,
      columnOrder,
    },
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    onColumnOrderChange: setColumnOrder,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    manualPagination: true,
  });

  const visibleHeaders = table.getHeaderGroups()[0]?.headers ?? [];

  const getColNumericWidth = (colId: string) =>
    columnWidths[colId] ?? (colId === 'actions' || colId.endsWith('_actions') ? 110 : 150);

  const getPinnedStyle = (colId: string, isHeader: boolean) => {
    const pin = columnPins[colId];
    if (!pin) return { style: {}, className: '' };

    const visibleIds = visibleHeaders.map((h) => h.column.id);
    if (pin === 'left') {
      let offset = 0;
      for (const id of visibleIds) {
        if (id === colId) break;
        if (columnPins[id] === 'left') offset += getColNumericWidth(id);
      }
      return {
        style: {
          left: `${offset}px`,
          width: `${getColNumericWidth(colId)}px`,
          minWidth: `${getColNumericWidth(colId)}px`,
        },
        className: isHeader
          ? 'sticky z-30 bg-teal-600 shadow-[2px_0_6px_-2px_rgba(0,0,0,0.25)]'
          : 'sticky z-10 bg-white dark:bg-slate-900 shadow-[2px_0_6px_-2px_rgba(0,0,0,0.12)]',
      };
    }

    let offset = 0;
    for (let i = visibleIds.length - 1; i >= 0; i--) {
      const id = visibleIds[i];
      if (id === colId) break;
      if (columnPins[id] === 'right') offset += getColNumericWidth(id);
    }
    return {
      style: {
        right: `${offset}px`,
        width: `${getColNumericWidth(colId)}px`,
        minWidth: `${getColNumericWidth(colId)}px`,
      },
      className: isHeader
        ? 'sticky z-30 bg-teal-600 shadow-[-2px_0_6px_-2px_rgba(0,0,0,0.25)]'
        : 'sticky z-10 bg-white dark:bg-slate-900 shadow-[-2px_0_6px_-2px_rgba(0,0,0,0.12)]',
    };
  };

  const handlePin = (colId: string, pos: 'left' | 'right' | 'none') => {
    setColumnPins((prev) => {
      const next = { ...prev };
      if (pos === 'none') delete next[colId];
      else next[colId] = pos;
      return next;
    });
    setOpenMenuCol(null);
  };

  const handleResizeStart = (e: ReactMouseEvent, colId: string) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const thEl = e.currentTarget.parentElement as HTMLElement | null;
    const startWidth = columnWidths[colId] || thEl?.getBoundingClientRect().width || 140;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const onMove = (ev: MouseEvent) => {
      const nextW = Math.max(70, Math.round(startWidth + (ev.clientX - startX)));
      setColumnWidths((prev) => ({ ...prev, [colId]: nextW }));
    };
    const onUp = () => {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  };

  const activeFilterEntries = Object.entries(columnFilters).filter(
    ([, vals]) => vals && vals.length > 0,
  );

  return (
    <div
      ref={containerRef}
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Toolbar */}
      <div className="flex flex-col gap-3 border-b border-slate-200 p-3.5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {/* Choose Columns Popover */}
          <div className="relative">
            <button
              type="button"
              onClick={(e) => {
                if (chooseColsOpen) {
                  setChooseColsOpen(false);
                } else {
                  const rect = e.currentTarget.getBoundingClientRect();
                  (e.currentTarget as HTMLButtonElement).dataset.top = String(rect.bottom + 6);
                  (e.currentTarget as HTMLButtonElement).dataset.left = String(rect.left);
                  setChooseColsOpen(true);
                }
                setOpenFilterCol(null);
                setOpenMenuCol(null);
              }}
              className={`inline-flex h-9 items-center gap-2 rounded-xl border px-3 text-xs font-semibold transition cursor-pointer ${
                chooseColsOpen
                  ? 'border-teal-500 bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5 text-slate-500" />
              <span>Choose Columns</span>
            </button>

            {chooseColsOpen && (
              <div
                ref={(el) => {
                  if (!el) return;
                  const btn = el.previousElementSibling as HTMLElement | null;
                  if (btn) {
                    const rect = btn.getBoundingClientRect();
                    el.style.top = `${Math.min(rect.bottom + 6, window.innerHeight - 280)}px`;
                    el.style.left = `${Math.max(12, Math.min(rect.left, window.innerWidth - 268))}px`;
                  }
                }}
                className="fixed z-50 w-64 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
              >
                <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                  <span className="text-xs font-bold text-slate-800 dark:text-white">
                    Choose Columns
                  </span>
                  <button
                    type="button"
                    onClick={() => setColumnVisibility({})}
                    className="text-[11px] font-semibold text-teal-600 hover:underline cursor-pointer"
                  >
                    Show All
                  </button>
                </div>
                {normalizedCols.length > 5 && (
                  <input
                    type="text"
                    placeholder="Find column..."
                    value={colPickerSearch}
                    onChange={(e) => setColPickerSearch(e.target.value)}
                    className="mb-2 h-8 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800"
                  />
                )}
                <div className="max-h-56 space-y-1 overflow-y-auto pr-1">
                  {normalizedCols
                    .filter((c) =>
                      c.label.toLowerCase().includes(colPickerSearch.toLowerCase().trim()),
                    )
                    .map((col) => {
                      const isActions = col.id === 'actions' || col.id.endsWith('_actions');
                      const checked = isActions ? true : columnVisibility[col.id] !== false;
                      return (
                        <label
                          key={col.id}
                          className={`flex items-center justify-between rounded-lg px-2 py-1.5 text-xs ${
                            isActions
                              ? 'cursor-not-allowed opacity-60'
                              : 'cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          <span className="flex items-center gap-2 truncate">
                            <input
                              type="checkbox"
                              disabled={isActions}
                              checked={checked}
                              onChange={(e) =>
                                setColumnVisibility((prev) => ({
                                  ...prev,
                                  [col.id]: e.target.checked,
                                }))
                              }
                              className="rounded border-slate-300 text-teal-600"
                            />
                            <span className="truncate font-medium">{col.label}</span>
                          </span>
                          {isActions && (
                            <span className="text-[10px] font-semibold uppercase text-slate-400">
                              Fixed
                            </span>
                          )}
                        </label>
                      );
                    })}
                </div>
              </div>
            )}
          </div>

          {onSearchChange && (
            <div className="relative min-w-[160px] flex-1 sm:w-64 sm:flex-none">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search ?? ''}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/15 dark:border-slate-700/80 dark:bg-slate-950/60 dark:text-slate-100"
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {toolbarExtra}
          <button
            type="button"
            onClick={() => {
              const tbl = tableRef.current;
              if (!tbl) {
                window.print();
                return;
              }
              const ths = Array.from(tbl.querySelectorAll('thead th'));
              const validIndices = ths
                .map((th, idx) => ({ label: th.textContent?.trim() ?? '', idx }))
                .filter((x) => x.label && x.label.toLowerCase() !== 'actions');
              const headerHtml = validIndices
                .map((x) => `<th>${x.label.replace(/</g, '&lt;')}</th>`)
                .join('');
              const rows = Array.from(tbl.querySelectorAll('tbody tr'));
              const bodyHtml = rows
                .map((tr) => {
                  const tds = validIndices
                    .map((x) => {
                      const text = tr.children[x.idx]?.textContent?.trim() ?? '';
                      return `<td>${text.replace(/</g, '&lt;')}</td>`;
                    })
                    .join('');
                  return `<tr>${tds}</tr>`;
                })
                .join('');
              const win = window.open('', '_blank', 'width=960,height=700');
              if (!win) {
                window.print();
                return;
              }
              win.document.write(`<!doctype html><html><head><title>Print</title><style>body{font-family:sans-serif;padding:24px;color:#0f172a}table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #cbd5e1;padding:8px 10px;text-align:left;white-space:nowrap}th{background:#0d9488;color:#fff;font-weight:700;-webkit-print-color-adjust:exact;print-color-adjust:exact}tr:nth-child(even) td{background:#f8fafc}</style></head><body><table><thead><tr>${headerHtml}</tr></thead><tbody>${bodyHtml}</tbody></table></body></html>`);
              win.document.close();
              win.focus();
              win.print();
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            title="Print table"
          >
            <Printer className="h-3.5 w-3.5 text-slate-500" />
            <span>Print</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const tbl = tableRef.current;
              if (!tbl) return;
              const ths = Array.from(tbl.querySelectorAll('thead th'));
              const validIndices = ths
                .map((th, idx) => ({ label: th.textContent?.trim() ?? '', idx }))
                .filter((x) => x.label && x.label.toLowerCase() !== 'actions');
              const headerLine = validIndices.map((x) => `"${x.label.replace(/"/g, '""')}"`).join(',');
              const rows = Array.from(tbl.querySelectorAll('tbody tr'));
              const dataLines = rows.map((tr) =>
                validIndices
                  .map((x) => {
                    const text = tr.children[x.idx]?.textContent?.trim() ?? '';
                    return `"${text.replace(/"/g, '""')}"`;
                  })
                  .join(','),
              );
              const csv = '\uFEFF' + [headerLine, ...dataLines].join('\r\n');
              const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `export-${new Date().toISOString().slice(0, 10)}.csv`;
              a.click();
              URL.revokeObjectURL(url);
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-700 shadow-2xs transition hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-900/50 cursor-pointer"
            title="Export to Excel"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>Export Excel</span>
          </button>
        </div>
      </div>

      {/* Active Column Filter Bar */}
      {activeFilterEntries.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal-200 bg-teal-50/70 px-4 py-2 text-xs dark:border-teal-900 dark:bg-teal-950/30">
          <div className="flex flex-wrap items-center gap-1.5 text-teal-700 dark:text-teal-300">
            <Filter className="h-3.5 w-3.5 shrink-0" />
            <span className="font-semibold">
              Active column filter ({filteredData.length} result{filteredData.length === 1 ? '' : 's'}):
            </span>
            {activeFilterEntries.map(([colId, vals]) => {
              const label = normalizedCols.find((c) => c.id === colId)?.label ?? colId;
              return (
                <span
                  key={colId}
                  className="inline-flex items-center gap-1 rounded-md border border-teal-300 bg-white px-2 py-0.5 text-[11px] font-bold text-teal-700 dark:border-teal-800 dark:bg-slate-900 dark:text-teal-300"
                >
                  {label}: {vals.join(', ')}
                  <button
                    type="button"
                    onClick={() =>
                      setColumnFilters((prev) => {
                        const next = { ...prev };
                        delete next[colId];
                        return next;
                      })
                    }
                    className="ml-0.5 hover:text-rose-500 cursor-pointer"
                  >
                    ✕
                  </button>
                </span>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setColumnFilters({})}
            className="text-[11px] font-bold text-teal-700 hover:underline dark:text-teal-300 cursor-pointer"
          >
            Reset All Filters
          </button>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto [scrollbar-width:thin]">
        <table ref={tableRef} className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead className="sticky top-0 z-20 select-none">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr
                key={headerGroup.id}
                className="border-b-2 border-teal-700 bg-teal-600 text-white shadow-xs"
              >
                {headerGroup.headers.map((header, idx) => {
                  const colId = header.column.id;
                  const colDef = normalizedCols.find((c) => c.id === colId);
                  const isActions = colId === 'actions' || colId.endsWith('_actions');
                  const isLast = idx === headerGroup.headers.length - 1;
                  const sortDir = header.column.getIsSorted();
                  const colDistinct = distinctValues[colId] ?? [];
                  const activeVals = columnFilters[colId];
                  const isFiltered =
                    Boolean(activeVals && activeVals.length > 0 && activeVals.length < colDistinct.length);
                  const pinned = getPinnedStyle(colId, true);
                  const isPinned = Boolean(columnPins[colId]);

                  return (
                    <th
                      key={header.id}
                      draggable={!isActions}
                      onDragStart={() => setDraggedColId(colId)}
                      onDragOver={(e) => {
                        if (!draggedColId || draggedColId === colId) return;
                        e.preventDefault();
                        const rect = e.currentTarget.getBoundingClientRect();
                        setDragOverColId(colId);
                        setDropIndicator(e.clientX < rect.left + rect.width / 2 ? 'before' : 'after');
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (draggedColId && draggedColId !== colId) {
                          const currentOrder =
                            columnOrder.length > 0
                              ? columnOrder
                              : normalizedCols.map((c) => c.id);
                          const next = [...currentOrder];
                          const fromIdx = next.indexOf(draggedColId);
                          if (fromIdx !== -1) {
                            next.splice(fromIdx, 1);
                            const toIdx = next.indexOf(colId);
                            if (toIdx !== -1) {
                              next.splice(dropIndicator === 'after' ? toIdx + 1 : toIdx, 0, draggedColId);
                              setColumnOrder(next);
                            }
                          }
                        }
                        setDraggedColId(null);
                        setDragOverColId(null);
                        setDropIndicator(null);
                      }}
                      onDragEnd={() => {
                        setDraggedColId(null);
                        setDragOverColId(null);
                        setDropIndicator(null);
                      }}
                      style={{
                        width: isPinned || columnWidths[colId] ? `${getColNumericWidth(colId)}px` : undefined,
                        minWidth: isPinned || columnWidths[colId] ? `${getColNumericWidth(colId)}px` : undefined,
                        ...pinned.style,
                      }}
                      className={`px-3.5 py-3 text-[11.5px] font-extrabold uppercase tracking-wider text-white transition-colors ${
                        !isPinned ? 'relative' : ''
                      } ${!isLast ? 'border-r border-white/20' : ''} ${pinned.className} ${
                        autosizedCols[colId] ? 'w-auto whitespace-nowrap' : ''
                      } ${dragOverColId === colId && dropIndicator === 'before' ? 'border-l-4 border-l-amber-300' : ''} ${
                        dragOverColId === colId && dropIndicator === 'after' ? 'border-r-4 border-r-amber-300' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <button
                          type="button"
                          onClick={() => !isActions && header.column.toggleSorting()}
                          className={`flex items-center gap-1 text-left ${
                            isActions ? 'cursor-default' : 'cursor-pointer hover:opacity-85'
                          }`}
                        >
                          <span>
                            {header.isPlaceholder
                              ? null
                              : flexRender(header.column.columnDef.header, header.getContext())}
                          </span>
                          {columnPins[colId] && (
                            <Pin className="h-3 w-3 shrink-0 rotate-45 text-amber-300" />
                          )}
                          {sortDir === 'asc' && <ArrowUp className="h-3.5 w-3.5 shrink-0" />}
                          {sortDir === 'desc' && <ArrowDown className="h-3.5 w-3.5 shrink-0" />}
                        </button>

                        {!isActions && (
                          <div className="flex shrink-0 items-center gap-0.5">
                            {/* Per-Column Filter Popover */}
                            {colDistinct.length > 0 && (
                              <div className="relative">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const rect = e.currentTarget.getBoundingClientRect();
                                    setOpenFilterCol((prev) =>
                                      prev?.colId === colId
                                        ? null
                                        : {
                                            colId,
                                            top: rect.bottom + 6,
                                            left: Math.min(rect.left, window.innerWidth - 252),
                                          },
                                    );
                                    setOpenMenuCol(null);
                                  }}
                                  title={`Filter ${colDef?.label ?? colId}`}
                                  className={`rounded-md p-1 transition cursor-pointer ${
                                    isFiltered
                                      ? 'bg-white text-teal-700 shadow-xs'
                                      : 'text-white/80 hover:bg-white/15 hover:text-white'
                                  }`}
                                >
                                  <Filter className="h-3 w-3" />
                                </button>

                                {openFilterCol?.colId === colId && (
                                  <div
                                    style={{ top: openFilterCol.top, left: openFilterCol.left }}
                                    className="fixed z-50 w-60 rounded-xl border border-slate-200 bg-white p-2.5 text-left font-normal normal-case tracking-normal text-slate-800 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                                  >
                                    <div className="relative mb-2">
                                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                                      <input
                                        type="text"
                                        placeholder="Search..."
                                        value={filterSearch[colId] ?? ''}
                                        onChange={(e) =>
                                          setFilterSearch((prev) => ({
                                            ...prev,
                                            [colId]: e.target.value,
                                          }))
                                        }
                                        className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-2.5 text-xs focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800"
                                      />
                                    </div>
                                    <div className="mb-1 flex items-center justify-between border-b border-slate-100 px-1 py-1 text-xs dark:border-slate-800">
                                      <label className="flex cursor-pointer items-center gap-2 font-semibold">
                                        <input
                                          type="checkbox"
                                          checked={
                                            !activeVals ||
                                            (colDistinct.length > 0 &&
                                              colDistinct.every((v) => activeVals.includes(v)))
                                          }
                                          onChange={(e) =>
                                            setColumnFilters((prev) => ({
                                              ...prev,
                                              [colId]: e.target.checked ? [...colDistinct] : [],
                                            }))
                                          }
                                          className="rounded border-slate-300 text-teal-600"
                                        />
                                        <span>(Select All)</span>
                                      </label>
                                      {isFiltered && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setColumnFilters((prev) => {
                                              const next = { ...prev };
                                              delete next[colId];
                                              return next;
                                            })
                                          }
                                          className="text-[11px] font-bold text-teal-600 hover:underline cursor-pointer"
                                        >
                                          Reset
                                        </button>
                                      )}
                                    </div>
                                    <div className="max-h-44 space-y-0.5 overflow-y-auto pr-1">
                                      {colDistinct
                                        .filter((v) =>
                                          v
                                            .toLowerCase()
                                            .includes((filterSearch[colId] ?? '').toLowerCase().trim()),
                                        )
                                        .map((val) => {
                                          const checked = !activeVals || activeVals.includes(val);
                                          return (
                                            <label
                                              key={val}
                                              className="flex cursor-pointer items-center gap-2 rounded-md px-1 py-1 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                                            >
                                              <input
                                                type="checkbox"
                                                checked={checked}
                                                onChange={(e) => {
                                                  const current = activeVals ?? [...colDistinct];
                                                  const updated = e.target.checked
                                                    ? current.includes(val)
                                                      ? current
                                                      : [...current, val]
                                                    : current.filter((x) => x !== val);
                                                  setColumnFilters((prev) => ({
                                                    ...prev,
                                                    [colId]: updated,
                                                  }));
                                                }}
                                                className="rounded border-slate-300 text-teal-600"
                                              />
                                              <span className="truncate">{val}</span>
                                            </label>
                                          );
                                        })}
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* 3-Dots Column Menu */}
                            <div className="relative">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const rect = e.currentTarget.getBoundingClientRect();
                                  setOpenMenuCol((prev) =>
                                    prev?.colId === colId
                                      ? null
                                      : {
                                          colId,
                                          top: rect.bottom + 6,
                                          left: Math.max(8, Math.min(rect.right - 192, window.innerWidth - 200)),
                                        },
                                  );
                                  setOpenFilterCol(null);
                                }}
                                title="Column options"
                                className="rounded-md p-1 text-white/80 transition hover:bg-white/15 hover:text-white cursor-pointer"
                              >
                                <MoreVertical className="h-3 w-3" />
                              </button>

                              {openMenuCol?.colId === colId && (
                                <div
                                  style={{ top: openMenuCol.top, left: openMenuCol.left }}
                                  className="fixed z-50 w-48 rounded-xl border border-slate-200 bg-white p-1.5 text-left font-normal normal-case tracking-normal text-slate-800 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSorting([{ id: colId, desc: false }]);
                                      setOpenMenuCol(null);
                                    }}
                                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                  >
                                    <ArrowUp className="h-3.5 w-3.5 text-slate-400" />
                                    Sort Ascending
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSorting([{ id: colId, desc: true }]);
                                      setOpenMenuCol(null);
                                    }}
                                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                  >
                                    <ArrowDown className="h-3.5 w-3.5 text-slate-400" />
                                    Sort Descending
                                  </button>
                                  {sortDir && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSorting([]);
                                        setOpenMenuCol(null);
                                      }}
                                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-amber-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                    >
                                      <RotateCcw className="h-3.5 w-3.5" />
                                      Clear Sort
                                    </button>
                                  )}
                                  <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                                  <button
                                    type="button"
                                    onClick={() => handlePin(colId, 'left')}
                                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                  >
                                    <span className="flex items-center gap-2">
                                      <Pin className="h-3.5 w-3.5 text-slate-400" />
                                      Pin Left
                                    </span>
                                    {columnPins[colId] === 'left' && (
                                      <Check className="h-3 w-3 text-teal-600" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handlePin(colId, 'right')}
                                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                  >
                                    <span className="flex items-center gap-2">
                                      <Pin className="h-3.5 w-3.5 text-slate-400" />
                                      Pin Right
                                    </span>
                                    {columnPins[colId] === 'right' && (
                                      <Check className="h-3 w-3 text-teal-600" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handlePin(colId, 'none')}
                                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                  >
                                    <span>No Pin</span>
                                    {!columnPins[colId] && <Check className="h-3 w-3 text-teal-600" />}
                                  </button>
                                  <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setAutosizedCols((prev) => ({
                                        ...prev,
                                        [colId]: !prev[colId],
                                      }));
                                      setOpenMenuCol(null);
                                    }}
                                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                  >
                                    <Maximize2 className="h-3.5 w-3.5 text-slate-400" />
                                    Autosize Column
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const all: Record<string, boolean> = {};
                                      normalizedCols.forEach((c) => {
                                        all[c.id] = true;
                                      });
                                      setAutosizedCols(all);
                                      setOpenMenuCol(null);
                                    }}
                                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                  >
                                    <Columns className="h-3.5 w-3.5 text-slate-400" />
                                    Autosize All Columns
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      {!isActions && (
                        <div
                          onMouseDown={(e) => handleResizeStart(e, colId)}
                          onDoubleClick={() =>
                            setAutosizedCols((prev) => ({ ...prev, [colId]: !prev[colId] }))
                          }
                          title="Drag to resize"
                          className="absolute right-0 top-0 bottom-0 z-20 w-2 cursor-col-resize hover:bg-white/30"
                        />
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>

          <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  {visibleHeaders.map((h) => (
                    <td key={h.id} className="px-4 py-3.5">
                      <div className="h-4 w-full max-w-[140px] animate-pulse rounded-md bg-slate-200/80 dark:bg-slate-800" />
                    </td>
                  ))}
                </tr>
              ))
            ) : table.getRowModel().rows.length === 0 ? (
              <tr>
                <td
                  colSpan={Math.max(visibleHeaders.length, 1)}
                  className="px-4 py-12 text-center text-sm text-slate-500 dark:text-slate-400"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              (() => {
                const allRows = table.getRowModel().rows;
                const displayRows = meta
                  ? allRows
                  : allRows.slice((clientPage - 1) * pageSize, clientPage * pageSize);
                return displayRows.map((row) => (
                  <tr
                    key={row.id}
                    className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                  >
                    {row.getVisibleCells().map((cell) => {
                      const pinned = getPinnedStyle(cell.column.id, false);
                      return (
                        <td
                          key={cell.id}
                          style={pinned.style}
                          className={`border-r border-slate-200/80 px-4 py-3 text-[13px] font-semibold text-slate-900 last:border-r-0 dark:border-slate-800 dark:text-white ${pinned.className}`}
                        >
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      );
                    })}
                  </tr>
                ));
              })()
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer (Always visible with Rows per page = 10 default) */}
      {(() => {
        const totalCount = meta ? meta.total : filteredData.length;
        const effectiveSize = meta ? meta.per_page || pageSize : pageSize;
        const currentPage = meta ? meta.current_page : Math.min(clientPage, Math.max(1, Math.ceil(totalCount / effectiveSize)));
        const totalPages = meta ? Math.max(1, meta.last_page) : Math.max(1, Math.ceil(totalCount / effectiveSize));
        const goToPage = (p: number) => {
          const clamped = Math.max(1, Math.min(totalPages, p));
          if (meta && onPageChange) {
            onPageChange(clamped);
          } else {
            setClientPage(clamped);
          }
        };
        const startItem = totalCount === 0 ? 0 : (currentPage - 1) * effectiveSize + 1;
        const endItem = Math.min(currentPage * effectiveSize, totalCount);

        return (
          <div className="flex flex-col items-center justify-between gap-2.5 border-t border-slate-200 px-3 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 sm:flex-row sm:px-4">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start sm:gap-3">
              <span>
                {totalCount === 0 ? (
                  'No records'
                ) : (
                  <>
                    Showing <strong className="text-slate-800 dark:text-slate-200">{startItem}</strong> to{' '}
                    <strong className="text-slate-800 dark:text-slate-200">{endItem}</strong> of{' '}
                    <strong className="text-slate-800 dark:text-slate-200">{totalCount}</strong> records
                  </>
                )}
              </span>
              <div className="flex items-center gap-1.5 sm:border-l sm:border-slate-200 sm:pl-3 dark:sm:border-slate-700">
                <span>Rows per page:</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setClientPage(1);
                  }}
                  className="h-7 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                >
                  {[10, 20, 50, 100].map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {totalPages > 1 && (
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => goToPage(1)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 cursor-pointer"
                  title="First page"
                >
                  <ChevronsLeft className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => goToPage(currentPage - 1)}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 cursor-pointer"
                title="Previous page"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              {(() => {
                const pages: (number | string)[] =
                  totalPages <= 7
                    ? Array.from({ length: totalPages }, (_, i) => i + 1)
                    : currentPage <= 4
                    ? [1, 2, 3, 4, 5, '...', totalPages]
                    : currentPage >= totalPages - 3
                    ? [1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages]
                    : [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages];
                return pages.map((p, idx) =>
                  typeof p === 'number' ? (
                    <button
                      key={p}
                      type="button"
                      onClick={() => goToPage(p)}
                      className={`inline-flex h-7 min-w-[28px] items-center justify-center rounded-lg px-2 text-xs font-bold transition cursor-pointer ${
                        currentPage === p
                          ? 'bg-teal-600 text-white shadow-2xs'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {p}
                    </button>
                  ) : (
                    <span key={`e-${idx}`} className="px-1 text-slate-400">
                      ...
                    </span>
                  ),
                );
              })()}
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => goToPage(currentPage + 1)}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 cursor-pointer"
                title="Next page"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              {totalPages > 1 && (
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => goToPage(totalPages)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 cursor-pointer"
                  title="Last page"
                >
                  <ChevronsRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
}
