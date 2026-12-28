import { ArrowRight, ChevronDown, ChevronLeft, ChevronRight, Clock, Quote } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';

import { cn } from '@/lib/utils';

import { Reveal } from '../home-layouts/motion';
import { getMotionPreset } from '../home-layouts/motion-utils';
import { createBandPicker } from '../home-layouts/utils';
import { normalizeImageUrl, type PublicWebsiteHome, type WebsiteLayoutPreset } from '../types';
import { getInitials, THEME_STYLES } from './home-community-showcase-utils';

function toYoutubeEmbedUrl(raw: string | undefined): string | null {
  const url = (raw ?? '').trim();
  if (!url) return null;
  const m =
    url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/) ??
    url.match(/youtube\.com\/shorts\/([A-Za-z0-9_-]{11})/);
  return m?.[1] ? `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0` : null;
}

function daysUntil(isoDate: string | null | undefined): number | null {
  if (!isoDate) return null;
  const diff = new Date(isoDate).getTime() - Date.now();
  if (!Number.isFinite(diff) || diff < 0) return null;
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

const PPDB_STEPS = [
  {
    no: '01',
    title: 'Daftar Online',
    desc: 'Isi formulir pendaftaran calon peserta didik secara daring.',
  },
  {
    no: '02',
    title: 'Unggah Berkas',
    desc: 'Lampirkan dokumen persyaratan seperti KK, akta, & rapor.',
  },
  {
    no: '03',
    title: 'Verifikasi & Seleksi',
    desc: 'Panitia memverifikasi berkas dan mengumumkan hasil seleksi.',
  },
  {
    no: '04',
    title: 'Daftar Ulang',
    desc: 'Konfirmasi penerimaan dan lengkapi registrasi siswa baru.',
  },
];

export function HomeTrustSections({
  data,
  base,
  preset = 'classic',
}: {
  data: PublicWebsiteHome;
  base: string;
  preset?: WebsiteLayoutPreset;
}) {
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const [pausedTm, setPausedTm] = useState(false);
  const tmTrackRef = useRef<HTMLDivElement>(null);
  const { website } = data;
  const theme = THEME_STYLES[preset] ?? THEME_STYLES.classic;
  const motionVariant = getMotionPreset(preset);
  const bands = createBandPicker(theme.bandA, theme.bandB, 'light');

  const embedUrl =
    website.showProfileVideoOnHome !== false ? toYoutubeEmbedUrl(website.profileVideoUrl) : null;
  const hasNativePpdbBanner = preset !== 'modern-split' && preset !== 'portal';
  const showPpdbSteps =
    !hasNativePpdbBanner && website.showPpdbStepsOnHome !== false && !!data.ppdbOpen;
  const remainingDays = daysUntil(data.ppdbPeriodEndDate);
  const testimonials =
    website.showTestimonialsOnHome !== false
      ? (website.testimonials ?? []).filter((t) => t.name.trim() && t.quote.trim())
      : [];
  const isSliderTm = testimonials.length > 3;

  useEffect(() => {
    if (!isSliderTm || pausedTm) return;
    const timer = window.setInterval(() => {
      const el = tmTrackRef.current;
      if (!el) return;
      const step = Math.max(300, Math.round(el.clientWidth * 0.65));
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 8) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        el.scrollBy({ left: step, behavior: 'smooth' });
      }
    }, 5000);
    return () => window.clearInterval(timer);
  }, [isSliderTm, pausedTm]);

  const scrollTm = (dir: -1 | 1) => {
    const el = tmTrackRef.current;
    if (!el) return;
    el.scrollBy({
      left: dir * Math.max(300, Math.round(el.clientWidth * 0.65)),
      behavior: 'smooth',
    });
  };
  const faqs =
    website.showFaqOnHome !== false
      ? (website.faqs ?? []).filter((f) => f.question.trim() && f.answer.trim())
      : [];

  if (!embedUrl && !showPpdbSteps && testimonials.length === 0 && faqs.length === 0) {
    return null;
  }

  return (
    <>
      {embedUrl && (
        <section
          id="video-profil"
          className={cn('scroll-mt-24 border-t border-border/80 py-10 md:py-12', bands.next())}
        >
          <Reveal variant={motionVariant}>
            <div className="mx-auto max-w-5xl space-y-5 px-4">
              <div className="text-center">
                <p
                  className={cn('text-xs font-semibold tracking-[0.2em] uppercase', theme.eyebrow)}
                >
                  Video Profil
                </p>
                <h2 className={cn('mt-1 text-2xl sm:text-3xl', theme.heading)}>
                  {website.profileVideoTitle?.trim() || `Mengenal ${data.school.name}`}
                </h2>
              </div>
              <div className={cn('overflow-hidden', theme.card)}>
                <div className="aspect-video w-full bg-black">
                  <iframe
                    src={embedUrl}
                    title={website.profileVideoTitle?.trim() || `Video Profil ${data.school.name}`}
                    className="size-full"
                    loading="lazy"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              </div>
            </div>
          </Reveal>
        </section>
      )}

      {showPpdbSteps && (
        <section
          id="alur-spmb"
          className={cn('scroll-mt-24 border-t border-border/80 py-10 md:py-12', bands.next())}
        >
          <Reveal variant={motionVariant}>
            <div className="mx-auto max-w-6xl space-y-6 px-4">
              <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p
                    className={cn(
                      'text-xs font-semibold tracking-[0.2em] uppercase',
                      theme.eyebrow,
                    )}
                  >
                    Penerimaan Peserta Didik Baru
                  </p>
                  <h2 className={cn('mt-1 text-2xl sm:text-3xl', theme.heading)}>
                    Alur Pendaftaran SPMB
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {remainingDays !== null && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/12 px-3.5 py-1.5 text-xs font-semibold text-primary">
                      <Clock className="size-3.5" aria-hidden="true" />
                      {remainingDays === 0
                        ? 'Ditutup hari ini'
                        : `Tersisa ${remainingDays} hari lagi`}
                    </span>
                  )}
                  <Link
                    to={`${base}/ppdb`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                  >
                    Mulai Daftar
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {PPDB_STEPS.map((step) => (
                  <div key={step.no} className={cn('flex flex-col gap-2 p-5', theme.card)}>
                    <span className="inline-flex size-8 items-center justify-center rounded-lg bg-primary/12 text-xs font-bold text-primary">
                      {step.no}
                    </span>
                    <h3 className="text-base font-bold text-foreground">{step.title}</h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">{step.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </section>
      )}

      {testimonials.length > 0 && (
        <section
          id="testimoni"
          className={cn('scroll-mt-24 border-t border-border/80 py-10 md:py-12', bands.next())}
        >
          <Reveal variant={motionVariant}>
            <div className="mx-auto max-w-6xl space-y-6 px-4">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p
                    className={cn(
                      'text-xs font-semibold tracking-[0.2em] uppercase',
                      theme.eyebrow,
                    )}
                  >
                    Kata Mereka
                  </p>
                  <h2 className={cn('mt-1 text-2xl sm:text-3xl', theme.heading)}>
                    Testimoni Alumni &amp; Orang Tua
                  </h2>
                </div>
                {isSliderTm && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="Testimoni sebelumnya"
                      onClick={() => scrollTm(-1)}
                      className={cn('flex size-9 items-center justify-center', theme.card)}
                    >
                      <ChevronLeft className="size-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label="Testimoni berikutnya"
                      onClick={() => scrollTm(1)}
                      className={cn('flex size-9 items-center justify-center', theme.card)}
                    >
                      <ChevronRight className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
              <div
                ref={tmTrackRef}
                onPointerEnter={() => setPausedTm(true)}
                onPointerLeave={() => setPausedTm(false)}
                className={
                  isSliderTm
                    ? 'flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
                    : 'grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'
                }
              >
                {testimonials.map((item) => {
                  const photo = normalizeImageUrl(item.photoUrl);
                  return (
                    <article
                      key={item.id}
                      className={cn(
                        'flex flex-col justify-between gap-4 p-5',
                        isSliderTm && 'w-[85%] shrink-0 snap-start sm:w-[46%] lg:w-[32%]',
                        theme.card,
                      )}
                    >
                      <div className="space-y-2.5">
                        <Quote className="size-5 text-primary/50" aria-hidden="true" />
                        <p className="text-sm leading-relaxed text-foreground/90">
                          &ldquo;{item.quote}&rdquo;
                        </p>
                      </div>
                      <div className="flex items-center gap-3 border-t border-border/60 pt-3">
                        <div className="size-10 shrink-0 overflow-hidden rounded-full bg-primary/10">
                          {photo ? (
                            <img
                              src={photo}
                              alt={item.name}
                              loading="lazy"
                              className="size-full object-cover"
                            />
                          ) : (
                            <div className="flex size-full items-center justify-center text-xs font-bold text-primary">
                              {getInitials(item.name)}
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-foreground">
                            {item.name}
                          </div>
                          {item.role && (
                            <div className="truncate text-xs text-muted-foreground">
                              {item.role}
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </Reveal>
        </section>
      )}

      {faqs.length > 0 && (
        <section
          id="faq"
          className={cn('scroll-mt-24 border-t border-border/80 py-10 md:py-12', bands.next())}
        >
          <Reveal variant={motionVariant}>
            <div className="mx-auto max-w-4xl space-y-6 px-4">
              <div className="text-center">
                <p
                  className={cn('text-xs font-semibold tracking-[0.2em] uppercase', theme.eyebrow)}
                >
                  Informasi Umum
                </p>
                <h2 className={cn('mt-1 text-2xl sm:text-3xl', theme.heading)}>
                  Pertanyaan yang Sering Diajukan
                </h2>
              </div>
              <div className="space-y-3">
                {faqs.map((faq) => {
                  const isOpen = openFaqId === faq.id;
                  return (
                    <div key={faq.id} className={cn('overflow-hidden', theme.card)}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-foreground sm:text-base"
                      >
                        <span>{faq.question}</span>
                        <ChevronDown
                          className={cn(
                            'size-4 shrink-0 text-muted-foreground transition-transform duration-200',
                            isOpen && 'rotate-180',
                          )}
                          aria-hidden="true"
                        />
                      </button>
                      {isOpen && (
                        <div className="border-t border-border/60 px-5 py-3.5 text-sm leading-relaxed text-muted-foreground">
                          {faq.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </Reveal>
        </section>
      )}
    </>
  );
}
