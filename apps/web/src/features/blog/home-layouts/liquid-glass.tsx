import { ArrowRight, ArrowUpRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';

import { HeroImageSlideshow } from '../components/hero-image-slideshow';
import { resolveHeroSlides } from '../components/hero-image-slideshow-utils';
import { leaderTitle } from '../site-terms';
import { AnimatedCounter, HERO_MEDIA_MOTION_CLASS, Reveal } from './motion';
import { PpdbCountdownBadge, PpdbStepsStrip } from './ppdb-banner-extras';
import { CoverImage, HeroScrollCue, Paragraphs, PostMeta, PrincipalPhoto } from './shared';
import {
  blogHref,
  buildStats,
  hasPrincipal,
  hasVisionMission,
  HERO_FULL_SCREEN_CLASS,
  postHref,
  ppdbHref,
  type HomeLayoutProps,
} from './utils';

const GLASS_CARD =
  'rounded-3xl border border-white/70 bg-white/70 shadow-[0_8px_32px_rgba(15,23,42,0.07)] backdrop-blur-xl transition-all duration-300 hover:bg-white/85 hover:shadow-[0_14px_40px_rgba(15,23,42,0.11)]';

const AMBIENT_HERO_STYLE = {
  background:
    'radial-gradient(60% 60% at 20% 20%, color-mix(in srgb, var(--primary) 65%, #38bdf8), transparent 70%), radial-gradient(50% 55% at 85% 80%, color-mix(in srgb, var(--sidebar-primary) 55%, #818cf8), transparent 72%), linear-gradient(135deg, #0f172a, #1e293b)',
};

export function LiquidGlassHomeLayout({ data, heroTitle, terms }: HomeLayoutProps) {
  const { school, website, stats, majors, latestPosts } = data;
  const highlights = website.highlights ?? [];
  const statItems = buildStats(data, terms);
  const leader = leaderTitle(website, terms);
  const heroSlides = resolveHeroSlides(website);

  return (
    <div className="relative overflow-x-clip text-foreground">
      <div data-hero-screen className={`flex flex-col ${HERO_FULL_SCREEN_CLASS}`}>
        <section
          id="beranda"
          className="relative flex min-h-[420px] flex-1 items-end overflow-hidden bg-slate-950 text-white"
          style={heroSlides.length === 0 ? AMBIENT_HERO_STYLE : undefined}
        >
          {heroSlides.length > 0 && (
            <>
              <HeroImageSlideshow
                slides={heroSlides}
                alt={heroTitle}
                variant="background"
                className="absolute inset-0 size-full"
                imageClassName={HERO_MEDIA_MOTION_CLASS}
                controlsClassName="top-4 right-4 sm:top-6 sm:right-6 sm:bottom-auto"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-[2] bg-linear-to-t from-slate-950/70 via-slate-950/25 to-slate-950/15"
              />
            </>
          )}

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-24 z-[2] size-80 rounded-full bg-primary/35 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -bottom-24 z-[2] size-80 rounded-full bg-sky-400/25 blur-3xl"
          />

          <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pt-16 pb-8 sm:pb-12">
            <div className="relative overflow-hidden rounded-[2rem] border border-white/30 bg-white/14 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.38)] backdrop-blur-2xl sm:p-8 lg:p-10">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-8 top-0 h-px bg-linear-to-r from-transparent via-white/75 to-transparent"
              />
              <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-2xl space-y-4">
                  <Reveal variant="spring" immediate delay={0}>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-3.5 py-1 text-xs font-medium text-white/95 backdrop-blur-md">
                      <Sparkles className="size-3.5" aria-hidden="true" />
                      {stats.activeAcademicYear ? `TA ${stats.activeAcademicYear}` : school.name}
                    </span>
                    <h1 className="mt-3 text-[clamp(2rem,5.5vw,3.75rem)] leading-[1.06] font-bold tracking-tight text-balance text-white">
                      {heroTitle}
                    </h1>
                  </Reveal>
                  {website.heroSubtitle && (
                    <Reveal variant="spring" immediate delay={90}>
                      <p className="line-clamp-2 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
                        {website.heroSubtitle}
                      </p>
                    </Reveal>
                  )}
                </div>

                <Reveal variant="spring" immediate delay={150} className="flex flex-wrap gap-3">
                  {data.ppdbOpen && (
                    <Button
                      asChild
                      size="lg"
                      className="h-12 rounded-full border border-white/40 bg-white px-7 font-semibold text-slate-950 shadow-lg hover:bg-white/90"
                    >
                      <Link to={ppdbHref(school.slug)}>
                        Daftar SPMB
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  )}
                  <Button
                    asChild
                    size="lg"
                    variant="outline"
                    className="h-12 rounded-full border-white/35 bg-white/15 px-6 font-medium text-white backdrop-blur-md hover:bg-white/25 hover:text-white"
                  >
                    <Link to={blogHref(school.slug)}>
                      Berita Terbaru
                      <ArrowUpRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                  <HeroScrollCue className="rounded-full border-white/30 bg-white/10 px-5 backdrop-blur-md hover:bg-white/20" />
                </Reveal>
              </div>
            </div>
          </div>
        </section>

        {statItems.length > 0 && (
          <section
            aria-label="Statistik"
            className="border-b border-white/60 bg-white/65 backdrop-blur-xl"
          >
            <dl className="mx-auto grid max-w-6xl grid-cols-2 divide-x divide-white/60 lg:grid-cols-4">
              {statItems.map((s) => (
                <div key={s.key} className="px-4 py-4 text-center sm:py-5">
                  <dd className="text-2xl font-bold tracking-tight text-foreground tabular-nums sm:text-3xl">
                    <AnimatedCounter value={s.value} />
                  </dd>
                  <dt className="mt-0.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    {s.label}
                  </dt>
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>

      {hasPrincipal(data) && (
        <section id="sambutan" className="scroll-mt-24 mx-auto max-w-6xl px-4 py-8 sm:py-12">
          <Reveal variant="spring">
            <div className={`${GLASS_CARD} grid gap-8 p-6 sm:p-8 lg:grid-cols-12 lg:items-center`}>
              {website.principalPhotoUrl && (
                <div className="mx-auto w-full max-w-xs lg:col-span-4">
                  <div className="overflow-hidden rounded-3xl border border-white/70 shadow-lg">
                    <PrincipalPhoto
                      url={website.principalPhotoUrl}
                      name={website.principalName || leader}
                      className="aspect-[4/5] w-full object-cover"
                    />
                  </div>
                </div>
              )}
              <div className={website.principalPhotoUrl ? 'lg:col-span-8' : 'lg:col-span-12'}>
                <span className="inline-flex rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                  Sambutan {leader}
                </span>
                <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
                  {website.principalName || leader}
                </h2>
                {website.principalMessage && (
                  <div className="mt-4 space-y-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                    <Paragraphs text={website.principalMessage} />
                  </div>
                )}
              </div>
            </div>
          </Reveal>
        </section>
      )}

      {(hasVisionMission(data) || highlights.length > 0) && (
        <section id="visi-misi" className="scroll-mt-24 mx-auto max-w-6xl px-4 py-8 sm:py-12">
          <Reveal variant="spring">
            <div className="space-y-6">
              {hasVisionMission(data) && (
                <div className="grid gap-5 lg:grid-cols-12">
                  {website.vision && (
                    <div className="rounded-3xl border border-white/30 bg-linear-to-br from-primary to-slate-900 p-6 text-white shadow-xl sm:p-8 lg:col-span-5">
                      <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase backdrop-blur-sm">
                        Visi {terms.unit}
                      </span>
                      <blockquote className="mt-4 text-lg leading-relaxed font-semibold sm:text-xl">
                        &ldquo;{website.vision}&rdquo;
                      </blockquote>
                    </div>
                  )}
                  {website.missions.length > 0 && (
                    <div className={`${GLASS_CARD} p-6 sm:p-8 lg:col-span-7`}>
                      <span className="inline-flex rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary uppercase">
                        Misi {terms.unit}
                      </span>
                      <ol className="mt-4 space-y-3">
                        {website.missions.map((m, idx) => (
                          <li key={idx} className="flex items-start gap-3 text-sm sm:text-base">
                            <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">
                              {idx + 1}
                            </span>
                            <span className="leading-relaxed text-muted-foreground">{m}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
              )}

              {highlights.length > 0 && (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {highlights.map((item, idx) => (
                    <div key={`${item.title}-${idx}`} className={`${GLASS_CARD} p-5`}>
                      <span className="inline-flex size-8 items-center justify-center rounded-2xl bg-primary/12 text-xs font-bold text-primary">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <h3 className="mt-3 text-base font-bold text-foreground">{item.title}</h3>
                      {item.description && (
                        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                          {item.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Reveal>
        </section>
      )}

      {majors.length > 0 && (
        <section id="program" className="scroll-mt-24 mx-auto max-w-6xl px-4 py-8 sm:py-12">
          <Reveal variant="spring">
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <span className="text-xs font-semibold tracking-wider text-primary uppercase">
                  Akademik
                </span>
                <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                  {website.programsTitle || terms.program}
                </h2>
              </div>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {majors.map((m) => (
                <article key={m.code} className={`${GLASS_CARD} flex flex-col overflow-hidden`}>
                  <div className="relative h-44 overflow-hidden bg-slate-200/70">
                    <CoverImage src={m.imageUrl} alt={m.name} className="size-full object-cover" />
                    <span className="absolute top-3 left-3 rounded-full border border-white/40 bg-slate-950/55 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
                      {m.code}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="text-lg font-bold text-foreground">{m.name}</h3>
                    {m.summary && (
                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                        {m.summary}
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </Reveal>
        </section>
      )}

      {latestPosts.length > 0 && (
        <section id="berita" className="scroll-mt-24 mx-auto max-w-6xl px-4 py-8 sm:py-12">
          <Reveal variant="spring">
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <span className="text-xs font-semibold tracking-wider text-primary uppercase">
                  Kabar Terbaru
                </span>
                <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                  Berita &amp; Pengumuman
                </h2>
              </div>
              <Link
                to={blogHref(school.slug)}
                className="inline-flex items-center gap-1 rounded-full border border-white/70 bg-white/70 px-4 py-2 text-xs font-semibold text-foreground backdrop-blur-md transition-colors hover:bg-white"
              >
                Semua berita
                <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {latestPosts.slice(0, 6).map((post) => (
                <Link
                  key={post.id}
                  to={postHref(school.slug, post.slug)}
                  className={`${GLASS_CARD} group flex flex-col overflow-hidden`}
                >
                  <div className="h-44 overflow-hidden bg-slate-200/70">
                    <CoverImage
                      src={post.coverImageUrl}
                      alt={post.title}
                      className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <PostMeta post={post} />
                    <h3 className="mt-2 line-clamp-2 text-base font-bold text-foreground group-hover:text-primary">
                      {post.title}
                    </h3>
                    {post.excerpt && (
                      <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                        {post.excerpt}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </Reveal>
        </section>
      )}

      {data.ppdbOpen && (
        <section className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
          <div className="relative overflow-hidden rounded-[2rem] border border-white/30 bg-linear-to-r from-primary via-slate-900 to-slate-950 p-8 text-center text-white shadow-2xl sm:p-12">
            <PpdbCountdownBadge endDate={data.ppdbPeriodEndDate} tone="dark" />
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Penerimaan {terms.student} Baru Dibuka
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-white/80 sm:text-base">
              Daftarkan diri Anda secara daring dengan proses cepat, transparan, dan terpantau.
            </p>
            <PpdbStepsStrip show={website.showPpdbStepsOnHome !== false} tone="dark" />
            <Button
              asChild
              size="lg"
              className="mt-6 h-12 rounded-full bg-white px-8 font-semibold text-slate-950 hover:bg-white/90"
            >
              <Link to={ppdbHref(school.slug)}>
                Daftar SPMB Online
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}
