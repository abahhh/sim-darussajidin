import { siteBase, siteHome } from '@/lib/site-host';

import { THEME_STYLES } from '../components/home-community-showcase-utils';
import type { InstitutionTerms } from '../site-terms';
import type { PublicWebsiteHome, WebsiteLayoutPreset } from '../types';

export interface HomeLayoutProps {
  data: PublicWebsiteHome;
  heroTitle: string;
  terms: InstitutionTerms;
}

export const HERO_FULL_SCREEN_CLASS = 'min-h-[calc(100svh-var(--site-hero-offset,4.5rem))]';

export function formatDate(iso: string | null) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export const siteHref = (schoolSlug: string) => siteHome(schoolSlug);
export const postHref = (schoolSlug: string, postSlug: string) =>
  `${siteBase(schoolSlug)}/blog/${postSlug}`;
export const blogHref = (schoolSlug: string, categorySlug?: string) =>
  `${siteBase(schoolSlug)}/blog${categorySlug ? `?kategori=${encodeURIComponent(categorySlug)}` : ''}`;
export const ppdbHref = (schoolSlug: string) => `${siteBase(schoolSlug)}/ppdb`;

export function splitParagraphs(text: string) {
  return text
    .split(/\n\s*\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function buildStats(data: PublicWebsiteHome, terms: InstitutionTerms) {
  return [
    { key: 'students', label: `${terms.student} Aktif`, value: data.stats.activeStudents },
    { key: 'classrooms', label: terms.classGroup, value: data.stats.classrooms },
    { key: 'majors', label: terms.program, value: data.stats.majors },
    { key: 'posts', label: 'Berita Terbit', value: data.stats.publishedPosts },
  ].filter((s) => s.value > 0);
}

export const STAT_COLS: Record<number, string> = {
  1: 'sm:grid-cols-1',
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-3',
  4: 'sm:grid-cols-4',
};

export function formatNumber(n: number) {
  return new Intl.NumberFormat('id-ID').format(n);
}

export function hasPrincipal(data: PublicWebsiteHome) {
  return !!(data.website.principalName || data.website.principalMessage);
}

export function hasVisionMission(data: PublicWebsiteHome) {
  return !!(data.website.vision || data.website.missions.length > 0);
}

export type BandTone = 'light' | 'tinted' | 'dark';

export interface ThemeSurface {
  light: string;
  tinted: string;
  borderLight: string;
  borderDark: string;
}

export const THEME_SURFACES: Record<WebsiteLayoutPreset, ThemeSurface> = {
  classic: {
    light: THEME_STYLES.classic.bandA,
    tinted: THEME_STYLES.classic.bandB,
    borderLight: 'border-border/80',
    borderDark: 'border-white/10',
  },
  'modern-split': {
    light: THEME_STYLES['modern-split'].bandA,
    tinted: THEME_STYLES['modern-split'].bandB,
    borderLight: 'border-border/80',
    borderDark: 'border-white/10',
  },
  gradient: {
    light: THEME_STYLES.gradient.bandA,
    tinted: THEME_STYLES.gradient.bandB,
    borderLight: 'border-border/80',
    borderDark: 'border-white/15',
  },
  minimal: {
    light: THEME_STYLES.minimal.bandA,
    tinted: THEME_STYLES.minimal.bandB,
    borderLight: 'border-foreground/10',
    borderDark: 'border-white/10',
  },
  portal: {
    light: THEME_STYLES.portal.bandA,
    tinted: THEME_STYLES.portal.bandB,
    borderLight: 'border-border/80',
    borderDark: 'border-white/15',
  },
  playful: {
    light: THEME_STYLES.playful.bandA,
    tinted: THEME_STYLES.playful.bandB,
    borderLight: 'border-sidebar-primary/30',
    borderDark: 'border-white/15',
  },
  prestige: {
    light: THEME_STYLES.prestige.bandA,
    tinted: THEME_STYLES.prestige.bandB,
    borderLight: 'border-stone-300/70',
    borderDark: 'border-white/10',
  },
  nature: {
    light: THEME_STYLES.nature.bandA,
    tinted: THEME_STYLES.nature.bandB,
    borderLight: 'border-primary/15',
    borderDark: 'border-white/10',
  },
  vocational: {
    light: THEME_STYLES.vocational.bandA,
    tinted: THEME_STYLES.vocational.bandB,
    borderLight: 'border-zinc-300/80',
    borderDark: 'border-white/10',
  },
  madrasah: {
    light: THEME_STYLES.madrasah.bandA,
    tinted: THEME_STYLES.madrasah.bandB,
    borderLight: 'border-stone-300/70',
    borderDark: 'border-white/10',
  },
  pkbm: {
    light: THEME_STYLES.pkbm.bandA,
    tinted: THEME_STYLES.pkbm.bandB,
    borderLight: 'border-primary/15',
    borderDark: 'border-white/15',
  },
  bento: {
    light: THEME_STYLES.bento.bandA,
    tinted: THEME_STYLES.bento.bandB,
    borderLight: 'border-border/80',
    borderDark: 'border-white/10',
  },
  'liquid-glass': {
    light: THEME_STYLES['liquid-glass'].bandA,
    tinted: THEME_STYLES['liquid-glass'].bandB,
    borderLight: 'border-white/50',
    borderDark: 'border-white/20',
  },
  'dark-tech': {
    light: THEME_STYLES['dark-tech'].bandA,
    tinted: THEME_STYLES['dark-tech'].bandB,
    borderLight: 'border-zinc-800',
    borderDark: 'border-zinc-800',
  },
  editorial: {
    light: THEME_STYLES.editorial.bandA,
    tinted: THEME_STYLES.editorial.bandB,
    borderLight: 'border-zinc-200',
    borderDark: 'border-white/15',
  },
  'neo-pop': {
    light: THEME_STYLES['neo-pop'].bandA,
    tinted: THEME_STYLES['neo-pop'].bandB,
    borderLight: 'border-zinc-900',
    borderDark: 'border-zinc-900',
  },
};

export function createBandPicker(
  lightClass: string,
  tintedClass: string,
  startWith: 'light' | 'tinted' = 'light',
) {
  let nextTone: 'light' | 'tinted' = startWith;
  let last: BandTone = startWith === 'light' ? 'tinted' : 'light';

  return {
    next() {
      const current = nextTone;
      last = current;
      nextTone = current === 'light' ? 'tinted' : 'light';
      return current === 'light' ? lightClass : tintedClass;
    },
    reset(tone: 'light' | 'tinted' = 'light') {
      nextTone = tone;
      last = 'dark';
    },
    lastTone(): BandTone {
      return last;
    },
  };
}
