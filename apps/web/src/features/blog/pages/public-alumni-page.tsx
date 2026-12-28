import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, LayoutGrid, List, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';

import { ErrorView } from '@/components/error-view';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { buildPublicPageJsonLd, usePageSeo } from '@/lib/seo';
import { siteBase, siteHome } from '@/lib/site-host';

import { getDefaultPublicWebsiteHome, getPublicWebsiteHome } from '../api';
import { PublicAlumniCollection, PublicAlumniPagination } from '../components/public-alumni-list';
import { PublicPageSkeleton } from '../components/public-page-skeleton';
import { PublicSiteShell } from '../components/public-site-shell';
import { normalizeImageUrl } from '../types';
import { useSiteSlug } from '../use-site-slug';

const FILTER_OPTIONS = ['ALL', 'WORKING', 'STUDYING', 'ENTREPRENEUR'] as const;
const FILTER_LABEL: Record<(typeof FILTER_OPTIONS)[number], string> = {
  ALL: 'Semua',
  WORKING: 'Bekerja',
  STUDYING: 'Kuliah',
  ENTREPRENEUR: 'Wirausaha',
};
const PAGE_SIZE = 12;

export function Component() {
  const schoolSlug = useSiteSlug() || undefined;
  const [search, setSearch] = useState('');
  const [activityFilter, setActivityFilter] = useState<(typeof FILTER_OPTIONS)[number]>('ALL');
  const [yearFilter, setYearFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [page, setPage] = useState(1);

  const { data, isLoading, error } = useQuery({
    queryKey: ['public-website-home', schoolSlug ?? '__default__'],
    queryFn: () => (schoolSlug ? getPublicWebsiteHome(schoolSlug) : getDefaultPublicWebsiteHome()),
  });

  const desc = data ? `Direktori dan sebaran lulusan alumni ${data.school.name}.` : undefined;
  const seoImg = data
    ? data.school.logoUrl ||
      (data.website.heroImageUrl ? normalizeImageUrl(data.website.heroImageUrl) : null)
    : null;

  usePageSeo({
    title: data ? `Direktori Alumni — ${data.school.name}` : 'Direktori Alumni',
    description: desc,
    imageUrl: seoImg,
    siteName: data?.school.name,
    themeColor: data?.school.primaryColor,
    jsonLd:
      data && desc
        ? buildPublicPageJsonLd({
            pageType: 'CollectionPage',
            name: 'Direktori Alumni',
            description: desc,
            schoolName: data.school.name,
            homePath: siteHome(data.school.slug),
            pagePath: `${siteBase(data.school.slug)}/alumni`,
          })
        : null,
  });

  const allAlumni = useMemo(() => {
    if (data?.website.showAlumniPublic === false) return [];
    return data?.publicAlumni ?? [];
  }, [data?.website.showAlumniPublic, data?.publicAlumni]);

  const years = useMemo(() => {
    const set = new Set<string>();
    for (const a of allAlumni) {
      if (a.graduationYear.trim()) set.add(a.graduationYear.trim());
    }
    return [...set].sort((a, b) => b.localeCompare(a));
  }, [allAlumni]);

  const counts = useMemo(() => {
    let working = 0;
    let studying = 0;
    let entrepreneur = 0;
    for (const a of allAlumni) {
      if (a.activity === 'WORKING') working++;
      else if (a.activity === 'STUDYING') studying++;
      else if (a.activity === 'ENTREPRENEUR') entrepreneur++;
    }
    return { total: allAlumni.length, working, studying, entrepreneur };
  }, [allAlumni]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allAlumni.filter((a) => {
      if (activityFilter !== 'ALL' && a.activity !== activityFilter) return false;
      if (yearFilter !== 'ALL' && a.graduationYear.trim() !== yearFilter) return false;
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.institution.toLowerCase().includes(q) ||
        a.position.toLowerCase().includes(q) ||
        a.graduationYear.toLowerCase().includes(q)
      );
    });
  }, [allAlumni, activityFilter, yearFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedItems = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage],
  );

  if (isLoading) return <PublicPageSkeleton variant="grid" />;
  if (error || !data) return <ErrorView code="404" fullScreen />;

  const isDisabled = data.website.showAlumniPublic === false;
  const pct = (n: number) => (counts.total > 0 ? Math.round((n / counts.total) * 100) : 0);
  const hasActiveFilter =
    activityFilter !== 'ALL' || yearFilter !== 'ALL' || search.trim().length > 0;

  const resetFilters = () => {
    setSearch('');
    setActivityFilter('ALL');
    setYearFilter('ALL');
    setPage(1);
  };

  const filterCount = (opt: (typeof FILTER_OPTIONS)[number]) => {
    if (opt === 'ALL') return counts.total;
    if (opt === 'WORKING') return counts.working;
    if (opt === 'STUDYING') return counts.studying;
    return counts.entrepreneur;
  };

  return (
    <PublicSiteShell
      schoolSlug={data.school.slug}
      schoolName={data.school.name}
      logoUrl={data.school.logoUrl}
      primaryColor={data.school.primaryColor}
      accentColor={data.school.accentColor}
      activeNav="alumni"
      website={data.website}
      majors={data.majors}
      activeAcademicYear={data.stats.activeAcademicYear}
      ppdbOpen={data.ppdbOpen}
    >
      <section className="border-b bg-muted/20 py-8 md:py-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="mb-1.5 text-[11px] font-semibold tracking-[0.14em] uppercase text-primary">
                Jejak &amp; Sebaran Lulusan
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Direktori &amp; Sebaran Alumni
              </h1>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Kiprah lulusan {data.school.name} di dunia kerja, perguruan tinggi, dan wirausaha.
              </p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link to={siteHome(data.school.slug)}>
                <ArrowLeft className="size-4" aria-hidden="true" />
                Kembali ke beranda
              </Link>
            </Button>
          </div>

          {!isDisabled && counts.total > 0 && (
            <dl className="grid grid-cols-2 gap-4 border-t border-border/60 pt-5 sm:grid-cols-4 sm:gap-6">
              <div>
                <dt className="text-xs text-muted-foreground">Alumni Tercatat</dt>
                <dd className="mt-0.5 text-xl font-bold tabular-nums text-foreground sm:text-2xl">
                  {counts.total}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Bekerja</dt>
                <dd className="mt-0.5 text-xl font-bold tabular-nums text-foreground sm:text-2xl">
                  {pct(counts.working)}%
                  <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                    ({counts.working})
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Melanjutkan Kuliah</dt>
                <dd className="mt-0.5 text-xl font-bold tabular-nums text-foreground sm:text-2xl">
                  {pct(counts.studying)}%
                  <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                    ({counts.studying})
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Wirausaha</dt>
                <dd className="mt-0.5 text-xl font-bold tabular-nums text-foreground sm:text-2xl">
                  {pct(counts.entrepreneur)}%
                  <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                    ({counts.entrepreneur})
                  </span>
                </dd>
              </div>
            </dl>
          )}
        </div>
      </section>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 md:py-10">
        {isDisabled ? (
          <div className="rounded-xl border border-dashed border-border/75 py-16 text-center text-sm text-muted-foreground">
            Direktori alumni publik saat ini tidak ditampilkan oleh sekolah.
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="-mx-4 flex items-center gap-1.5 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0 lg:pb-0">
                {FILTER_OPTIONS.map((opt) => {
                  const active = activityFilter === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        setActivityFilter(opt);
                        setPage(1);
                      }}
                      className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                        active
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-background text-muted-foreground hover:border-foreground/20 hover:text-foreground'
                      }`}
                    >
                      {FILTER_LABEL[opt]}{' '}
                      <span className="tabular-nums opacity-75">({filterCount(opt)})</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-initial">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Cari nama, instansi, profesi..."
                    className="pl-9"
                    aria-label="Cari alumni"
                  />
                </div>

                {years.length > 1 && (
                  <select
                    aria-label="Filter angkatan"
                    value={yearFilter}
                    onChange={(e) => {
                      setYearFilter(e.target.value);
                      setPage(1);
                    }}
                    className="h-9 rounded-md border border-input bg-background px-2.5 text-sm text-foreground focus:ring-2 focus:ring-ring focus:outline-none"
                  >
                    <option value="ALL">Semua Angkatan</option>
                    {years.map((yr) => (
                      <option key={yr} value={yr}>
                        Angkatan {yr}
                      </option>
                    ))}
                  </select>
                )}

                <div
                  className="inline-flex shrink-0 items-center rounded-md border border-border bg-background p-0.5"
                  role="group"
                  aria-label="Mode tampilan"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    aria-label="Tampilan kartu"
                    aria-pressed={viewMode === 'grid'}
                    title="Tampilan kartu"
                    className={`inline-flex size-8 items-center justify-center rounded-sm transition-colors ${
                      viewMode === 'grid'
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <LayoutGrid className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    aria-label="Tampilan daftar"
                    aria-pressed={viewMode === 'list'}
                    title="Tampilan daftar"
                    className={`inline-flex size-8 items-center justify-center rounded-sm transition-colors ${
                      viewMode === 'list'
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <List className="size-4" />
                  </button>
                </div>

                {hasActiveFilter && (
                  <Button type="button" variant="ghost" size="sm" onClick={resetFilters}>
                    <X className="size-3.5" />
                    Reset
                  </Button>
                )}
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border/75 py-16 text-center text-sm text-muted-foreground">
                <p>
                  {hasActiveFilter
                    ? 'Tidak ada data alumni yang sesuai dengan filter atau pencarian.'
                    : 'Belum ada data alumni yang dipublikasikan.'}
                </p>
                {hasActiveFilter && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="mt-3"
                    onClick={resetFilters}
                  >
                    Tampilkan semua alumni
                  </Button>
                )}
              </div>
            ) : (
              <>
                <PublicAlumniCollection items={paginatedItems} viewMode={viewMode} />
                <PublicAlumniPagination
                  page={safePage}
                  totalPages={totalPages}
                  totalItems={filtered.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={(next) => {
                    setPage(next);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              </>
            )}

            <p className="text-xs text-muted-foreground">
              Untuk menjaga privasi, direktori ini hanya menampilkan nama, angkatan, status
              aktivitas, dan instansi/profesi tanpa data kontak pribadi.
            </p>
          </>
        )}
      </main>
    </PublicSiteShell>
  );
}
