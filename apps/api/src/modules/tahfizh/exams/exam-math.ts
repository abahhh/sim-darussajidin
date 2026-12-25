// Darussajidin convention: 30 juz, exactly 20 pages per juz, starting at page 2.
export function juzPages(juz: number): number[] {
  return Array.from({ length: 20 }, (_, index) => (juz - 1) * 20 + 2 + index);
}

export function summarize(scores: readonly number[]) {
  const count = scores.length;
  const sum = scores.reduce((a, b) => a + b, 0);
  return { count, sum, average: count ? Math.round(sum * 100 / count) / 100 : null };
}

export function examResult(juz: number, scores: readonly { page: number; score: number }[]) {
  const byPage = new Map(scores.map((s) => [s.page, s.score]));
  const pages = juzPages(juz).map((page) => ({ page, score: byPage.get(page) ?? null }));
  const summary = (j: number) => summarize(juzPages(j).flatMap((p) => byPage.has(p) ? [byPage.get(p)!] : []));
  return {
    juz, pages, juzSummary: summary(juz), overall: summarize([...byPage.values()]),
    juzSummaries: Array.from({ length: 30 }, (_, i) => ({ juz: i + 1, ...summary(i + 1) })),
  };
}
