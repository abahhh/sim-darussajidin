import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';

import type { BlogPostListItem } from '../types';
import { Reveal } from './motion';
import { PpdbCountdownBadge, PpdbStepsStrip } from './ppdb-banner-extras';
import { CoverImage, GridPattern, PostMeta } from './shared';
import { blogHref, postHref, ppdbHref, type ThemeSurface } from './utils';

export function VocationalSectionHeading({
  index,
  eyebrow,
  title,
  dark = false,
}: {
  index: string;
  eyebrow: string;
  title: string;
  dark?: boolean;
}) {
  return (
    <div>
      <div
        className={`flex items-center gap-3 font-mono text-xs font-semibold tracking-widest uppercase ${
          dark ? 'text-sidebar-primary' : 'text-primary'
        }`}
      >
        <span>{index}</span>
        <span className={`h-px w-10 ${dark ? 'bg-white/30' : 'bg-border'}`} aria-hidden="true" />
        <span>{eyebrow}</span>
      </div>
      <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-balance uppercase sm:text-3xl">
        {title}
      </h2>
    </div>
  );
}

export function VocationalNewsAndCta({
  schoolSlug,
  newsIndex,
  latestPosts,
  ppdbOpen,
  ppdbPeriodEndDate,
  showPpdbStepsOnHome,
  newsBand,
  surface,
}: {
  schoolSlug: string;
  newsIndex: string;
  latestPosts: BlogPostListItem[];
  ppdbOpen?: boolean;
  ppdbPeriodEndDate?: string | null;
  showPpdbStepsOnHome?: boolean;
  newsBand: string;
  surface: ThemeSurface;
}) {
  const [featuredPost, ...otherPosts] = latestPosts;

  return (
    <>
      <section id="berita" className={`scroll-mt-24 border-t ${surface.borderLight} ${newsBand}`}>
        <Reveal variant="snap">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 md:py-12">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <VocationalSectionHeading
                index={newsIndex}
                eyebrow="Kabar Terkini"
                title="Berita & Kegiatan"
              />
              <Button
                asChild
                variant="outline"
                className="h-11 rounded-none bg-white font-semibold uppercase"
              >
                <Link to={blogHref(schoolSlug)}>
                  Semua berita
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
            {latestPosts.length === 0 ? (
              <p className="border border-dashed bg-white py-12 text-center text-sm text-muted-foreground">
                Belum ada berita yang dipublikasikan.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {featuredPost && (
                  <Link
                    to={postHref(schoolSlug, featuredPost.slug)}
                    className="group relative flex min-h-48 flex-col justify-end overflow-hidden bg-sidebar text-white"
                  >
                    <CoverImage
                      src={featuredPost.coverImageUrl}
                      alt=""
                      className="absolute inset-0 bg-transparent"
                      imgClassName="transition-transform duration-500 motion-safe:group-hover:scale-105"
                      fallback={<GridPattern className="text-white/[0.06]" />}
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-linear-to-t from-black/90 via-black/40 to-transparent"
                    />
                    <div className="relative flex flex-col gap-2 p-6">
                      <PostMeta
                        post={featuredPost}
                        className="text-white/80 [&>span:first-child]:text-sidebar-primary"
                      />
                      <h3 className="text-xl leading-snug font-bold group-hover:underline sm:text-2xl">
                        {featuredPost.title}
                      </h3>
                    </div>
                  </Link>
                )}
                <ul className="flex flex-col divide-y divide-border border border-foreground/15 bg-card">
                  {otherPosts.slice(0, 4).map((post) => (
                    <li key={post.id} className="px-5">
                      <Link
                        to={postHref(schoolSlug, post.slug)}
                        className="group flex items-start justify-between gap-4 py-4"
                      >
                        <div className="min-w-0">
                          <PostMeta
                            post={post}
                            className="text-muted-foreground [&>span:first-child]:text-primary"
                          />
                          <h3 className="mt-1 line-clamp-2 text-base font-semibold group-hover:text-primary group-hover:underline">
                            {post.title}
                          </h3>
                        </div>
                        <ArrowUpRight
                          className="size-5 shrink-0 text-muted-foreground transition-colors group-hover:text-primary"
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  ))}
                  {otherPosts.length === 0 && (
                    <li className="py-8 text-center text-sm text-muted-foreground">
                      Berita lain akan tampil di sini.
                    </li>
                  )}
                </ul>
              </div>
            )}
          </div>
        </Reveal>
      </section>

      {ppdbOpen && (
        <section
          className={`border-t ${surface.borderDark} bg-sidebar-primary text-sidebar-primary-foreground`}
        >
          <Reveal variant="snap">
            <div className="mx-auto max-w-6xl space-y-6 px-4 py-10">
              <div className="flex flex-col items-start justify-between gap-5 md:flex-row md:items-center">
                <div>
                  <PpdbCountdownBadge endDate={ppdbPeriodEndDate} tone="light" />
                  <h2 className="text-2xl font-extrabold tracking-tight uppercase sm:text-3xl">
                    SPMB Telah Dibuka
                  </h2>
                  <p className="mt-1 text-sm opacity-85 sm:text-base">
                    Daftar secara online, unggah berkas, dan pantau status seleksi dari mana saja.
                  </p>
                </div>
                <Button
                  asChild
                  size="lg"
                  className="h-12 w-full rounded-none bg-sidebar px-8 font-bold text-white uppercase hover:bg-sidebar/90 md:w-auto"
                >
                  <Link to={ppdbHref(schoolSlug)}>
                    Daftar Sekarang
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
              <PpdbStepsStrip show={showPpdbStepsOnHome !== false} tone="light" />
            </div>
          </Reveal>
        </section>
      )}
    </>
  );
}
