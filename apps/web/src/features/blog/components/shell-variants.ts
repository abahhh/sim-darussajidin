import type { ReactNode } from 'react';

import type { WebsiteLayoutPreset } from '../types';
import { BentoFooter, BentoHeader } from '../site/bento-shell';
import { ClassicFooter, ClassicHeader } from '../site/classic-shell';
import { MadrasahFooter, MadrasahHeader } from '../site/madrasah-shell';
import {
  DarkTechFooter,
  DarkTechHeader,
  EditorialFooter,
  EditorialHeader,
  LiquidGlassFooter,
  LiquidGlassHeader,
  NeoPopFooter,
  NeoPopHeader,
} from '../site/modern-shells';
import { ModernFooter, ModernHeader } from '../site/modern-shell';
import { PortalFooter, PortalHeader } from '../site/portal-shell';
import type { ShellContext } from '../site/shell-types';
import { VocationalFooter, VocationalHeader } from '../site/vocational-shell';
import {
  GradientFooter,
  GradientHeader,
  MinimalFooter,
  MinimalHeader,
  NatureFooter,
  NatureHeader,
  PlayfulFooter,
  PlayfulHeader,
  PrestigeFooter,
  PrestigeHeader,
} from './site-shell-themes';

export const SHELL_VARIANTS: Record<
  WebsiteLayoutPreset,
  {
    Header: (p: { ctx: ShellContext }) => ReactNode;
    Footer: (p: { ctx: ShellContext }) => ReactNode;
    page: string;
  }
> = {
  classic: { Header: ClassicHeader, Footer: ClassicFooter, page: 'bg-background' },
  'modern-split': { Header: ModernHeader, Footer: ModernFooter, page: 'bg-background' },
  portal: { Header: PortalHeader, Footer: PortalFooter, page: 'bg-background' },
  vocational: { Header: VocationalHeader, Footer: VocationalFooter, page: 'bg-zinc-50' },
  madrasah: { Header: MadrasahHeader, Footer: MadrasahFooter, page: 'bg-[#fbfaf6]' },
  minimal: { Header: MinimalHeader, Footer: MinimalFooter, page: 'bg-white' },
  playful: { Header: PlayfulHeader, Footer: PlayfulFooter, page: 'bg-[#fffaf0]' },
  prestige: { Header: PrestigeHeader, Footer: PrestigeFooter, page: 'bg-[#faf8f3]' },
  nature: { Header: NatureHeader, Footer: NatureFooter, page: 'bg-[#f6f4ec]' },
  gradient: { Header: GradientHeader, Footer: GradientFooter, page: 'bg-slate-50' },
  pkbm: { Header: ClassicHeader, Footer: ClassicFooter, page: 'bg-[#f3f8f9]' },
  bento: { Header: BentoHeader, Footer: BentoFooter, page: 'bg-background' },
  'liquid-glass': {
    Header: LiquidGlassHeader,
    Footer: LiquidGlassFooter,
    page: 'bg-linear-to-br from-slate-100 via-sky-50/50 to-indigo-50/50',
  },
  'dark-tech': {
    Header: DarkTechHeader,
    Footer: DarkTechFooter,
    page: 'bg-zinc-950 text-zinc-100',
  },
  editorial: { Header: EditorialHeader, Footer: EditorialFooter, page: 'bg-[#fcfcfb]' },
  'neo-pop': { Header: NeoPopHeader, Footer: NeoPopFooter, page: 'bg-[#fffdf4]' },
};
