import { ChevronDown, ChevronUp, Megaphone, Newspaper, UserRound } from 'lucide-react';
import { useId, useState, type MouseEvent, type ReactNode } from 'react';
import { Link } from 'react-router';

import { cn } from '@/lib/utils';

import { normalizeImageUrl, type BlogPostListItem, type WebsiteLayoutPreset } from '../types';
import { blogHref, formatDate, postHref, splitParagraphs } from './utils';

export function CoverImage({
  src,
  alt,
  className,
  imgClassName,
  fallback,
  eager = false,
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  imgClassName?: string;
  fallback?: ReactNode;
  eager?: boolean;
}) {
  const url = normalizeImageUrl(src);
  return (
    <div className={cn('overflow-hidden bg-muted/50', className)}>
      {url ? (
        <img
          src={url}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          fetchPriority={eager ? 'high' : undefined}
          decoding="async"
          className={cn('size-full object-cover', imgClassName)}
        />
      ) : (
        (fallback ?? (
          <div className="flex size-full items-center justify-center text-muted-foreground/50">
            <Newspaper className="size-7" aria-hidden="true" />
          </div>
        ))
      )}
    </div>
  );
}

export function PrincipalPhoto({
  url,
  name,
  className,
  iconClassName = 'size-16',
}: {
  url: string | null;
  name: string;
  className?: string;
  iconClassName?: string;
}) {
  const src = normalizeImageUrl(url);
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        loading="lazy"
        decoding="async"
        className={cn('object-cover object-top', className)}
      />
    );
  }
  return (
    <div
      className={cn('flex items-center justify-center bg-muted text-muted-foreground', className)}
    >
      <UserRound className={iconClassName} aria-hidden="true" />
    </div>
  );
}

const LONG_MESSAGE_CHARS = 480;
const LONG_MESSAGE_PARAGRAPHS = 2;

export function Paragraphs({ text, className }: { text: string; className?: string }) {
  const [expanded, setExpanded] = useState(false);
  const paragraphs = splitParagraphs(text);
  const isLong =
    text.trim().length > LONG_MESSAGE_CHARS || paragraphs.length > LONG_MESSAGE_PARAGRAPHS;
  const collapsed = isLong && !expanded;

  return (
    <div className={cn('space-y-3.5', className)}>
      <div
        className={cn(
          'space-y-3.5',
          collapsed &&
            'max-h-[15.5rem] overflow-hidden [mask-image:linear-gradient(to_bottom,black_65%,transparent_100%)]',
        )}
      >
        {paragraphs.map((para, idx) => (
          <p key={idx}>{para}</p>
        ))}
      </div>
      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="inline-flex items-center gap-1.5 font-sans text-sm font-semibold text-primary transition-opacity hover:underline"
        >
          {expanded ? (
            <>
              Tampilkan lebih ringkas
              <ChevronUp className="size-4" aria-hidden="true" />
            </>
          ) : (
            <>
              Baca selengkapnya
              <ChevronDown className="size-4" aria-hidden="true" />
            </>
          )}
        </button>
      )}
    </div>
  );
}

export function PostMeta({ post, className }: { post: BlogPostListItem; className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-center gap-x-2 gap-y-1 text-xs', className)}>
      {post.category && <span className="font-semibold">{post.category.name}</span>}
      {post.category && post.publishedAt && <span aria-hidden="true">·</span>}
      {post.publishedAt && <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>}
    </div>
  );
}

const TICKER_STYLES: Record<
  WebsiteLayoutPreset,
  {
    section: string;
    inner: string;
    label: string;
    labelText: string;
    item: string;
    date: string;
    sep: string;
    fade: string;
  }
