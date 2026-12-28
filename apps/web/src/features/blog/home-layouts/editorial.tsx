import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router';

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

export function EditorialHomeLayout({ data, heroTitle, terms }: HomeLayoutProps) {
  const { school, website, stats, majors, latestPosts } = data;
  const highlights = website.highlights ?? [];
  const statItems = buildStats(data, terms);
  const leader = leaderTitle(website, terms);
  const heroSlides = resolveHeroSlides(website);

  return (
    <div className="bg-[#fcfcfb] text-zinc-950">
      <div data-hero-screen className={`flex flex-col ${HERO_FULL_SCREEN_CLASS}`}>
        <section id="beranda" className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8">
          <div className="grid gap-6 border-b border-zinc-200 pb-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <Reveal variant="editorial" immediate delay={0}>
                <p className="text-xs font-semibold tracking-[0.22em] text-zinc-500 uppercase">
                  {school.name}
                  {stats.activeAcademicYear ? ` — TA ${stats.activeAcademicYear}` : ''}
                </p>
                <h1 className="mt-3 font-serif text-[clamp(2.2rem,5.5vw,4.25rem)] leading-[1.03] font-semibold tracking-tight text-balance">
                  {heroTitle}
                </h1>
              </Reveal>
            </div>
            <div className="space-y-4 lg:col-span-4">
              <Reveal variant="editorial" immediate delay={100}>
                {website.heroSubtitle && (
                  <p className="line-clamp-3 text-sm leading-relaxed text-zinc-600">
                    {website.heroSubtitle}
                  </p>
                )}
                <div className="mt-4 flex flex-wrap items-center gap-4 text-sm font-medium">
                  {data.ppdbOpen && (
                    <Link
                      to={ppdbHref(school.slug)}
                      className="inline-flex h-10 items-center gap-2 bg-zinc-950 px-5 text-white transition-colors hover:bg-primary"
                    >
                      Daftar SPMB
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  )}
                  <Link
                    to={blogHref(school.slug)}
                    className="inline-flex h-10 items-center gap-1 border-b border-zinc-900 pb-0.5 hover:border-primary hover:text-primary"
                  >
                    Berita Terbaru
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </Link>
                  <HeroScrollCue tone="light" className="rounded-none" />
                </div>
              </Reveal>
            </div>
          </div>

          <div className="relative mt-6 min-h-60 flex-1 overflow-hidden bg-zinc-100 sm:min-h-72">
            {heroSlides.length > 0 ? (
              <HeroImageSlideshow
                slides={heroSlides}
                alt={heroTitle}
                variant="framed"
                className="absolute inset-0"
                imageClassName={HERO_MEDIA_MOTION_CLASS}
              />
            ) : (
              <div className="flex size-full items-center justify-center bg-zinc-900 text-white">
                <span className="font-serif text-2xl">{school.name}</span>
              </div>
            )}
          </div>
        </section>

        {statItems.length > 0 && (
          <section className="border-y border-zinc-200 bg-white">
            <dl className="mx-auto grid max-w-6xl grid-cols-2 divide-x divide-zinc-200 lg:grid-cols-4">
              {statItems.map((s) => (
                <div key={s.key} className="px-4 py-4 text-center sm:py-5">
                  <dd className="font-serif text-2xl font-semibold tabular-nums sm:text-3xl">
                    <AnimatedCounter value={s.value} />
                  </dd>
                  <dt className="mt-0.5 text-xs tracking-widest text-zinc-500 uppercase">
                    {s.label}
                  </dt>
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>

      {hasPrincipal(data) && (
        <section id="sambutan" className="scroll-mt-24 border-b border-zinc-200 py-14">
          <Reveal variant="editorial">
            <div className="mx-auto grid max-w-6xl gap-10 px-4 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <span className="text-xs font-semibold tracking-[0.2em] text-zinc-500 uppercase">
                  01 / Sambutan {leader}
                </span>
                <h2 className="mt-2 font-serif text-3xl font-semibold">
                  {website.principalName || leader}
                </h2>
                {website.principalPhotoUrl && (
                  <div className="mt-6 overflow-hidden border border-zinc-200">
                    <PrincipalPhoto
                      url={website.principalPhotoUrl}
                      name={website.principalName || leader}
                      className="aspect-[4/5] w-full object-cover"
                    />
                  </div>
                )}
              </div>
              <div className="space-y-4 text-base leading-relaxed text-zinc-700 lg:col-span-8 lg:pt-8">
                {website.principalMessage && <Paragraphs text={website.principalMessage} />}
              </div>
            </div>
          </Reveal>
        </section>
      )}

      {(hasVisionMission(data) || highlights.length > 0) && (
        <section id="visi-misi" className="scroll-mt-24 border-b border-zinc-200 bg-zinc-50 py-14">
          <Reveal variant="editorial">
            <div className="mx-auto max-w-6xl space-y-10 px-4">
              {hasVisionMission(data) && (
                <div className="grid gap-10 lg:grid-cols-12">
                  {website.vision && (
                    <div className="lg:col-span-5">
                      <span className="text-xs font-semibold tracking-[0.2em] text-zinc-500 uppercase">
                        02 / Visi
                      </span>
                      <blockquote className="mt-3 font-serif text-2xl leading-snug text-zinc-950">
                        &ldquo;{website.vision}&rdquo;
                      </blockquote>
                    </div>
                  )}
                  {website.missions.length > 0 && (
                    <div className="lg:col-span-7">
                      <span className="text-xs font-semibold tracking-[0.2em] text-zinc-500 uppercase">
                        Misi {terms.unit}
                      </span>
                      <ol className="mt-4 divide-y divide-zinc-200 border-t border-zinc-200">
                        {website.missions.map((m, idx) => (
                          <li key={idx} className="flex gap-4 py-3.5 text-sm text-zinc-700">
                            <span className="font-mono text-xs text-zinc-400">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span>{m}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
              )}

              {highlights.length > 0 && (
                <div className="grid gap-6 border-t border-zinc-200 pt-8 sm:grid-cols-2 lg:grid-cols-4">
                  {highlights.map((item, idx) => (
                    <div key={`${item.title}-${idx}`}>
                      <span className="font-mono text-xs text-zinc-400">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <h3 className="mt-2 font-serif text-lg font-semibold">{item.title}</h3>
                      {item.description && (
                        <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">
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
        <section id="program" className="scroll-mt-24 border-b border-zinc-200 py-14">
          <Reveal variant="editorial">
            <div className="mx-auto max-w-6xl px-4">
              <span className="text-xs font-semibold tracking-[0.2em] text-zinc-500 uppercase">
                03 / Program Akademik
              </span>
              <h2 className="mt-2 font-serif text-3xl font-semibold">
                {website.programsTitle || terms.program}
              </h2>
              <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {majors.map((m) => (
                  <article key={m.code} className="group border-t border-zinc-200 pt-4">
                    <div className="aspect-[16/10] overflow-hidden bg-zinc-100">
                      <CoverImage
                        src={m.imageUrl}
                        alt={m.name}
                        className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="mt-3 font-mono text-xs text-zinc-500">{m.code}</div>
                    <h3 className="mt-1 font-serif text-xl font-semibold">{m.name}</h3>
                    {m.summary && (
                      <p className="mt-2 line-clamp-3 text-sm text-zinc-600">{m.summary}</p>
                    )}
                  </article>
                ))}
              </div>
            </div>
          </Reveal>
        </section>
      )}

      {latestPosts.length > 0 && (
        <section id="berita" className="scroll-mt-24 border-b border-zinc-200 py-14">
          <Reveal variant="editorial">
            <div className="mx-auto max-w-6xl px-4">
              <div className="flex items-end justify-between gap-4 border-b border-zinc-200 pb-4">
                <div>
                  <span className="text-xs font-semibold tracking-[0.2em] text-zinc-500 uppercase">
                    04 / Rubrik Sekolah
                  </span>
                  <h2 className="mt-1 font-serif text-3xl font-semibold">Berita &amp; Cerita</h2>
                </div>
                <Link
                  to={blogHref(school.slug)}
                  className="inline-flex items-center gap-1 text-sm font-medium hover:text-primary"
                >
                  Arsip berita
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
              <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {latestPosts.slice(0, 6).map((post) => (
                  <Link
                    key={post.id}
                    to={postHref(school.slug, post.slug)}
                    className="group flex flex-col"
                  >
                    <div className="aspect-[16/10] overflow-hidden bg-zinc-100">
                      <CoverImage
                        src={post.coverImageUrl}
                        alt={post.title}
                        className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <PostMeta post={post} className="mt-3" />
                    <h3 className="mt-1.5 line-clamp-2 font-serif text-xl font-semibold group-hover:text-primary">
                      {post.title}
                    </h3>
                    {post.excerpt && (
                      <p className="mt-2 line-clamp-2 text-sm text-zinc-600">{post.excerpt}</p>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          </Reveal>
        </section>
      )}

      {data.ppdbOpen && (
        <section className="border-t border-zinc-200 bg-zinc-950 py-14 text-white">
          <div className="mx-auto max-w-6xl space-y-6 px-4">
            <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
              <div>
                <PpdbCountdownBadge endDate={data.ppdbPeriodEndDate} tone="dark" />
                <h2 className="font-serif text-3xl font-semibold">
                  Penerimaan {terms.student} Baru Dibuka
                </h2>
                <p className="mt-2 text-sm text-zinc-400">
                  Pendaftaran resmi secara daring melalui portal SPMB {school.name}.
                </p>
              </div>
              <Link
                to={ppdbHref(school.slug)}
                className="inline-flex h-11 shrink-0 items-center gap-2 bg-white px-6 text-sm font-semibold text-zinc-950 hover:bg-zinc-200"
              >
                Daftar SPMB
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
            <PpdbStepsStrip show={website.showPpdbStepsOnHome !== false} tone="dark" />
          </div>
        </section>
      )}
    </div>
  );
}
