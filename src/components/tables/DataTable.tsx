import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Columns3, Download, Search } from 'lucide-react';
import { EmptyState } from '../common/EmptyState';

export interface ColumnDef<T> {
  key: string;
  header: string;
  sortable?: boolean;
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
  align?: 'left' | 'right';
  defaultHidden?: boolean;
}

interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T>[];
  keyExtractor: (row: T) => string;
  searchPlaceholder?: string;
  searchFilter?: (row: T, query: string) => boolean;
  onRowClick?: (row: T) => void;
  pageSize?: number;
  emptyTitle?: string;
  emptyDescription?: string;
  toolbarExtra?: React.ReactNode;
  onExportCsv?: (visibleRows: T[]) => void;
  selectable?: boolean;
  selectedIds?: string[];
  onSelectionChange?: (ids: string[]) => void;
  loading?: boolean;
  enableColumnCustomization?: boolean;
  /** Optional server-side pagination & sorting hooks */
  serverSide?: {
    totalElements: number;
    page: number;
    pageSize: number;
    onPageChange: (nextPage: number) => void;
    onPageSizeChange?: (nextSize: number) => void;
    onSortChange?: (key: string, dir: 'asc' | 'desc') => void;
    onSearchChange?: (query: string) => void;
  };
}

const VIRTUAL_VIEWPORT_HEIGHT = 440;