> = {
  classic: {
    section: 'border-b bg-card',
    inner: '',
    label: 'bg-primary text-primary-foreground hover:bg-primary/90',
    labelText: 'Pengumuman',
    item: 'text-foreground hover:text-primary',
    date: 'text-muted-foreground',
    sep: 'text-primary/50',
    fade: 'from-card',
  },
  'modern-split': {
    section: 'px-3 pt-3',
    inner: 'rounded-full border bg-card shadow-xs',
    label: 'm-1 rounded-full bg-primary text-primary-foreground normal-case tracking-normal',
    labelText: 'Info terbaru',
    item: 'text-foreground hover:text-primary',
    date: 'text-muted-foreground',
    sep: 'text-sidebar-primary',
    fade: 'from-card',
  },
  portal: {
    section: 'border-b bg-background',
    inner: '',
    label: 'bg-foreground text-background font-serif tracking-widest',
    labelText: 'Kilas Info',
    item: 'font-serif text-foreground hover:text-primary',
    date: 'text-muted-foreground',
    sep: 'text-foreground/40',
    fade: 'from-background',
  },
  vocational: {
    section: 'bg-sidebar text-white',
    inner: '',
    label: 'bg-sidebar-primary text-sidebar-primary-foreground font-mono font-bold',
    labelText: 'Info',
    item: 'font-mono text-white/90 hover:text-sidebar-primary',
    date: 'text-white/50',
    sep: 'text-sidebar-primary',
    fade: 'from-sidebar',
  },
  madrasah: {
    section:
      'border-b border-sidebar-primary/30 bg-[color-mix(in_srgb,var(--sidebar-primary)_10%,var(--background))]',
    inner: '',
    label: 'rounded-r-full bg-sidebar text-white pr-5 font-serif normal-case tracking-normal',
    labelText: 'Pengumuman',
    item: 'text-foreground hover:text-primary',
    date: 'text-muted-foreground',
    sep: 'text-sidebar-primary',
    fade: 'from-[color-mix(in_srgb,var(--sidebar-primary)_10%,var(--background))]',
  },
  minimal: {
    section: 'border-b border-foreground/10 bg-white',
    inner: 'max-w-5xl',
    label: 'text-primary normal-case tracking-normal',
    labelText: 'Info',
    item: 'text-foreground/80 font-normal hover:text-foreground',
    date: 'text-muted-foreground',
    sep: 'text-foreground/20',
    fade: 'from-white',
  },
  playful: {
    section: 'bg-sidebar-primary/20',
    inner: '',
    label:
      'm-1 rounded-2xl bg-primary text-primary-foreground normal-case tracking-normal font-extrabold',
    labelText: 'Info Seru',
    item: 'font-bold text-foreground hover:text-primary',
    date: 'text-primary/80',
    sep: 'text-primary',
    fade: 'from-background',
  },
  prestige: {
    section: 'border-b border-sidebar-primary/30 bg-sidebar text-white',
    inner: '',
    label: 'border-r border-sidebar-primary/40 text-sidebar-primary tracking-[0.25em] font-normal',
    labelText: 'Maklumat',
    item: 'font-serif text-white/85 hover:text-sidebar-primary',
    date: 'text-white/45',
    sep: 'text-sidebar-primary/60',
    fade: 'from-sidebar',
  },
  nature: {
    section: 'bg-sidebar text-white',
    inner: '',
    label:
      'm-1 rounded-full bg-sidebar-primary text-sidebar-primary-foreground normal-case tracking-normal',
    labelText: 'Kabar',
    item: 'text-white/90 hover:text-sidebar-primary',
    date: 'text-white/60',
    sep: 'text-sidebar-primary',
    fade: 'from-sidebar',
  },
  gradient: {
    section: 'bg-linear-to-r from-primary to-sidebar-primary text-white',
    inner: '',
    label: 'm-1 rounded-lg bg-white/20 text-white normal-case tracking-normal backdrop-blur',
    labelText: 'Info',
    item: 'text-white hover:text-white/80',
    date: 'text-white/65',
    sep: 'text-white/50',
    fade: 'from-sidebar-primary',
  },
  pkbm: {
    section: 'border-b border-sidebar-primary/30 bg-sidebar text-white',
    inner: '',
    label:
      'm-1 rounded-md bg-sidebar-primary text-sidebar-primary-foreground font-bold normal-case tracking-normal',
    labelText: 'Pengumuman',
    item: 'text-white/90 hover:text-sidebar-primary',
    date: 'text-white/60',
    sep: 'text-sidebar-primary',
    fade: 'from-sidebar',
  },
  bento: {
    section: 'border-b border-white/10 bg-sidebar text-white',
    inner: '',
    label: 'm-1 rounded-full bg-primary px-3.5 text-primary-foreground normal-case tracking-normal',
    labelText: 'Info',
    item: 'text-white/85 hover:text-white',
    date: 'text-white/50',
    sep: 'text-sidebar-primary',
    fade: 'from-sidebar',
  },
  'liquid-glass': {
    section: 'px-3 pt-3',
    inner: 'rounded-full border border-white/60 bg-white/65 shadow-sm backdrop-blur-xl',
    label: 'm-1 rounded-full bg-primary px-3.5 text-primary-foreground normal-case tracking-normal',
    labelText: 'Terbaru',
    item: 'text-foreground hover:text-primary',
    date: 'text-muted-foreground',
    sep: 'text-primary/50',
    fade: 'from-white/80',
  },
  'dark-tech': {
    section: 'border-b border-zinc-800 bg-zinc-950 text-zinc-100',
    inner: '',
    label: 'm-1 rounded-md bg-primary px-3 text-primary-foreground normal-case tracking-normal',
    labelText: 'Update',
    item: 'text-zinc-200 hover:text-white',
    date: 'text-zinc-400',
    sep: 'text-primary',
    fade: 'from-zinc-950',
  },
  editorial: {
    section: 'border-b border-zinc-200 bg-[#fcfcfb]',
    inner: '',
    label: 'bg-zinc-950 text-white',
    labelText: 'Sorotan',
    item: 'text-zinc-900 hover:text-primary',
    date: 'text-zinc-500',
    sep: 'text-zinc-400',
    fade: 'from-[#fcfcfb]',
  },
  'neo-pop': {
    section: 'border-b-2 border-zinc-900 bg-sidebar-primary/25',
    inner: '',
    label: 'm-1 rounded-lg border-2 border-zinc-900 bg-primary text-primary-foreground font-bold',
    labelText: 'Info',
    item: 'font-semibold text-zinc-950 hover:text-primary',
    date: 'text-zinc-700',
    sep: 'text-zinc-900',
    fade: 'from-[#fffdf4]',
  },
};

