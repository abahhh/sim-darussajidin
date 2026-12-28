import { Link } from 'react-router';

import { SiteCopyright } from '../components/site-copyright';
import { footerGroups, loginHref, portalHref } from '../site-shell-utils';
import {
  ContactList,
  LinkColumn,
  LogoMark,
  MobileMenu,
  NavLinks,
  SearchButton,
} from './shell-parts';
import type { ShellContext } from './shell-types';

export function LiquidGlassHeader({ ctx }: { ctx: ShellContext }) {
  return (
    <header className="sticky top-0 z-30 px-3 py-2.5">
      <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-full border border-white/60 bg-white/60 py-1.5 pr-2 pl-2.5 shadow-[0_8px_32px_rgba(15,23,42,0.12)] backdrop-blur-2xl">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-linear-to-r from-transparent via-white/90 to-transparent"
        />
        <Link to={ctx.home} className="flex min-h-10 min-w-0 items-center gap-2.5">
          <LogoMark ctx={ctx} className="size-9 rounded-full ring-1 ring-white/70" />
          <span className="truncate text-sm font-semibold tracking-tight text-slate-900 sm:text-base">
            {ctx.schoolName}
          </span>
        </Link>
        <nav aria-label="Navigasi utama" className="hidden shrink-0 items-center gap-1 xl:flex">
          <NavLinks
            ctx={ctx}
            className="flex items-center gap-0.5"
            linkClassName={(active) =>
              `inline-flex min-h-9 items-center rounded-full px-3.5 text-sm font-medium transition-all ${
                active
                  ? 'border border-white/70 bg-white/80 text-primary shadow-xs backdrop-blur-md'
                  : 'text-slate-700 hover:bg-white/60 hover:text-slate-950'
              }`
            }
          />
          <SearchButton
            ctx={ctx}
            className="rounded-full text-slate-700 hover:bg-white/65 hover:text-slate-950"
          />
        </nav>
        <div className="flex shrink-0 items-center gap-1.5">
          <SearchButton
            ctx={ctx}
            className="rounded-full text-slate-700 hover:bg-white/65 xl:hidden"
          />
          <Link
            to={portalHref(ctx)}
            className="hidden h-9 items-center rounded-full border border-white/60 bg-white/55 px-3.5 text-xs font-semibold text-slate-800 backdrop-blur-md transition-colors hover:bg-white/85 md:inline-flex"
          >
            Portal Siswa
          </Link>
          <Link
            to={loginHref(ctx)}
            className="hidden h-9 items-center rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90 md:inline-flex"
          >
            Masuk
          </Link>
          <MobileMenu ctx={ctx} triggerClassName="rounded-full md:inline-flex xl:hidden" />
        </div>
      </div>
    </header>
  );
}

export function LiquidGlassFooter({ ctx }: { ctx: ShellContext }) {
  const groups = footerGroups(ctx);
  const link = 'text-slate-600 hover:text-primary';
  return (
    <footer id="kontak" className="mt-10 scroll-mt-20 px-3 pb-4">
      <div className="mx-auto max-w-6xl overflow-hidden rounded-[2rem] border border-white/70 bg-white/65 shadow-[0_12px_40px_rgba(15,23,42,0.08)] backdrop-blur-2xl">
        <div className="grid grid-cols-1 gap-8 px-6 py-10 sm:grid-cols-2 sm:px-10 lg:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <LogoMark ctx={ctx} className="size-10 rounded-full" />
              <span className="font-bold tracking-tight text-slate-900">{ctx.schoolName}</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-600">{ctx.tagline}</p>
          </div>
          <LinkColumn title="Profil" links={groups.profile} linkClassName={link} />
          <LinkColumn
            title={groups.directory.length > 0 ? 'Direktori' : 'Layanan'}
            links={groups.directory.length > 0 ? groups.directory : groups.services}
            linkClassName={link}
          />
          <div className="flex flex-col gap-2.5">
            <div className="text-sm font-semibold text-slate-900">Hubungi Kami</div>
            <ContactList ctx={ctx} iconClassName="text-primary" className="text-slate-600" />
          </div>
        </div>
        <div className="border-t border-white/70 px-6 py-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-xs text-slate-600 sm:px-10">
          <SiteCopyright ctx={ctx} />
        </div>
      </div>
    </footer>
  );
}