export function DataTable<T>({
  data,
  columns,
  keyExtractor,
  searchPlaceholder = 'Search records...',
  searchFilter,
  onRowClick,
  pageSize: initialPageSize = 10,
  emptyTitle = 'No matching records',
  emptyDescription = 'Try adjusting your search or filter criteria.',
  toolbarExtra,
  onExportCsv,
  selectable = false,
  selectedIds = [],
  onSelectionChange,
  loading = false,
  enableColumnCustomization = true,
  serverSide,
}: DataTableProps<T>) {
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState<number>(serverSide?.pageSize ?? initialPageSize);
  const [virtualized, setVirtualized] = useState<boolean>(false);
  const [dense, setDense] = useState<boolean>(false);
  const [scrollTop, setScrollTop] = useState<number>(0);
  const [colMenuOpen, setColMenuOpen] = useState<boolean>(false);
  const [hiddenColumns, setHiddenColumns] = useState<string[]>(() =>
    columns.filter((c) => c.defaultHidden).map((c) => c.key)
  );
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const colMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!colMenuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (colMenuRef.current && !colMenuRef.current.contains(e.target as Node)) {
        setColMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [colMenuOpen]);

  const activeColumns = useMemo(() => {
    const visible = columns.filter((c) => !hiddenColumns.includes(c.key));
    return visible.length > 0 ? visible : columns.slice(0, 1);
  }, [columns, hiddenColumns]);

  const rowHeight = dense ? 36 : 46;

  const filtered = useMemo(() => {
    if (serverSide?.onSearchChange) return data;
    const q = query.trim().toLowerCase();
    if (!q || !searchFilter) return data;
    return data.filter((row) => searchFilter(row, q));
  }, [data, query, searchFilter, serverSide]);

  const sorted = useMemo(() => {
    if (serverSide?.onSortChange || !sortKey) return filtered;
    const col = columns.find((c) => c.key === sortKey);
    if (!col?.sortValue) return filtered;
    const copy = [...filtered];
    copy.sort((a, b) => {
      const av = col.sortValue!(a);
      const bv = col.sortValue!(b);
      if (av < bv) return sortDir === 'asc' ? -1 : 1;
      if (av > bv) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return copy;
  }, [filtered, sortKey, sortDir, columns, serverSide]);

  const effectivePageSize = serverSide?.pageSize ?? pageSize;
  const totalCount = serverSide ? serverSide.totalElements : sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / effectivePageSize));
  const safePage = serverSide ? serverSide.page : Math.min(page, totalPages - 1);

  const { visibleRows, topSpacerHeight, bottomSpacerHeight } = useMemo(() => {
    if (serverSide) {
      return { visibleRows: sorted, topSpacerHeight: 0, bottomSpacerHeight: 0 };
    }
    if (!virtualized) {
      return {
        visibleRows: sorted.slice(safePage * effectivePageSize, safePage * effectivePageSize + effectivePageSize),
        topSpacerHeight: 0,
        bottomSpacerHeight: 0,
      };
    }
    const overscan = 6;
    const startIdx = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
    const visibleCount = Math.ceil(VIRTUAL_VIEWPORT_HEIGHT / rowHeight) + overscan * 2;
    const endIdx = Math.min(sorted.length, startIdx + visibleCount);
    return {
      visibleRows: sorted.slice(startIdx, endIdx),
      topSpacerHeight: startIdx * rowHeight,
      bottomSpacerHeight: Math.max(0, (sorted.length - endIdx) * rowHeight),
    };
  }, [serverSide, virtualized, sorted, safePage, effectivePageSize, scrollTop, rowHeight]);

  const handleSort = (key: string) => {
    const nextDir: 'asc' | 'desc' = sortKey === key && sortDir === 'asc' ? 'desc' : 'asc';
    setSortKey(key);
    setSortDir(nextDir);
    serverSide?.onSortChange?.(key, nextDir);
  };

  const toggleColumnVisibility = (key: string) => {
    setHiddenColumns((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const visibleIds = visibleRows.map(keyExtractor);
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));

  const toggleAll = () => {
    if (!onSelectionChange) return;
    if (allVisibleSelected) {
      onSelectionChange(selectedIds.filter((id) => !visibleIds.includes(id)));
    } else {
      const merged = Array.from(new Set([...selectedIds, ...visibleIds]));
      onSelectionChange(merged);
    }
  };

  const toggleOne = (id: string) => {
    if (!onSelectionChange) return;
    if (selectedIds.includes(id)) {
      onSelectionChange(selectedIds.filter((x) => x !== id));
    } else {
      onSelectionChange([...selectedIds, id]);
    }
  };

  const showToolbar = Boolean(searchFilter || serverSide?.onSearchChange || toolbarExtra || onExportCsv || enableColumnCustomization);

  return (
    <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg overflow-hidden">
      {showToolbar && (
        <div className="px-4 py-3 border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-3">
          {searchFilter || serverSide?.onSearchChange ? (
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3 top-2.5 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  const val = e.target.value;
                  setQuery(val);
                  setPage(0);
                  serverSide?.onSearchChange?.(val);
                }}
                placeholder={searchPlaceholder}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface pl-9 pr-3 py-1.5 text-[13px] text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-brand-primary"
              />
            </div>
          ) : (
            <div />
          )}
          <div className="flex flex-wrap items-center gap-2">
            {toolbarExtra}
            {enableColumnCustomization && columns.length > 3 && (
              <div ref={colMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setColMenuOpen((o) => !o)}
                  aria-expanded={colMenuOpen}
                  aria-label="Customize visible table columns"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-xs font-medium text-light-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface whitespace-nowrap shrink-0"
                >
                  <Columns3 className="w-3.5 h-3.5" />
                  Columns
                  {hiddenColumns.length > 0 && (
                    <span className="font-mono text-[10px] text-brand-primary dark:text-dark-primary">
                      ({activeColumns.length}/{columns.length})
                    </span>
                  )}
                </button>
                {colMenuOpen && (
                  <div className="absolute right-0 mt-1.5 w-52 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-xl p-2 z-30 space-y-1">
                    <div className="flex items-center justify-between px-2 py-1 text-[11px] font-semibold text-light-on-surface-variant border-b border-light-outline-variant dark:border-dark-outline-variant">
                      <span>Visible Columns</span>
                      {hiddenColumns.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setHiddenColumns([])}
                          className="text-brand-primary dark:text-dark-primary hover:underline font-normal"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                    <div className="max-h-56 overflow-y-auto space-y-0.5 pt-1">
                      {columns.map((col) => {
                        const checked = !hiddenColumns.includes(col.key);
                        return (
                          <label
                            key={col.key}
                            className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high text-xs cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={checked && activeColumns.length <= 1}
                              onChange={() => toggleColumnVisibility(col.key)}
                              className="rounded border-light-outline-variant text-brand-primary"
                            />
                            <span className="truncate">{col.header}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
            <button
              type="button"
              onClick={() => setDense((d) => !d)}
              className="px-2.5 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-xs font-medium text-light-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface whitespace-nowrap shrink-0"
            >
              {dense ? 'Standard Rows' : 'Compact Rows'}
            </button>
            {onExportCsv && (
              <button
                type="button"
                onClick={() => onExportCsv(sorted)}
                disabled={sorted.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            )}
          </div>
        </div>
      )}

      {loading ? (
        <div className="p-4 space-y-2.5" aria-busy="true" aria-label="Loading table data">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="h-10 rounded bg-light-surface-container-low dark:bg-dark-surface-container-high animate-pulse"
            />
          ))}
        </div>
      ) : visibleRows.length === 0 ? (
        <div className="p-6">
          <EmptyState title={emptyTitle} description={emptyDescription} />
        </div>
      ) : (
        <div
          ref={scrollContainerRef}
          onScroll={virtualized ? (e) => setScrollTop(e.currentTarget.scrollTop) : undefined}
          style={virtualized ? { maxHeight: VIRTUAL_VIEWPORT_HEIGHT, overflowY: 'auto' } : undefined}
          className="overflow-x-auto"
        >
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 z-10 bg-light-surface-container-low dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant">
              <tr>
                {selectable && (
                  <th className="w-10 px-4 py-2.5">
                    <input
                      type="checkbox"
                      aria-label="Select all visible rows"
                      checked={allVisibleSelected}
                      onChange={toggleAll}
                      className="rounded border-light-outline-variant dark:border-dark-outline-variant text-brand-primary"
                    />
                  </th>
                )}
                {activeColumns.map((col) => (
                  <th
                    key={col.key}
                    aria-sort={
                      sortKey === col.key ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined
                    }
                    className={`px-4 py-2.5 text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap ${
                      col.align === 'right' ? 'text-right' : 'text-left'
                    }`}
                  >
                    {col.sortable && (col.sortValue || serverSide?.onSortChange) ? (
                      <button
                        type="button"
                        onClick={() => handleSort(col.key)}
                        className="inline-flex items-center gap-1 hover:text-light-on-surface dark:hover:text-dark-on-surface"
                      >
                        <span>{col.header}</span>
                        {sortKey === col.key &&
                          (sortDir === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />)}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant text-[13px]">
              {topSpacerHeight > 0 && (
                <tr aria-hidden="true">
                  <td colSpan={activeColumns.length + (selectable ? 1 : 0)} style={{ height: topSpacerHeight, padding: 0 }} />
                </tr>
              )}
              {visibleRows.map((row) => {
                const rowId = keyExtractor(row);
                const isSelected = selectable && selectedIds.includes(rowId);
                return (
                  <tr
                    key={rowId}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={`${
                      isSelected ? 'bg-light-primary-container/35 dark:bg-dark-primary-container/25' : ''
                    } ${
                      onRowClick
                        ? 'cursor-pointer hover:bg-light-surface-container-low/75 dark:hover:bg-dark-surface-container-high/60'
                        : 'hover:bg-light-surface-container-low/40 dark:hover:bg-dark-surface-container-high/30'
                    }`}
                  >
                    {selectable && (
                      <td className={`px-4 ${dense ? 'py-1.5' : 'py-2.5'}`} onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          aria-label={`Select row ${rowId}`}
                          checked={isSelected}
                          onChange={() => toggleOne(rowId)}
                          className="rounded border-light-outline-variant dark:border-dark-outline-variant text-brand-primary"
                        />
                      </td>
                    )}
                    {activeColumns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-4 ${dense ? 'py-1.5' : 'py-2.5'} text-light-on-surface dark:text-dark-on-surface ${
                          col.align === 'right' ? 'text-right' : 'text-left'
                        }`}
                      >
                        {col.render(row)}
                      </td>
                    ))}
                  </tr>
                );
              })}
              {bottomSpacerHeight > 0 && (
                <tr aria-hidden="true">
                  <td colSpan={activeColumns.length + (selectable ? 1 : 0)} style={{ height: bottomSpacerHeight, padding: 0 }} />
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <div className="px-4 py-2.5 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
        <div className="flex items-center gap-3">
          <span className="tabular-nums">
            {virtualized
              ? `Virtual scroll · ${totalCount.toLocaleString()} rows`
              : `Showing ${totalCount === 0 ? 0 : safePage * effectivePageSize + 1}–${Math.min((safePage + 1) * effectivePageSize, totalCount)} of ${totalCount.toLocaleString()}`}
            {selectable && selectedIds.length > 0 ? ` · ${selectedIds.length} selected` : ''}
          </span>
          <select
            aria-label="Rows per page or virtual scroll mode"
            value={virtualized ? 'VIRTUAL' : String(effectivePageSize)}
            onChange={(e) => {
              if (e.target.value === 'VIRTUAL' && !serverSide) {
                setVirtualized(true);
                setScrollTop(0);
              } else {
                const nextSize = Number(e.target.value);
                setVirtualized(false);
                setPageSize(nextSize);
                setPage(0);
                serverSide?.onPageSizeChange?.(nextSize);
              }
            }}
            className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2 py-0.5 text-xs"
          >
            <option value="10">10 / page</option>
            <option value="25">25 / page</option>
            <option value="50">50 / page</option>
            <option value="100">100 / page</option>
            {!serverSide && <option value="VIRTUAL">Virtual Scroll</option>}
          </select>
        </div>

        {!virtualized && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage === 0}
              onClick={() => {
                const next = Math.max(0, safePage - 1);
                if (serverSide) serverSide.onPageChange(next);
                else setPage(next);
              }}
              aria-label="Previous page"
              className="p-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant disabled:opacity-40 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 tabular-nums">
              Page {safePage + 1} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages - 1}
              onClick={() => {
                const next = Math.min(totalPages - 1, safePage + 1);
                if (serverSide) serverSide.onPageChange(next);
                else setPage(next);
              }}
              aria-label="Next page"
              className="p-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant disabled:opacity-40 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
