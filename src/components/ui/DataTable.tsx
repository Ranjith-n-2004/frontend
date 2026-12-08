import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { DataState } from '../../types/fleet';
import { StateView } from './StateView';

export interface DataTableColumn<T> {
  key: string;
  label: string;
  sortable?: boolean;
  align?: 'left' | 'right';
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  rows: T[];
  columns: DataTableColumn<T>[];
  getRowKey: (row: T) => string;
  state: DataState;
  searchPlaceholder?: string;
  searchFilter?: (row: T, query: string) => boolean;
  filterBar?: React.ReactNode;
  pageSizeDefault?: number;
  emptyTitle: string;
  emptyDescription: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  errorMessage?: string | null;
  onRetry?: () => void;
  onConfigureBackend?: () => void;
  onRowClick?: (row: T) => void;
}

export function DataTable<T>({
  rows,
  columns,
  getRowKey,
  state,
  searchPlaceholder = 'Search records...',
  searchFilter,
  filterBar,
  pageSizeDefault = 10,
  emptyTitle,
  emptyDescription,
  emptyActionLabel,
  onEmptyAction,
  errorMessage,
  onRetry,
  onConfigureBackend,
  onRowClick,
}: DataTableProps<T>) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(pageSizeDefault);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rows;
    if (searchFilter) return rows.filter((row) => searchFilter(row, q));
    return rows.filter((row) => JSON.stringify(row).toLowerCase().includes(q));
  }, [rows, searchQuery, searchFilter]);

  const sortedRows = useMemo(() => {
    if (!sortKey) return filteredRows;
    const col = columns.find((c) => c.key === sortKey);
    if (!col || !col.sortValue) return filteredRows;
    const getter = col.sortValue;
    return [...filteredRows].sort((a, b) => {
      const av = getter(a);
      const bv = getter(b);
      if (av < bv) return sortDirection === 'asc' ? -1 : 1;
      if (av > bv) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredRows, columns, sortKey, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return sortedRows.slice(start, start + pageSize);
  }, [sortedRows, safePage, pageSize]);

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDirection('asc');
    }
    setPage(1);
  };

  return (
    <div className="flex flex-col gap-3">
      {(searchFilter || filterBar) && (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-lg p-3">
          <div className="relative flex-1 max-w-sm">
            <Search
              className="w-4 h-4 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="w-full pl-9 pr-3 py-1.5 text-sm rounded-md border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[#176B87]/30 focus:border-[#176B87]"
            />
          </div>
          {filterBar && <div className="flex flex-wrap items-center gap-2">{filterBar}</div>}
        </div>
      )}

      {state !== 'success' || rows.length === 0 ? (
        <StateView
          state={state === 'success' ? 'empty' : state}
          emptyTitle={emptyTitle}
          emptyDescription={emptyDescription}
          emptyActionLabel={emptyActionLabel}
          onEmptyAction={onEmptyAction}
          errorMessage={errorMessage}
          onRetry={onRetry}
          onConfigureBackend={onConfigureBackend}
        />
      ) : sortedRows.length === 0 ? (
        <StateView
          state="empty"
          emptyTitle="No matching records"
          emptyDescription="Adjust your search query or active filters to view available records."
          emptyActionLabel="Clear Search"
          onEmptyAction={() => {
            setSearchQuery('');
            setPage(1);
          }}
        />
      ) : (
        <div className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--border-color)] bg-[var(--bg-elevated)]">
                  {columns.map((col) => {
                    const isSorted = sortKey === col.key;
                    const ariaSort = col.sortable
                      ? isSorted
                        ? sortDirection === 'asc'
                          ? 'ascending'
                          : 'descending'
                        : 'none'
                      : undefined;
                    return (
                      <th
                        key={col.key}
                        scope="col"
                        aria-sort={ariaSort}
                        className={`px-4 py-2.5 text-[12px] sm:text-[13px] font-semibold text-[var(--text-secondary)] whitespace-nowrap ${
                          col.align === 'right' ? 'text-right' : 'text-left'
                        }`}
                      >
                        {col.sortable ? (
                          <button
                            type="button"
                            onClick={() => handleSort(col.key)}
                            className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] transition-colors"
                          >
                            <span>{col.label}</span>
                            {isSorted ? (
                              sortDirection === 'asc' ? (
                                <ArrowUp className="w-3.5 h-3.5 text-[#176B87]" aria-hidden="true" />
                              ) : (
                                <ArrowDown className="w-3.5 h-3.5 text-[#176B87]" aria-hidden="true" />
                              )
                            ) : (
                              <ArrowUpDown className="w-3.5 h-3.5 opacity-50" aria-hidden="true" />
                            )}
                          </button>
                        ) : (
                          col.label
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {paginatedRows.map((row) => (
                  <tr
                    key={getRowKey(row)}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={`h-11 text-[13px] sm:text-sm text-[var(--text-primary)] ${
                      onRowClick
                        ? 'cursor-pointer hover:bg-[var(--bg-elevated)]'
                        : 'hover:bg-[var(--bg-elevated)]'
                    } transition-colors`}
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-4 py-2.5 whitespace-nowrap ${
                          col.align === 'right' ? 'text-right tabular-nums' : ''
                        }`}
                      >
                        {col.render(row)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-t border-[var(--border-color)] bg-[var(--bg-elevated)] text-[13px] text-[var(--text-secondary)]">
            <div className="flex items-center gap-2 tabular-nums">
              <span>
                Showing {(safePage - 1) * pageSize + 1}–
                {Math.min(safePage * pageSize, sortedRows.length)} of {sortedRows.length}
              </span>
              <span aria-hidden="true">·</span>
              <label htmlFor="table-page-size" className="sr-only">
                Rows per page
              </label>
              <select
                id="table-page-size"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="px-2 py-1 rounded border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)]"
              >
                <option value={5}>5 / page</option>
                <option value={10}>10 / page</option>
                <option value={25}>25 / page</option>
                <option value={50}>50 / page</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                aria-label="Previous page"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)] disabled:opacity-40 hover:bg-[var(--bg-elevated)]"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Prev
              </button>
              <span className="px-2 tabular-nums">
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
                aria-label="Next page"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)] disabled:opacity-40 hover:bg-[var(--bg-elevated)]"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
