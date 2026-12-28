import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import type { PublicAlumniItem } from '../types';

const ACTIVITY_LABEL: Record<PublicAlumniItem['activity'], string> = {
  WORKING: 'Bekerja',
  STUDYING: 'Kuliah',
  ENTREPRENEUR: 'Wirausaha',
  SEEKING: 'Mencari Kerja',
  OTHER: 'Lainnya',
};

function buildPageNumbers(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: Array<number | 'ellipsis'> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push('ellipsis');
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

export function PublicAlumniCollection({
  items,
  viewMode,
}: {
  items: PublicAlumniItem[];
  viewMode: 'grid' | 'list';
}) {
  if (viewMode === 'list') {
    return (
      <Card className="overflow-hidden py-0">
        <ul className="divide-y divide-border/75">
          {items.map((a) => (
            <li
              key={a.id}
              className="flex flex-col gap-2 px-4 py-3.5 transition-colors hover:bg-muted/30 sm:grid sm:grid-cols-12 sm:items-center sm:gap-4 sm:px-5"
            >
              <div className="min-w-0 sm:col-span-4">
                <div className="truncate text-sm font-semibold text-foreground">{a.name}</div>
                {a.graduationYear && (
                  <div className="text-xs tabular-nums text-muted-foreground">
                    Angkatan {a.graduationYear}
                  </div>
                )}
              </div>

              <div className="min-w-0 sm:col-span-6">
                {a.institution && (
                  <div className="truncate text-sm text-foreground">{a.institution}</div>
                )}
                {a.position && (
                  <div className="truncate text-xs text-muted-foreground">{a.position}</div>
                )}
              </div>

              <div className="sm:col-span-2 sm:text-right">
                <Badge variant="secondary" className="text-[11px] font-medium">
                  {ACTIVITY_LABEL[a.activity]}
                </Badge>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((a) => (
        <Card
          key={a.id}
          className="flex h-full flex-col py-0 transition-colors hover:border-foreground/25"
        >
          <CardContent className="flex flex-1 flex-col justify-between gap-4 p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="truncate text-sm font-semibold text-foreground sm:text-[15px]">
                  {a.name}
                </h2>
                {a.graduationYear && (
                  <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                    Angkatan {a.graduationYear}
                  </p>
                )}
              </div>
              <Badge variant="secondary" className="shrink-0 text-[11px] font-medium">
                {ACTIVITY_LABEL[a.activity]}
              </Badge>
            </div>

            {(a.institution || a.position) && (
              <div className="border-t border-border/60 pt-3">
                {a.institution && (
                  <p className="line-clamp-2 text-sm font-medium text-foreground">
                    {a.institution}
                  </p>
                )}
                {a.position && (
                  <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{a.position}</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function PublicAlumniPagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (next: number) => void;
}) {
  if (totalPages <= 1) return null;
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(totalItems, page * pageSize);
  const pages = buildPageNumbers(page, totalPages);

  return (
    <nav
      aria-label="Navigasi halaman alumni"
      className="flex flex-col items-center justify-between gap-3 border-t border-border/60 pt-5 sm:flex-row"
    >
      <p className="text-xs tabular-nums text-muted-foreground">
        Menampilkan <span className="font-medium text-foreground">{start}</span>–
        <span className="font-medium text-foreground">{end}</span> dari{' '}
        <span className="font-medium text-foreground">{totalItems}</span> alumni
      </p>

      <div className="flex items-center gap-1.5">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Halaman sebelumnya"
        >
          <ChevronLeft className="size-4" />
          <span className="hidden sm:inline">Sebelumnya</span>
        </Button>

        <span className="px-2 text-xs font-medium tabular-nums text-muted-foreground sm:hidden">
          {page} / {totalPages}
        </span>

        <div className="hidden items-center gap-1 sm:flex">
          {pages.map((entry, idx) =>
            entry === 'ellipsis' ? (
              <span key={`e-${idx}`} className="px-1.5 text-xs text-muted-foreground">
                …
              </span>
            ) : (
              <Button
                key={entry}
                type="button"
                size="sm"
                variant={entry === page ? 'default' : 'outline'}
                className="min-w-8 px-2.5 tabular-nums"
                onClick={() => onPageChange(entry)}
                aria-current={entry === page ? 'page' : undefined}
              >
                {entry}
              </Button>
            ),
          )}
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Halaman berikutnya"
        >
          <span className="hidden sm:inline">Berikutnya</span>
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </nav>
  );
}
