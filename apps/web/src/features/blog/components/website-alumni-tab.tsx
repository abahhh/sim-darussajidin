import { ExternalLink, GraduationCap } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { TabsContent } from '@/components/ui/tabs';
import { siteBase } from '@/lib/site-host';

import type { WebsiteSettingsFormState } from './use-website-settings-form';

export function AlumniPublicTab({
  settings,
  canManage,
  schoolSlug,
}: {
  settings: WebsiteSettingsFormState;
  canManage: boolean;
  schoolSlug: string | null;
}) {
  const cfg = settings.initialConfig;
  const [showAlumniPublic, setShowAlumniPublic] = useState(cfg.showAlumniPublic ?? true);
  const [saving, setSaving] = useState(false);

  const toggleShow = async (next: boolean) => {
    setShowAlumniPublic(next);
    setSaving(true);
    try {
      await settings.savePatch(
        { showAlumniPublic: next },
        next ? 'Direktori Publik Alumni diaktifkan.' : 'Direktori Publik Alumni disembunyikan.',
      );
    } catch {
      setShowAlumniPublic(!next);
    } finally {
      setSaving(false);
    }
  };

  const publicUrl = schoolSlug ? `${siteBase(schoolSlug)}/alumni` : '/alumni';
  const featuredCount = cfg.featuredAlumni?.length ?? 0;

  return (
    <TabsContent value="alumni" forceMount className="mt-4 space-y-4 data-[state=inactive]:hidden">
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-base">
              <GraduationCap className="size-4 text-primary" />
              Direktori Publik Alumni (/alumni)
            </CardTitle>
            <CardDescription>
              Menampilkan daftar dan statistik sebaran lulusan (bekerja, kuliah, wirausaha) di
              halaman publik <code>/alumni</code> dan dropdown menu <strong>Profil</strong>.
            </CardDescription>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
            <Checkbox
              checked={showAlumniPublic}
              onCheckedChange={(v) => void toggleShow(v === true)}
              disabled={!canManage || saving}
            />
            <span>Tampilkan di Website Publik</span>
          </label>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-muted-foreground">
          <div className="space-y-2 rounded-lg border border-border/70 bg-muted/20 p-4">
            <p className="font-medium text-foreground">Sumber Data &amp; Privasi</p>
            <ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed">
              <li>
                Data diambil otomatis dari catatan <strong>Tracer Study Alumni</strong> sekolah
                (serta {featuredCount} data alumni unggulan bawaan jika belum ada isian tracer).
              </li>
              <li>
                Demi privasi, hanya{' '}
                <strong>nama, angkatan, status aktivitas, dan instansi/posisi</strong> yang
                ditampilkan — nomor HP, email, dan catatan pribadi tidak pernah dipublikasikan.
              </li>
              <li>
                Jika dinonaktifkan, halaman <code>/alumni</code> dan tautan menu{' '}
                <strong>Direktori Alumni</strong> di navigasi website otomatis disembunyikan.
              </li>
            </ul>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <a href={publicUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="mr-1.5 size-4" />
                Lihat Halaman /alumni
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>
    </TabsContent>
  );
}
