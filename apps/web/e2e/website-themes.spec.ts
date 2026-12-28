import { expect, test } from '@playwright/test';

import { loginAs } from './helpers.ts';

const ADMIN = 'admin@e2e.test';
const SITE_URL = '/site/smk-e2e';

const TINY_WEBP = 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=';

const PRESETS = [
  'classic',
  'modern-split',
  'portal',
  'vocational',
  'madrasah',
  'minimal',
  'playful',
  'prestige',
  'nature',
  'gradient',
  'pkbm',
  'bento',
  'liquid-glass',
  'dark-tech',
  'editorial',
  'neo-pop',
] as const;

test.describe('Audit 12 Tema Website & Hero Section (Playwright E2E)', () => {
  test('semua 12 tema memuat hero image multi-slide, judul tidak tertutup, dan ukuran layar sesuai', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await loginAs(page, ADMIN);

    const meRes = await page.request.get('/api/auth/me');
    const meJson = (await meRes.json()) as {
      school?: { id: string };
      data?: { school?: { id: string } };
    };
    const schoolId = meJson.data?.school?.id ?? meJson.school?.id;
    const headers: Record<string, string> = schoolId ? { 'X-School-Id': schoolId } : {};

    for (const preset of PRESETS) {
      const saveRes = await page.request.put('/api/blog/settings', {
        headers,
        data: {
          layoutPreset: preset,
          heroTitle: `Hero ${preset}`,
          heroSubtitle: 'Subjudul uji coba hero section full screen.',
          heroImageUrl: TINY_WEBP,
          heroImages: [TINY_WEBP],
        },
      });
      expect(
        saveRes.ok(),
        `save preset ${preset} failed: ${saveRes.status()} ${await saveRes.text()}`,
      ).toBe(true);

      await page.goto(SITE_URL, { waitUntil: 'networkidle' });

      const heroScreen = page.locator('[data-hero-screen]').first();
      await expect(heroScreen, `${preset}: [data-hero-screen] visible`).toBeVisible();

      const h1 = heroScreen.locator('h1').first();
      await expect(h1, `${preset}: h1 visible`).toBeVisible();
      await expect(h1).toContainText(`Hero ${preset}`);

      // Verify hero image is rendered with real height (not collapsed)
      const heroImg = heroScreen.locator('img').first();
      await expect(heroImg, `${preset}: hero img visible`).toBeVisible();
      const imgBox = await heroImg.boundingBox();
      expect(imgBox?.height ?? 0, `${preset}: hero img height >= 140`).toBeGreaterThanOrEqual(140);

      // Verify h1 is NOT covered by slideshow z-index
      const h1Covered = await h1.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const topEl = document.elementFromPoint(cx, cy);
        return topEl ? !el.contains(topEl) && !topEl.contains(el) : true;
      });
      expect(h1Covered, `${preset}: h1 should not be covered by slideshow`).toBe(false);

      // Verify hero screen fits reasonably around 100svh (not pushed way off or tiny)
      const screenBox = await heroScreen.boundingBox();
      expect(screenBox?.height ?? 0, `${preset}: hero screen height >= 450`).toBeGreaterThanOrEqual(
        450,
      );

      // Verify site-wide theme attribute is active on shell
      await expect(page.locator(`[data-site-theme="${preset}"]`).first()).toBeVisible();
    }

    // Verify subpage (/blog) inherits active theme (neo-pop was last saved)
    await page.goto(`${SITE_URL}/blog`, { waitUntil: 'networkidle' });
    await expect(page.locator('[data-site-theme="neo-pop"]').first()).toBeVisible();

    // Verify Video Profil, Testimoni, FAQ & per-section Home toggles
    const extrasRes = await page.request.put('/api/blog/settings', {
      headers,
      data: {
        showProfileVideoOnHome: true,
        profileVideoTitle: 'Tur Virtual Sekolah',
        profileVideoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        showTestimonialsOnHome: true,
        testimonials: [
          { id: 't1', name: 'Budi Alumni', role: 'Alumni 2024', quote: 'Sekolahnya luar biasa!' },
        ],
        showFaqOnHome: true,
        faqs: [{ id: 'f1', question: 'Apakah ada beasiswa?', answer: 'Ya, tersedia beasiswa.' }],
      },
    });
    expect(extrasRes.ok()).toBe(true);

    await page.goto(SITE_URL, { waitUntil: 'networkidle' });
    await expect(page.getByText('Tur Virtual Sekolah')).toBeVisible();
    await expect(page.getByText('Budi Alumni')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Apakah ada beasiswa?' })).toBeVisible();

    // Toggle FAQ off and verify it hides cleanly
    await page.request.put('/api/blog/settings', {
      headers,
      data: {
        showFaqOnHome: false,
        showAlumniPublic: true,
        featuredAlumni: [
          {
            id: 'al-e2e-1',
            name: 'Rizky Alumni E2E',
            graduationYear: '2024',
            activity: 'WORKING',
            institution: 'PT Telkom Akses',
            position: 'Network Engineer',
          },
        ],
      },
    });
    await page.goto(SITE_URL, { waitUntil: 'networkidle' });
    await expect(page.getByRole('button', { name: 'Apakah ada beasiswa?' })).toHaveCount(0);

    // Verify public /alumni directory page renders cleanly
    await page.goto(`${SITE_URL}/alumni`, { waitUntil: 'networkidle' });
    await expect(page.getByText('Direktori & Sebaran Alumni')).toBeVisible();
    await expect(page.getByText('Rizky Alumni E2E')).toBeVisible();
    await expect(page.getByText('PT Telkom Akses')).toBeVisible();

    expect(errors).toEqual([]);
  });
});
