import { ArrowRight, ArrowUpRight, Sparkles } from 'lucide-react';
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

const POP_CARD =
  'rounded-2xl border-2 border-zinc-900 bg-white shadow-[5px_5px_0_0_#18181b] transition-transform duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5';

export function NeoPopHomeLayout({ data, heroTitle, terms }: HomeLayoutProps) {
  const { school, website, stats, majors, latestPosts } = data;
  const highlights = website.highlights ?? [];
  const statItems = buildStats(data, terms);
  const leader = leaderTitle(website, terms);
  const heroSlides = resolveHeroSlides(website);

  return (
    <div className="bg-[#fffdf4] text-zinc-950">
      <div data-hero-screen className={`flex flex-col ${HERO_FULL_SCREEN_CLASS}`}>
        <section
          id="beranda"
          className="mx-auto grid w-full max-w-6xl flex-1 gap-8 px-4 py-10 lg:grid-cols-12 lg:items-center lg:py-14"
        >
          <div className="space-y-5 lg:col-span-6">
            <Reveal variant="spring" immediate delay={0}>
              <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-zinc-900 bg-sidebar-primary px-4 py-1 text-xs font-extrabold text-zinc-950 shadow-[3px_3px_0_0_#18181b]">
                <Sparkles className="size-3.5" aria-hidden="true" />
                {stats.activeAcademicYear ? `TA ${stats.activeAcademicYear}` : school.name}
              </span>
              <h1 className="mt-4 text-[clamp(2rem,5.5vw,3.6rem)] leading-[1.05] font-black tracking-tight text-balance">
                {heroTitle}
              </h1>
            </Reveal>
            {website.heroSubtitle && (
              <Reveal variant="spring" immediate delay={90}>
                <p className="line-clamp-3 max-w-xl text-sm leading-relaxed font-medium text-zinc-700 sm:text-base">
                  {website.heroSubtitle}
                </p>
              </Reveal>
            )}
            <Reveal variant="spring" immediate delay={150} className="flex flex-wrap gap-3 pt-1">
              {data.ppdbOpen && (
                <Link
                  to={ppdbHref(school.slug)}
                  className="inline-flex h-12 items-center gap-2 rounded-xl border-2 border-zinc-900 bg-primary px-6 text-sm font-extrabold text-primary-foreground shadow-[4px_4px_0_0_#18181b] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
                >
                  Daftar SPMB
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              )}
              <Link
                to={blogHref(school.slug)}
                className="inline-flex h-12 items-center gap-1.5 rounded-xl border-2 border-zinc-900 bg-white px-6 text-sm font-bold text-zinc-950 shadow-[4px_4px_0_0_#18181b] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
              >
                Berita Terbaru
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </Link>
              <HeroScrollCue
                tone="light"
                className="rounded-xl border-2 border-zinc-900 bg-sidebar-primary/30 px-4 font-bold text-zinc-950"
              />
            </Reveal>
          </div>

          <div className="lg:col-span-6">
            <div className="relative aspect-[16/10] min-h-60 w-full overflow-hidden rounded-3xl border-2 border-zinc-900 bg-primary/15 shadow-[8px_8px_0_0_#18181b]">
              {heroSlides.length > 0 ? (
                <HeroImageSlideshow
                  slides={heroSlides}
                  alt={heroTitle}
                  variant="framed"
                  className="absolute inset-0"
                  imageClassName={HERO_MEDIA_MOTION_CLASS}
                />
              ) : (
                <div className="flex size-full items-center justify-center bg-primary p-6 text-center text-primary-foreground">
                  <span className="text-2xl font-black">{school.name}</span>
                </div>
              )}
            </div>
          </div>
        </section>

        {statItems.length > 0 && (
          <div className="border-y-2 border-zinc-900 bg-sidebar-primary/25">
            <dl className="mx-auto grid max-w-6xl grid-cols-2 divide-x-2 divide-zinc-900 lg:grid-cols-4">
              {statItems.map((s) => (
                <div key={s.key} className="px-4 py-4 text-center">
                  <dd className="text-2xl font-black tabular-nums sm:text-3xl">
                    <AnimatedCounter value={s.value} />
                  </dd>
                  <dt className="mt-0.5 text-xs font-bold tracking-wide text-zinc-800 uppercase">
                    {s.label}
                  </dt>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>

      {hasPrincipal(data) && (
        <section id="sambutan" className="scroll-mt-24 mx-auto max-w-6xl px-4 py-12">
          <Reveal variant="spring">
            <div className={`${POP_CARD} grid gap-8 p-6 sm:p-8 lg:grid-cols-12 lg:items-center`}>
              {website.principalPhotoUrl && (
                <div className="mx-auto w-full max-w-xs lg:col-span-4">
                  <div className="overflow-hidden rounded-2xl border-2 border-zinc-900 shadow-[4px_4px_0_0_#18181b]">
                    <PrincipalPhoto
                      url={website.principalPhotoUrl}
                      name={website.principalName || leader}
                      className="aspect-[4/5] w-full object-cover"
                    />
                  </div>
                </div>
              )}
              <div className={website.principalPhotoUrl ? 'lg:col-span-8' : 'lg:col-span-12'}>
                <span className="inline-block rounded-lg border-2 border-zinc-900 bg-sidebar-primary px-3 py-0.5 text-xs font-extrabold uppercase">
                  Sambutan {leader}
                </span>
                <h2 className="mt-3 text-2xl font-black sm:text-3xl">
                  {website.principalName || leader}
                </h2>
                {website.principalMessage && (
                  <div className="mt-4 space-y-3 text-sm leading-relaxed text-zinc-700 sm:text-base">
                    <Paragraphs text={website.principalMessage} />
                  </div>
                )}
              </div>
            </div>
          </Reveal>
        </section>
      )}

      {(hasVisionMission(data) || highlights.length > 0) && (
        <section id="visi-misi" className="scroll-mt-24 mx-auto max-w-6xl px-4 py-8">
          <Reveal variant="spring">
            <div className="space-y-6">
              {hasVisionMission(data) && (
                <div className="grid gap-6 lg:grid-cols-12">
                  {website.vision && (
                    <div className="rounded-2xl border-2 border-zinc-900 bg-primary p-6 text-primary-foreground shadow-[5px_5px_0_0_#18181b] sm:p-8 lg:col-span-5">
                      <span className="inline-block rounded-md border-2 border-zinc-900 bg-sidebar-primary px-2.5 py-0.5 text-xs font-extrabold text-zinc-950 uppercase">
                        Visi
                      </span>
                      <blockquote className="mt-4 text-lg leading-relaxed font-bold sm:text-xl">
                        &ldquo;{website.vision}&rdquo;
                      </blockquote>
                    </div>
                  )}
                  {website.missions.length > 0 && (
                    <div className={`${POP_CARD} p-6 sm:p-8 lg:col-span-7`}>
                      <span className="inline-block rounded-md border-2 border-zinc-900 bg-sidebar-primary/40 px-2.5 py-0.5 text-xs font-extrabold uppercase">
                        Misi {terms.unit}
                      </span>
                      <ol className="mt-4 space-y-3">
                        {website.missions.map((m, idx) => (
                          <li key={idx} className="flex items-start gap-3 text-sm font-medium">
                            <span className="flex size-6 shrink-0 items-center justify-center rounded-md border-2 border-zinc-900 bg-sidebar-primary text-xs font-black">
                              {idx + 1}
                            </span>
                            <span className="leading-relaxed text-zinc-800">{m}</span>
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
                    <div key={`${item.title}-${idx}`} className={`${POP_CARD} p-5`}>
                      <span className="inline-flex size-8 items-center justify-center rounded-lg border-2 border-zinc-900 bg-sidebar-primary text-xs font-black">
                        {idx + 1}
                      </span>
                      <h3 className="mt-3 text-base font-extrabold">{item.title}</h3>
                      {item.description && (
                        <p className="mt-1.5 text-sm text-zinc-700">{item.description}</p>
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
        <section id="program" className="scroll-mt-24 mx-auto max-w-6xl px-4 py-10">
          <Reveal variant="spring">
            <h2 className="text-2xl font-black sm:text-3xl">
              {website.programsTitle || terms.program}
            </h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {majors.map((m) => (
                <article key={m.code} className={`${POP_CARD} flex flex-col overflow-hidden`}>
                  <div className="relative h-44 border-b-2 border-zinc-900 bg-zinc-100">
                    <CoverImage src={m.imageUrl} alt={m.name} className="size-full object-cover" />
                    <span className="absolute top-3 left-3 rounded-lg border-2 border-zinc-900 bg-sidebar-primary px-2.5 py-0.5 text-xs font-black">
                      {m.code}
                    </span>
                  </div>
                  <div className="p-5">
                    <h3 className="text-lg font-extrabold">{m.name}</h3>
                    {m.summary && (
                      <p className="mt-2 line-clamp-3 text-sm text-zinc-700">{m.summary}</p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </Reveal>
        </section>
      )}

      {latestPosts.length > 0 && (
        <section id="berita" className="scroll-mt-24 mx-auto max-w-6xl px-4 py-10">
          <Reveal variant="spring">
            <div className="mb-6 flex items-end justify-between gap-4">
              <h2 className="text-2xl font-black sm:text-3xl">Berita &amp; Pengumuman</h2>
              <Link
                to={blogHref(school.slug)}
                className="inline-flex items-center gap-1 rounded-lg border-2 border-zinc-900 bg-white px-3.5 py-1.5 text-xs font-extrabold shadow-[3px_3px_0_0_#18181b]"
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
                  className={`${POP_CARD} group flex flex-col overflow-hidden`}
                >
                  <div className="h-44 overflow-hidden border-b-2 border-zinc-900 bg-zinc-100">
                    <CoverImage
                      src={post.coverImageUrl}
                      alt={post.title}
                      className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-5">
                    <PostMeta post={post} />
                    <h3 className="mt-2 line-clamp-2 text-base font-extrabold group-hover:text-primary">
                      {post.title}
                    </h3>
                    {post.excerpt && (
                      <p className="mt-2 line-clamp-2 text-sm text-zinc-700">{post.excerpt}</p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </Reveal>
        </section>
      )}

      {data.ppdbOpen && (
        <section className="mx-auto max-w-6xl px-4 py-12">
          <div className="rounded-3xl border-2 border-zinc-900 bg-sidebar-primary p-8 text-center shadow-[7px_7px_0_0_#18181b] sm:p-12">
            <PpdbCountdownBadge endDate={data.ppdbPeriodEndDate} tone="light" />
            <h2 className="text-2xl font-black text-zinc-950 sm:text-3xl">
              Yuk Daftar {terms.student} Baru!
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm font-medium text-zinc-900 sm:text-base">
              Pendaftaran online {school.name} sudah dibuka. Klik tombol di bawah untuk mulai.
            </p>
            <PpdbStepsStrip show={website.showPpdbStepsOnHome !== false} tone="light" />
            <Link
              to={ppdbHref(school.slug)}
              className="mt-6 inline-flex h-12 items-center gap-2 rounded-xl border-2 border-zinc-900 bg-primary px-8 text-sm font-extrabold text-primary-foreground shadow-[4px_4px_0_0_#18181b]"
            >
              Daftar SPMB Sekarang
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
