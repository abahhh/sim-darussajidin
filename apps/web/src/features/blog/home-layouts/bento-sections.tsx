import { ArrowRight, ArrowUpRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';

import type { InstitutionTerms } from '../site-terms';
import type { BlogPostListItem } from '../types';
import { Reveal } from './motion';
import { PpdbCountdownBadge, PpdbStepsStrip } from './ppdb-banner-extras';
import { CoverImage, PostMeta } from './shared';
import { blogHref, postHref, ppdbHref, type ThemeSurface } from './utils';

export function BentoSectionHeader({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <div className="inline-flex items-center rounded-full border border-primary/20 bg-primary/[0.06] px-3 py-1 text-[11px] font-semibold tracking-widest text-primary uppercase">
          {eyebrow}
        </div>
        <h2 className="mt-3 text-2xl font-bold tracking-tight text-balance text-foreground sm:text-3xl">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
            {subtitle}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

export function BentoSection({
  id,
  band,
  border,
  children,
}: {
  id?: string;
  band: string;
  border: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className={`scroll-mt-24 border-t ${border} ${band} py-12 md:py-16`}>
      <Reveal variant="classic">
        <div className="mx-auto max-w-6xl px-4">{children}</div>
      </Reveal>
    </section>
  );
}

export function BentoNewsAndCta({
  schoolSlug,
  schoolName,
  terms,
  featuredPost,
  secondaryPosts,
  ppdbOpen,
  ppdbPeriodEndDate,
  showPpdbStepsOnHome,
  newsBand,
  ctaBand,
  surface,
}: {
  schoolSlug: string;
  schoolName: string;
  terms: InstitutionTerms;
  featuredPost: BlogPostListItem | null;
  secondaryPosts: BlogPostListItem[];
  ppdbOpen?: boolean;
  ppdbPeriodEndDate?: string | null;
  showPpdbStepsOnHome?: boolean;
  newsBand: string;
  ctaBand: string;
  surface: ThemeSurface;
}) {
  return (
    <>
      <BentoSection id="berita" band={newsBand} border={surface.borderLight}>
        <BentoSectionHeader
          eyebrow="Publikasi"
          title="Berita Terbaru"
          action={
            <Button asChild variant="outline" size="sm" className="rounded-full px-4">
              <Link to={blogHref(schoolSlug)}>
                Semua berita
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          }
        />
        {featuredPost ? (
          <div className="mt-7 grid grid-cols-1 gap-4 lg:grid-cols-12">
            <article className="group flex flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-xs transition-all duration-200 hover:border-primary/40 hover:shadow-md lg:col-span-7">
              <Link to={postHref(schoolSlug, featuredPost.slug)} className="block">
                <CoverImage
                  src={featuredPost.coverImageUrl}
                  alt={featuredPost.title}
                  className="h-40 w-full sm:h-48"
                  imgClassName="transition-transform duration-300 group-hover:scale-105"
                />
              </Link>
              <div className="flex flex-1 flex-col justify-between gap-4 p-6">
                <div>
                  <PostMeta post={featuredPost} className="text-muted-foreground" />
                  <h3 className="mt-2.5 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                    <Link
                      to={postHref(schoolSlug, featuredPost.slug)}
                      className="hover:text-primary"
                    >
                      {featuredPost.title}
                    </Link>
                  </h3>
                  {featuredPost.excerpt && (
                    <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                      {featuredPost.excerpt}
                    </p>
                  )}
                </div>
                <Link
                  to={postHref(schoolSlug, featuredPost.slug)}
                  className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                >
                  Baca selengkapnya
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
            </article>
            <div className="flex flex-col gap-3 lg:col-span-5">
              {secondaryPosts.length > 0 ? (
                secondaryPosts.map((post) => (
                  <article
                    key={post.id}
                    className="group flex items-start gap-3 rounded-2xl border border-border bg-card p-3 shadow-xs transition-all duration-200 hover:border-primary/40 hover:shadow-md sm:gap-4 sm:p-4"
                  >
                    <Link
                      to={postHref(schoolSlug, post.slug)}
                      className="block size-20 shrink-0 overflow-hidden rounded-xl"
                    >
                      <CoverImage
                        src={post.coverImageUrl}
                        alt={post.title}
                        className="size-full"
                        imgClassName="transition-transform duration-300 group-hover:scale-105"
                      />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <PostMeta post={post} className="text-muted-foreground" />
                      <h3 className="mt-1 line-clamp-2 text-sm leading-snug font-bold text-foreground sm:text-base">
                        <Link to={postHref(schoolSlug, post.slug)} className="hover:text-primary">
                          {post.title}
                        </Link>
                      </h3>
                    </div>
                  </article>
                ))
              ) : (
                <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground">
                  Berita lainnya akan muncul di sini.
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-7 rounded-2xl border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground">
            Belum ada berita yang diterbitkan.
          </div>
        )}
      </BentoSection>

      {ppdbOpen && (
        <BentoSection band={ctaBand} border={surface.borderLight}>
          <div className="relative overflow-hidden rounded-3xl border border-white/12 bg-sidebar px-5 py-6 text-white sm:px-8 sm:py-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -bottom-24 size-80 rounded-full opacity-35 blur-3xl"
              style={{ background: 'var(--primary)' }}
            />
            <div className="relative z-10 space-y-6">
              <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
                <div className="max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 font-mono text-[11px] font-semibold tracking-widest text-sidebar-primary uppercase">
                      SPMB Dibuka
                    </div>
                    <PpdbCountdownBadge endDate={ppdbPeriodEndDate} tone="dark" />
                  </div>
                  <h2 className="mt-3 text-2xl font-bold tracking-tight text-balance sm:text-3xl">
                    Siap Bergabung dengan {schoolName}?
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-white/75 sm:text-base">
                    Pendaftaran {terms.student.toLowerCase()} baru dilakukan secara daring dengan
                    proses yang cepat dan transparan.
                  </p>
                </div>
                <Button asChild size="lg" className="h-11 shrink-0 rounded-full px-7 font-semibold">
                  <Link to={ppdbHref(schoolSlug)}>
                    Daftar SPMB Sekarang
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
              <PpdbStepsStrip show={showPpdbStepsOnHome !== false} tone="dark" />
            </div>
          </div>
        </BentoSection>
      )}
    </>
  );
}
