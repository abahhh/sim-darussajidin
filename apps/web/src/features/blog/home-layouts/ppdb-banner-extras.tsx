import { Check, Clock } from 'lucide-react';
import { useEffect, useState } from 'react';

function daysUntil(isoDate: string | null | undefined): number | null {
  if (!isoDate) return null;
  const diff = new Date(isoDate).getTime() - Date.now();
  if (!Number.isFinite(diff) || diff < 0) return null;
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

const STEPS = [
  { no: '1', label: 'Daftar Online' },
  { no: '2', label: 'Unggah Berkas' },
  { no: '3', label: 'Verifikasi & Seleksi' },
  { no: '4', label: 'Daftar Ulang' },
];

export function PpdbCountdownBadge({
  endDate,
  tone = 'dark',
}: {
  endDate?: string | null;
  tone?: 'dark' | 'light';
}) {
  const days = daysUntil(endDate);
  if (days === null) return null;
  return (
    <span
      className={
        tone === 'dark'
          ? 'mb-3 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm'
          : 'mb-3 inline-flex items-center gap-1.5 rounded-full border border-foreground/15 bg-foreground/8 px-3 py-1 text-xs font-semibold text-foreground'
      }
    >
      <Clock className="size-3.5" aria-hidden="true" />
      {days === 0 ? 'Ditutup hari ini' : `Tersisa ${days} hari lagi`}
    </span>
  );
}

export function PpdbStepsStrip({
  show,
  tone = 'dark',
}: {
  show?: boolean;
  tone?: 'dark' | 'light';
}) {
  // 1..5 = langkah 1..4 muncul satu per satu, step 5 jeda sebentar saat semua sudah tampil
  const [visibleCount, setVisibleCount] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? STEPS.length
      : 0,
  );

  useEffect(() => {
    if (show === false) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setVisibleCount((prev) => (prev >= STEPS.length + 2 ? 0 : prev + 1));
    }, 650);
    return () => window.clearInterval(timer);
  }, [show]);

  if (show === false) return null;

  const isDark = tone === 'dark';

  return (
    <ol className="mx-auto mt-6 grid max-w-3xl grid-cols-2 gap-2.5 text-left sm:grid-cols-4 sm:gap-3">
      {STEPS.map((s, idx) => {
        const shown = idx < visibleCount;
        return (
          <li
            key={s.no}
            className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 transition-all duration-300 ${
              shown ? 'translate-x-0 opacity-100' : 'pointer-events-none -translate-x-4 opacity-0'
            } ${
              isDark
                ? 'border-white/30 bg-white/14 text-white backdrop-blur-sm'
                : 'border-primary/30 bg-background text-foreground shadow-xs'
            }`}
          >
            <span
              className={`flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                isDark ? 'bg-emerald-400 text-slate-950' : 'bg-emerald-600 text-white'
              }`}
            >
              <Check className="size-3.5 stroke-[2.75]" aria-hidden="true" />
            </span>
            <span className="min-w-0 text-xs leading-tight font-medium">{s.label}</span>
          </li>
        );
      })}
    </ol>
  );
}