export function AnnouncementTicker({
  posts,
  schoolSlug,
  variant = 'classic',
}: {
  posts: BlogPostListItem[];
  schoolSlug: string;
  variant?: WebsiteLayoutPreset;
}) {
  if (posts.length === 0) return null;
  const st = TICKER_STYLES[variant] ?? TICKER_STYLES.classic;

  const renderItems = (copy: 'main' | 'clone') =>
    posts.map((post) => (
      <li key={`${copy}-${post.id}`} className="flex shrink-0 items-center">
        <Link
          to={postHref(schoolSlug, post.slug)}
          tabIndex={copy === 'clone' ? -1 : undefined}
          className={cn(
            'inline-flex min-h-10 items-center gap-2 px-4 text-sm font-medium hover:underline',
            st.item,
          )}
        >
          {post.publishedAt && (
            <time dateTime={post.publishedAt} className={cn('text-xs font-normal', st.date)}>
              {formatDate(post.publishedAt)}
            </time>
          )}
          <span className="whitespace-nowrap">{post.title}</span>
        </Link>
        <StarOrnament className={cn('size-2.5', st.sep)} />
      </li>
    ));

  return (
    <section aria-label="Pengumuman penting" className={st.section}>
      <div className={cn('mx-auto flex max-w-6xl items-stretch overflow-hidden', st.inner)}>
        <Link
          to={blogHref(schoolSlug)}
          className={cn(
            'relative z-10 inline-flex shrink-0 items-center gap-1.5 px-3 text-xs font-semibold tracking-wide uppercase sm:px-4',
            st.label,
          )}
        >
          <Megaphone className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">{st.labelText}</span>
        </Link>
        <div className="relative min-w-0 flex-1 overflow-hidden">
          <div className="erp-marquee-track">
            <ul className="flex min-w-6xl shrink-0 items-center">{renderItems('main')}</ul>
            <ul aria-hidden="true" className="flex min-w-6xl shrink-0 items-center">
              {renderItems('clone')}
            </ul>
          </div>
          <div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-y-0 right-0 w-10 bg-linear-to-l to-transparent',
              st.fade,
            )}
          />
        </div>
      </div>
    </section>
  );
}

export function IslamicPattern({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 size-full', className)}
    >
      <defs>
        <pattern id={id} width="56" height="56" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="currentColor" strokeWidth="1">
            <rect x="16" y="16" width="24" height="24" />
            <rect x="16" y="16" width="24" height="24" transform="rotate(45 28 28)" />
            <circle cx="28" cy="28" r="5" />
            <path d="M0 0 L8 8 M56 0 L48 8 M0 56 L8 48 M56 56 L48 48" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

export function StarOrnament({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn('size-4', className)}>
      <g fill="currentColor">
        <rect x="6" y="6" width="12" height="12" />
        <rect x="6" y="6" width="12" height="12" transform="rotate(45 12 12)" />
      </g>
    </svg>
  );
}

export function OrnamentDivider({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn('flex items-center justify-center gap-3', className)}>
      <span className="h-px w-12 bg-current opacity-40" />
      <StarOrnament className="size-3.5" />
      <span className="h-px w-12 bg-current opacity-40" />
    </div>
  );
}

export function GridPattern({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0', className)}
      style={{
        backgroundImage:
          'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
        backgroundSize: '40px 40px',
      }}
    />
  );
}

export function HeroScrollCue({
  tone = 'dark',
  label = 'Jelajahi',
  className,
}: {
  tone?: 'dark' | 'light';
  label?: string;
  className?: string;
}) {
  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    const screen = e.currentTarget.closest('[data-hero-screen]');
    const hero = e.currentTarget.closest('section');
    const target =
      (screen?.nextElementSibling instanceof HTMLElement ? screen.nextElementSibling : null) ??
      (hero?.nextElementSibling instanceof HTMLElement ? hero.nextElementSibling : null) ??
      document.querySelector<HTMLElement>('main section');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollBy({ top: Math.round(window.innerHeight * 0.85), behavior: 'smooth' });
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={label}
      className={cn(
        'group inline-flex h-11 items-center gap-2 rounded-full border px-5 text-sm font-semibold backdrop-blur-xs transition-colors focus-visible:ring-2 focus-visible:outline-none',
        tone === 'dark'
          ? 'border-white/35 bg-white/10 text-white hover:border-white/60 hover:bg-white/20 focus-visible:ring-white/60'
          : 'border-foreground/20 bg-background/90 text-foreground hover:border-foreground/40 hover:bg-background focus-visible:ring-primary/50',
        className,
      )}
    >
      <span>{label}</span>
      <ChevronDown
        className="size-4 transition-transform group-hover:translate-y-0.5"
        aria-hidden="true"
      />
    </button>
  );
}
