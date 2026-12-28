import { ArrowRight } from 'lucide-react';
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
  createBandPicker,
  hasPrincipal,
  hasVisionMission,
  HERO_FULL_SCREEN_CLASS,
  postHref,
  ppdbHref,
  THEME_SURFACES,
  type HomeLayoutProps,
} from './utils';

function Heading({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div>
      <div className="text-xs font-semibold tracking-widest text-primary uppercase">{kicker}</div>
      <h2 className="mt-2 text-3xl font-bold tracking-tight text-balance text-foreground sm:text-4xl">
        {title}
      </h2>
    </div>
  );
}

export function NatureHomeLayout({ data, heroTitle, terms }: HomeLayoutProps) {
  const { school, website, stats, majors, latestPosts } = data;
  const highlights = website.highlights ?? [];
  const statItems = buildStats(data, terms);
  const leader = leaderTitle(website, terms);
  const heroSlides = resolveHeroSlides(website);
  const surface = THEME_SURFACES.nature;
  const bands = createBandPicker(surface.light, surface.tinted, 'tinted');
  const principalBand = hasPrincipal(data) ? bands.next() : '';
  const visionBand = hasVisionMission(data) ? bands.next() : '';
  const highlightsBand = highlights.length > 0 ? bands.next() : '';
  const majorsBand = majors.length > 0 ? bands.next() : '';
  const newsBand = bands.next();
  const ppdbBand = data.ppdbOpen ? bands.next() : '';

  return (
    <div className="text-foreground">
      <div data-hero-screen className={`flex flex-col ${HERO_FULL_SCREEN_CLASS}`}>
        <section
          id="beranda"
          className="relative flex min-h-[380px] flex-1 items-end overflow-hidden bg-sidebar"
        >
          {heroSlides.length > 0 && (
            <HeroImageSlideshow
              slides={heroSlides}
              alt={heroTitle}
              variant="background"
              className="absolute inset-0 size-full"
              imageClassName={HERO_MEDIA_MOTION_CLASS}
              controlsClassName="top-4 right-4 sm:top-6 sm:right-6 sm:bottom-auto"
            />
          )}
          <div
            aria-hidden="true"
            className={
              heroSlides.length > 0
                ? 'pointer-events-none absolute inset-0 z-[2] bg-linear-to-t from-sidebar/55 via-transparent to-sidebar/15'
                : 'pointer-events-none absolute inset-0 z-[2] bg-linear-to-br from-primary via-sidebar to-slate-950'
            }
          />
          <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pt-14 pb-6 md:pt-16 md:pb-8">
            <div className="max-w-2xl rounded-2xl border border-primary/15 bg-[#f6f4ec]/95 p-4 text-foreground shadow-2xl backdrop-blur-sm sm:p-6">
              <Reveal variant="spring" immediate delay={0}>
                <h1 className="text-[clamp(1.875rem,6vw,3.1rem)] leading-[1.08] font-bold tracking-tight text-balance">
                  {heroTitle}
                </h1>
                {website.heroSubtitle && (
                  <p className="mt-3 line-clamp-2 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
                    {website.heroSubtitle}
                  </p>
                )}
              </Reveal>
              <Reveal variant="spring" immediate delay={120}>
                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                  {data.ppdbOpen ? (
                    <>
                      <Button
                        asChild
                        size="lg"
                        className="h-11 rounded-full bg-primary px-6 font-semibold text-primary-foreground hover:bg-primary/90"
                      >
                        <Link to={ppdbHref(school.slug)}>Daftar SPMB</Link>
                      </Button>
                      <Button
                        asChild
                        size="lg"
                        variant="outline"
                        className="h-11 rounded-full border-primary/30 bg-white/70 px-6 text-primary hover:bg-primary/10"
                      >
                        <Link to={blogHref(school.slug)}>
                          Berita {terms.unit}
                          <ArrowRight className="size-4" aria-hidden="true" />
                        </Link>
                      </Button>
                    </>
                  ) : (
                    <Button
                      asChild
                      size="lg"
                      className="h-11 rounded-full bg-primary px-6 font-semibold text-primary-foreground hover:bg-primary/90"
                    >
                      <Link to={blogHref(school.slug)}>
                        Berita {terms.unit}
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  )}
                  <HeroScrollCue
                    tone="light"
                    className="justify-center border-primary/30 bg-white/70 text-primary hover:bg-primary/10"
                  />
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {statItems.length > 0 && (
          <section
            aria-label={`Data ${terms.unit.toLowerCase()}`}
            className={`border-t ${surface.borderDark} bg-sidebar text-white`}
          >
            <dl className="mx-auto flex max-w-6xl flex-wrap justify-center gap-3 px-4 py-4 sm:justify-between">
              {statItems.map((item) => (
                <div
                  key={item.key}
                  className="flex min-w-36 flex-1 flex-col-reverse rounded-xl border border-white/15 bg-white/[0.06] px-5 py-3"
                >
                  <dt className="text-xs text-white/75">{item.label}</dt>
                  <dd className="text-2xl font-bold tabular-nums">
                    <AnimatedCounter value={item.value} />
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>

      <main className="flex w-full flex-1 flex-col">
        {hasPrincipal(data) && (
          <section
            id="sambutan"
            className={`w-full scroll-mt-24 border-t ${surface.borderLight} ${principalBand} py-10 md:py-12`}
          >
            <Reveal variant="spring">
              <div className="mx-auto max-w-6xl px-4">
                <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-12 md:gap-8">
                  <div className="mx-auto md:col-span-5">
                    <PrincipalPhoto
                      url={website.principalPhotoUrl}
                      name={website.principalName || leader}
                      className="aspect-4/5 w-40 rounded-2xl border-4 border-white shadow-lg sm:w-48 md:w-56"
                    />
                  </div>
                  <div className="flex flex-col gap-5 md:col-span-7">
                    <Heading
                      kicker={`Sambutan ${leader}`}
                      title={`Selamat datang di ${school.name}`}
                    />
                    {website.principalMessage && (
                      <Paragraphs
                        text={website.principalMessage}
                        className="leading-relaxed text-foreground/75"
                      />
                    )}
                    <div className="border-l-4 border-primary pl-4">
                      <div className="font-semibold">{website.principalName || leader}</div>
                      <div className="text-sm text-muted-foreground">{leader}</div>
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>
          </section>
        )}

        {hasVisionMission(data) && (
          <section
            id="visi-misi"
            className={`w-full scroll-mt-24 border-t ${surface.borderLight} ${visionBand} py-10 md:py-12`}
          >
            <Reveal variant="spring">
              <div className="mx-auto max-w-6xl px-4">
                <div className="rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5">
                  <Heading kicker="Akar & Tujuan" title={`Visi & Misi ${terms.unit}`} />
                  <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
                    {website.vision && (
                      <div className="flex flex-col gap-3 rounded-xl bg-primary/[0.07] p-4 sm:p-5">
                        <div className="text-xs font-semibold tracking-widest text-primary uppercase">
                          Visi
                        </div>
                        <p className="text-xl leading-relaxed font-medium text-pretty">
                          {website.vision}
                        </p>
                      </div>
                    )}
                    {website.missions.length > 0 && (
                      <ol className="flex flex-col gap-3">
                        {website.missions.map((m, idx) => (
                          <li key={idx} className="flex items-start gap-3">
                            <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/12 text-xs font-bold text-primary tabular-nums">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="min-w-0 leading-relaxed wrap-break-word text-foreground/75">
                              {m}
                            </span>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                </div>
              </div>
            </Reveal>
          </section>
        )}

        {highlights.length > 0 && (
          <section
            className={`w-full border-t ${surface.borderLight} ${highlightsBand} py-10 md:py-12`}
          >
            <Reveal variant="spring">
              <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4">
                <Heading kicker="Keunggulan" title="Tumbuh bersama alam & karakter" />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
                  {highlights.map((h, idx) => (
                    <div
                      key={`${h.title}-${idx}`}
                      className="flex items-start gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-xs transition-all duration-200 hover:border-primary/40 hover:shadow-md sm:flex-col sm:gap-2.5 sm:p-4"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/12 text-xs font-bold text-primary tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0 flex-1 space-y-1">
                        <h3 className="text-base font-bold">{h.title}</h3>
                        {h.description && (
                          <p className="text-sm leading-relaxed text-muted-foreground">
                            {h.description}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
          </section>
        )}

        {majors.length > 0 && (
          <section
            id="program"
            className={`w-full scroll-mt-24 border-t ${surface.borderLight} ${majorsBand} py-10 md:py-12`}
          >
            <Reveal variant="spring">
              <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4">
                <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                  <Heading kicker={`${majors.length} pilihan`} title={terms.program} />
                  <p className="max-w-md text-muted-foreground">{terms.programDescription}</p>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
                  {majors.map((major) => (
                    <article
                      key={major.code}
                      className="flex flex-row items-center gap-3 overflow-hidden rounded-2xl border border-border bg-card p-3 shadow-xs transition-all duration-200 hover:border-primary/40 hover:shadow-md sm:flex-col sm:items-stretch sm:gap-0 sm:p-0"
                    >
                      <CoverImage
                        src={major.imageUrl}
                        alt={major.name}
                        className="size-20 shrink-0 overflow-hidden rounded-lg sm:h-32 sm:w-full sm:rounded-none"
                        fallback={
                          <div className="flex size-full items-center justify-center bg-primary/12">
                            <span className="text-lg font-bold text-primary sm:text-xl">
                              {major.code}
                            </span>
                          </div>
                        }
                      />
                      <div className="flex min-w-0 flex-1 flex-col gap-1 sm:p-4">
                        <span className="w-fit rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                          {major.code}
                        </span>
                        <h3 className="text-base leading-snug font-bold">{major.name}</h3>
                        {major.summary && (
                          <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                            {major.summary}
                          </p>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </Reveal>
          </section>
        )}

        <section
          id="berita"
          className={`w-full scroll-mt-24 border-t ${surface.borderLight} ${newsBand} py-10 md:py-12`}
        >
          <Reveal variant="spring">
            <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <Heading kicker="Kabar Terbaru" title="Berita & Kegiatan" />
                <Link
                  to={blogHref(school.slug)}
                  className="inline-flex min-h-11 items-center gap-1.5 font-medium text-primary hover:underline"
                >
                  Semua berita
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
              {latestPosts.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-primary/20 py-12 text-center text-sm text-muted-foreground">
                  Belum ada berita yang dipublikasikan.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {latestPosts.slice(0, 4).map((post) => (
                    <article
                      key={post.id}
                      className="group flex gap-4 rounded-2xl border border-border bg-card p-3 shadow-xs transition-all duration-200 hover:border-primary/40 hover:shadow-md"
                    >
                      <CoverImage
                        src={post.coverImageUrl}
                        alt=""
                        className="size-20 shrink-0 overflow-hidden rounded-xl sm:size-28"
                        imgClassName="transition-transform duration-500 motion-safe:group-hover:scale-105"
                      />
                      <div className="flex min-w-0 flex-col justify-center gap-1.5 py-1 pr-1 sm:py-2 sm:pr-2">
                        <PostMeta post={post} className="text-primary" />
                        <h3 className="line-clamp-3 text-base leading-snug font-bold">
                          <Link
                            to={postHref(school.slug, post.slug)}
                            className="hover:text-primary hover:underline"
                          >
                            {post.title}
                          </Link>
                        </h3>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </Reveal>
        </section>

        {data.ppdbOpen && (
          <section className={`w-full border-t ${surface.borderLight} ${ppdbBand} py-10 md:py-12`}>
            <Reveal variant="spring">
              <div className="mx-auto max-w-6xl px-4">
                <div className="rounded-2xl bg-primary px-5 py-6 text-primary-foreground sm:px-8 sm:py-8">
                  <div className="flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
                    <div className="max-w-xl">
                      <PpdbCountdownBadge endDate={data.ppdbPeriodEndDate} tone="dark" />
                      <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                        SPMB {stats.activeAcademicYear ? `TA ${stats.activeAcademicYear}` : ''}{' '}
                        telah dibuka
                      </h2>
                      <p className="mt-2 opacity-85">
                        Daftar secara online, unggah berkas, dan pantau status seleksi dari mana
                        saja.
                      </p>
                    </div>
                    <Button
                      asChild
                      size="lg"
                      className="h-12 rounded-full bg-white px-6 text-primary hover:bg-white/90"
                    >
                      <Link to={ppdbHref(school.slug)}>
                        Daftar Sekarang
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                  <PpdbStepsStrip show={website.showPpdbStepsOnHome !== false} tone="dark" />
                </div>
              </div>
            </Reveal>
          </section>
        )}
      </main>
    </div>
  );
}
