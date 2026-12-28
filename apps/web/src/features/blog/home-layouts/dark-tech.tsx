import { ArrowRight, ArrowUpRight, Terminal } from 'lucide-react';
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

const GRID_BG_STYLE = {
  backgroundImage:
    'radial-gradient(60% 50% at 50% 0%, color-mix(in srgb, var(--primary) 28%, transparent), transparent 70%), linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)',
  backgroundSize: '100% 100%, 48px 48px, 48px 48px',
};

const TECH_CARD =
  'rounded-2xl border border-zinc-800 bg-zinc-900/75 text-zinc-100 transition-colors duration-200 hover:border-primary/60';

export function DarkTechHomeLayout({ data, heroTitle, terms }: HomeLayoutProps) {
  const { school, website, stats, majors, latestPosts } = data;
  const highlights = website.highlights ?? [];
  const statItems = buildStats(data, terms);
  const leader = leaderTitle(website, terms);
  const heroSlides = resolveHeroSlides(website);

  return (
    <div className="bg-zinc-950 text-zinc-100">
      <div data-hero-screen className={`flex flex-col ${HERO_FULL_SCREEN_CLASS}`}>
        <section
          id="beranda"
          className="relative flex min-h-[420px] flex-1 items-center overflow-hidden border-b border-zinc-800/80 bg-zinc-950"
          style={GRID_BG_STYLE}
        >
          <div className="relative z-10 mx-auto grid w-full max-w-6xl gap-8 px-4 py-12 lg:grid-cols-12 lg:items-center lg:py-16">
            <div className="space-y-5 lg:col-span-6">
              <Reveal variant="snap" immediate delay={0}>
                <span className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/90 px-3.5 py-1 font-mono text-xs text-zinc-300">
                  <Terminal className="size-3.5 text-primary" aria-hidden="true" />
                  {stats.activeAcademicYear ? `TA ${stats.activeAcademicYear}` : school.name}
                </span>
                <h1 className="mt-4 text-[clamp(2rem,5vw,3.5rem)] leading-[1.06] font-bold tracking-tight text-balance text-white">
                  {heroTitle}
                </h1>
              </Reveal>
              {website.heroSubtitle && (
                <Reveal variant="snap" immediate delay={80}>
                  <p className="line-clamp-3 max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-base">
                    {website.heroSubtitle}
                  </p>
                </Reveal>
              )}
              <Reveal variant="snap" immediate delay={140} className="flex flex-wrap gap-3 pt-1">
                {data.ppdbOpen && (
                  <Button
                    asChild
                    size="lg"
                    className="h-11 rounded-lg bg-primary px-6 font-semibold text-primary-foreground shadow-[0_0_24px_color-mix(in_srgb,var(--primary)_45%,transparent)] hover:bg-primary/90"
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
                  className="h-11 rounded-lg border-zinc-700 bg-zinc-900 px-6 text-zinc-100 hover:bg-zinc-800 hover:text-white"
                >
                  <Link to={blogHref(school.slug)}>
                    Berita &amp; Info
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
                <HeroScrollCue className="rounded-lg border-zinc-800 bg-zinc-900/80 px-5 text-zinc-300 hover:bg-zinc-800" />
              </Reveal>
            </div>

            <div className="lg:col-span-6">
              <div className="relative aspect-[16/10] min-h-60 w-full overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl">
                {heroSlides.length > 0 ? (
                  <HeroImageSlideshow
                    slides={heroSlides}
                    alt={heroTitle}
                    variant="framed"
                    className="absolute inset-0"
                    imageClassName={HERO_MEDIA_MOTION_CLASS}
                  />
                ) : (
                  <div className="flex size-full items-center justify-center bg-linear-to-br from-primary/30 via-zinc-900 to-zinc-950 p-6 text-center">
                    <span className="font-mono text-xl font-bold text-white/90">{school.name}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {statItems.length > 0 && (
          <div className="border-b border-zinc-800/80 bg-zinc-900/50">
            <dl className="mx-auto grid max-w-6xl grid-cols-2 divide-x divide-zinc-800/80 lg:grid-cols-4">
              {statItems.map((s) => (
                <div key={s.key} className="px-4 py-4 text-center sm:py-5">
                  <dd className="font-mono text-2xl font-bold text-white tabular-nums sm:text-3xl">
                    <AnimatedCounter value={s.value} />
                  </dd>
                  <dt className="mt-1 text-xs tracking-wider text-zinc-400 uppercase">{s.label}</dt>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>

      {hasPrincipal(data) && (
        <section id="sambutan" className="scroll-mt-24 border-b border-zinc-800/80 py-12 sm:py-16">
          <Reveal variant="snap">
            <div className="mx-auto grid max-w-6xl gap-8 px-4 lg:grid-cols-12 lg:items-center">
              {website.principalPhotoUrl && (
                <div className="mx-auto w-full max-w-xs lg:col-span-4">
                  <div className="overflow-hidden rounded-2xl border border-zinc-800">
                    <PrincipalPhoto
                      url={website.principalPhotoUrl}
                      name={website.principalName || leader}
                      className="aspect-[4/5] w-full object-cover"
                    />
                  </div>
                </div>
              )}
              <div className={website.principalPhotoUrl ? 'lg:col-span-8' : 'lg:col-span-12'}>
                <span className="font-mono text-xs tracking-widest text-primary uppercase">
                  // Sambutan {leader}
                </span>
                <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
                  {website.principalName || leader}
                </h2>
                {website.principalMessage && (
                  <div className="mt-4 space-y-3 text-sm leading-relaxed text-zinc-400 sm:text-base">
                    <Paragraphs text={website.principalMessage} />
                  </div>
                )}
              </div>
            </div>
          </Reveal>
        </section>
      )}

      {(hasVisionMission(data) || highlights.length > 0) && (
        <section id="visi-misi" className="scroll-mt-24 border-b border-zinc-800/80 py-12 sm:py-16">
          <Reveal variant="snap">
            <div className="mx-auto max-w-6xl space-y-6 px-4">
              {hasVisionMission(data) && (
                <div className="grid gap-5 lg:grid-cols-12">
                  {website.vision && (
                    <div className="rounded-2xl border border-primary/40 bg-primary/10 p-6 sm:p-8 lg:col-span-5">
                      <span className="font-mono text-xs tracking-widest text-primary uppercase">
                        Visi
                      </span>
                      <blockquote className="mt-3 text-lg leading-relaxed font-semibold text-white sm:text-xl">
                        &ldquo;{website.vision}&rdquo;
                      </blockquote>
                    </div>
                  )}
                  {website.missions.length > 0 && (
                    <div className={`${TECH_CARD} p-6 sm:p-8 lg:col-span-7`}>
                      <span className="font-mono text-xs tracking-widest text-primary uppercase">
                        Misi
                      </span>
                      <ol className="mt-4 space-y-3">
                        {website.missions.map((m, idx) => (
                          <li key={idx} className="flex items-start gap-3 text-sm text-zinc-300">
                            <span className="mt-0.5 font-mono text-xs font-bold text-primary">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="leading-relaxed">{m}</span>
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
                    <div key={`${item.title}-${idx}`} className={`${TECH_CARD} p-5`}>
                      <span className="font-mono text-xs font-semibold text-primary">
                        0{idx + 1}
                      </span>
                      <h3 className="mt-2 text-base font-bold text-white">{item.title}</h3>
                      {item.description && (
                        <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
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
        <section id="program" className="scroll-mt-24 border-b border-zinc-800/80 py-12 sm:py-16">
          <Reveal variant="snap">
            <div className="mx-auto max-w-6xl px-4">
              <span className="font-mono text-xs tracking-widest text-primary uppercase">
                // Kompetensi &amp; Program
              </span>
              <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
                {website.programsTitle || terms.program}
              </h2>
              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {majors.map((m) => (
                  <article key={m.code} className={`${TECH_CARD} flex flex-col overflow-hidden`}>
                    <div className="relative h-44 overflow-hidden bg-zinc-900">
                      <CoverImage
                        src={m.imageUrl}
                        alt={m.name}
                        className="size-full object-cover"
                      />
                      <span className="absolute top-3 left-3 rounded-md border border-zinc-700 bg-zinc-950/85 px-2.5 py-0.5 font-mono text-xs font-semibold text-primary">
                        {m.code}
                      </span>
                    </div>
                    <div className="p-5">
                      <h3 className="text-lg font-bold text-white">{m.name}</h3>
                      {m.summary && (
                        <p className="mt-2 line-clamp-3 text-sm text-zinc-400">{m.summary}</p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </Reveal>
        </section>
      )}

      {latestPosts.length > 0 && (
        <section id="berita" className="scroll-mt-24 border-b border-zinc-800/80 py-12 sm:py-16">
          <Reveal variant="snap">
            <div className="mx-auto max-w-6xl px-4">
              <div className="mb-6 flex items-end justify-between gap-4">
                <div>
                  <span className="font-mono text-xs tracking-widest text-primary uppercase">
                    // Publikasi
                  </span>
                  <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
                    Berita &amp; Pengumuman
                  </h2>
                </div>
                <Link
                  to={blogHref(school.slug)}
                  className="inline-flex items-center gap-1 font-mono text-xs text-zinc-300 hover:text-white"
                >
                  Lihat semua
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {latestPosts.slice(0, 6).map((post) => (
                  <Link
                    key={post.id}
                    to={postHref(school.slug, post.slug)}
                    className={`${TECH_CARD} group flex flex-col overflow-hidden`}
                  >
                    <div className="h-44 overflow-hidden bg-zinc-900">
                      <CoverImage
                        src={post.coverImageUrl}
                        alt={post.title}
                        className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-5">
                      <PostMeta post={post} className="text-zinc-400" />
                      <h3 className="mt-2 line-clamp-2 text-base font-bold text-white group-hover:text-primary">
                        {post.title}
                      </h3>
                      {post.excerpt && (
                        <p className="mt-2 line-clamp-2 text-sm text-zinc-400">{post.excerpt}</p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </Reveal>
        </section>
      )}

      {data.ppdbOpen && (
        <section className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
          <div className="rounded-2xl border border-primary/40 bg-linear-to-r from-primary/20 via-zinc-900 to-zinc-950 p-8 text-center sm:p-12">
            <PpdbCountdownBadge endDate={data.ppdbPeriodEndDate} tone="dark" />
            <h2 className="text-2xl font-bold text-white sm:text-3xl">
              Bergabung di {school.name}
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-zinc-300 sm:text-base">
              Pendaftaran {terms.student} baru dibuka secara daring.
            </p>
            <PpdbStepsStrip show={website.showPpdbStepsOnHome !== false} tone="dark" />
            <Button asChild size="lg" className="mt-6 h-11 rounded-lg px-7 font-semibold">
              <Link to={ppdbHref(school.slug)}>
                Daftar Sekarang
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}