export function DarkTechHeader({ ctx }: { ctx: ShellContext }) {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-800/90 bg-zinc-950/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Link to={ctx.home} className="flex min-h-10 min-w-0 items-center gap-2.5">
          <LogoMark ctx={ctx} className="size-9 rounded-lg border border-zinc-700" />
          <span className="truncate font-mono text-sm font-bold tracking-tight text-white sm:text-base">
            {ctx.schoolName}
          </span>
        </Link>
        <nav aria-label="Navigasi utama" className="hidden shrink-0 items-center gap-1 xl:flex">
          <NavLinks
            ctx={ctx}
            className="flex items-center gap-0.5"
            linkClassName={(active) =>
              `inline-flex min-h-9 items-center rounded-md px-3 text-sm font-medium transition-colors ${
                active
                  ? 'bg-zinc-800 text-white'
                  : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100'
              }`
            }
          />
          <SearchButton
            ctx={ctx}
            className="rounded-md text-zinc-400 hover:bg-zinc-900 hover:text-white"
          />
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <SearchButton
            ctx={ctx}
            className="rounded-md text-zinc-400 hover:bg-zinc-900 xl:hidden"
          />
          <Link
            to={portalHref(ctx)}
            className="hidden h-9 items-center rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-700 hover:text-white md:inline-flex"
          >
            Portal Siswa
          </Link>
          <Link
            to={loginHref(ctx)}
            className="hidden h-9 items-center rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-[0_0_20px_color-mix(in_srgb,var(--primary)_40%,transparent)] hover:bg-primary/90 md:inline-flex"
          >
            Masuk
          </Link>
          <MobileMenu
            ctx={ctx}
            triggerClassName="rounded-md text-zinc-200 hover:bg-zinc-900 md:inline-flex xl:hidden"
          />
        </div>
      </div>
    </header>
  );
}

export function DarkTechFooter({ ctx }: { ctx: ShellContext }) {
  const groups = footerGroups(ctx);
  const link = 'text-zinc-400 hover:text-white';
  return (
    <footer
      id="kontak"
      className="mt-12 scroll-mt-20 border-t border-zinc-800 bg-zinc-950 text-zinc-300"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <LogoMark ctx={ctx} className="size-9 rounded-lg border border-zinc-800" />
            <span className="font-mono font-bold text-white">{ctx.schoolName}</span>
          </div>
          <p className="text-xs leading-relaxed text-zinc-400">{ctx.tagline}</p>
        </div>
        <LinkColumn title="Profil" links={groups.profile} linkClassName={link} />
        <LinkColumn
          title={groups.directory.length > 0 ? 'Direktori' : 'Layanan'}
          links={groups.directory.length > 0 ? groups.directory : groups.services}
          linkClassName={link}
        />
        <div className="flex flex-col gap-2.5">
          <div className="text-sm font-semibold text-white">Kontak</div>
          <ContactList ctx={ctx} iconClassName="text-primary" className="text-zinc-400" />
        </div>
      </div>
      <div className="border-t border-zinc-800/80 px-4 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-xs text-zinc-500">
        <div className="mx-auto max-w-6xl">
          <SiteCopyright ctx={ctx} />
        </div>
      </div>
    </footer>
  );
}

export function EditorialHeader({ ctx }: { ctx: ShellContext }) {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-[#fcfcfb]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Link to={ctx.home} className="flex min-h-10 min-w-0 items-center gap-2.5">
          <LogoMark ctx={ctx} className="size-8 rounded-none" />
          <span className="truncate font-serif text-base font-semibold tracking-tight text-zinc-950 sm:text-lg">
            {ctx.schoolName}
          </span>
        </Link>
        <nav aria-label="Navigasi utama" className="hidden shrink-0 items-center gap-1 xl:flex">
          <NavLinks
            ctx={ctx}
            className="flex items-center gap-1"
            linkClassName={(active) =>
              `inline-flex min-h-9 items-center border-b-2 px-2.5 text-sm font-medium transition-colors ${
                active
                  ? 'border-zinc-950 text-zinc-950'
                  : 'border-transparent text-zinc-600 hover:border-zinc-300 hover:text-zinc-950'
              }`
            }
          />
          <SearchButton ctx={ctx} className="rounded-none text-zinc-600 hover:text-zinc-950" />
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <SearchButton ctx={ctx} className="rounded-none text-zinc-600 xl:hidden" />
          <Link
            to={portalHref(ctx)}
            className="hidden h-9 items-center border border-zinc-300 px-3.5 text-xs font-medium text-zinc-900 transition-colors hover:border-zinc-950 md:inline-flex"
          >
            Portal Siswa
          </Link>
          <Link
            to={loginHref(ctx)}
            className="hidden h-9 items-center bg-zinc-950 px-4 text-xs font-semibold text-white transition-colors hover:bg-primary md:inline-flex"
          >
            Masuk
          </Link>
          <MobileMenu ctx={ctx} triggerClassName="rounded-none md:inline-flex xl:hidden" />
        </div>
      </div>
    </header>
  );
}

export function EditorialFooter({ ctx }: { ctx: ShellContext }) {
  const groups = footerGroups(ctx);
  const link = 'text-zinc-600 hover:text-zinc-950';
  return (
    <footer
      id="kontak"
      className="mt-12 scroll-mt-20 border-t border-zinc-200 bg-[#fcfcfb] text-zinc-900"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2">
          <div className="font-serif text-lg font-semibold">{ctx.schoolName}</div>
          <p className="text-xs leading-relaxed text-zinc-600">{ctx.tagline}</p>
        </div>
        <LinkColumn title="Profil" links={groups.profile} linkClassName={link} />
        <LinkColumn
          title={groups.directory.length > 0 ? 'Direktori' : 'Layanan'}
          links={groups.directory.length > 0 ? groups.directory : groups.services}
          linkClassName={link}
        />
        <div className="flex flex-col gap-2.5">
          <div className="text-sm font-semibold">Kontak</div>
          <ContactList ctx={ctx} iconClassName="text-zinc-900" className="text-zinc-600" />
        </div>
      </div>
      <div className="border-t border-zinc-200 px-4 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-xs text-zinc-500">
        <div className="mx-auto max-w-6xl">
          <SiteCopyright ctx={ctx} />
        </div>
      </div>
    </footer>
  );
}

export function NeoPopHeader({ ctx }: { ctx: ShellContext }) {
  return (
    <header className="sticky top-0 z-30 border-b-2 border-zinc-900 bg-[#fffdf4]">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Link to={ctx.home} className="flex min-h-10 min-w-0 items-center gap-2.5">
          <LogoMark
            ctx={ctx}
            className="size-9 rounded-xl border-2 border-zinc-900 shadow-[2px_2px_0_0_#18181b]"
          />
          <span className="truncate text-base font-black tracking-tight text-zinc-950">
            {ctx.schoolName}
          </span>
        </Link>
        <nav aria-label="Navigasi utama" className="hidden shrink-0 items-center gap-1 xl:flex">
          <NavLinks
            ctx={ctx}
            className="flex items-center gap-1"
            linkClassName={(active) =>
              `inline-flex min-h-9 items-center rounded-lg px-3 text-sm font-bold transition-all ${
                active
                  ? 'border-2 border-zinc-900 bg-sidebar-primary text-zinc-950 shadow-[2px_2px_0_0_#18181b]'
                  : 'text-zinc-800 hover:bg-sidebar-primary/30'
              }`
            }
          />
          <SearchButton
            ctx={ctx}
            className="rounded-lg text-zinc-900 hover:bg-sidebar-primary/30"
          />
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <SearchButton ctx={ctx} className="rounded-lg text-zinc-900 xl:hidden" />
          <Link
            to={portalHref(ctx)}
            className="hidden h-9 items-center rounded-lg border-2 border-zinc-900 bg-white px-3.5 text-xs font-extrabold text-zinc-950 shadow-[2px_2px_0_0_#18181b] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 md:inline-flex"
          >
            Portal Siswa
          </Link>
          <Link
            to={loginHref(ctx)}
            className="hidden h-9 items-center rounded-lg border-2 border-zinc-900 bg-primary px-4 text-xs font-extrabold text-primary-foreground shadow-[2px_2px_0_0_#18181b] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 md:inline-flex"
          >
            Masuk
          </Link>
          <MobileMenu
            ctx={ctx}
            triggerClassName="rounded-lg border-2 border-zinc-900 bg-white md:inline-flex xl:hidden"
          />
        </div>
      </div>
    </header>
  );
}

export function NeoPopFooter({ ctx }: { ctx: ShellContext }) {
  const groups = footerGroups(ctx);
  const link = 'font-medium text-zinc-800 hover:text-primary';
  return (
    <footer
      id="kontak"
      className="mt-12 scroll-mt-20 border-t-2 border-zinc-900 bg-sidebar-primary/20 text-zinc-950"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2.5">
          <div className="text-lg font-black">{ctx.schoolName}</div>
          <p className="text-xs font-medium text-zinc-800">{ctx.tagline}</p>
        </div>
        <LinkColumn title="Profil" links={groups.profile} linkClassName={link} />
        <LinkColumn
          title={groups.directory.length > 0 ? 'Direktori' : 'Layanan'}
          links={groups.directory.length > 0 ? groups.directory : groups.services}
          linkClassName={link}
        />
        <div className="flex flex-col gap-2.5">
          <div className="text-sm font-black">Kontak</div>
          <ContactList ctx={ctx} iconClassName="text-zinc-950" className="text-zinc-800" />
        </div>
      </div>
      <div className="border-t-2 border-zinc-900 bg-white px-4 py-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-xs font-semibold text-zinc-800">
        <div className="mx-auto max-w-6xl">
          <SiteCopyright ctx={ctx} />
        </div>
      </div>
    </footer>
  );
}
