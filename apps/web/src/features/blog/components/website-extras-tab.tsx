import {
  HelpCircle,
  Image as ImageIcon,
  MessageSquareQuote,
  Pencil,
  Plus,
  Trash2,
  Video,
} from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TabsContent } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';

import { normalizeImageUrl, type WebsiteFaqItem, type WebsiteTestimonialItem } from '../types';
import { BlogMediaLibraryDialog } from './blog-media-library-dialog';
import type { WebsiteSettingsFormState } from './use-website-settings-form';

export function ExtrasTab({
  settings,
  canManage,
}: {
  settings: WebsiteSettingsFormState;
  canManage: boolean;
}) {
  const cfg = settings.initialConfig;
  const [showVideo, setShowVideo] = useState(cfg.showProfileVideoOnHome ?? true);
  const [videoTitle, setVideoTitle] = useState(cfg.profileVideoTitle ?? '');
  const [videoUrl, setVideoUrl] = useState(cfg.profileVideoUrl ?? '');
  const [showPpdbSteps, setShowPpdbSteps] = useState(cfg.showPpdbStepsOnHome ?? true);
  const [showTestimonials, setShowTestimonials] = useState(cfg.showTestimonialsOnHome ?? true);
  const [testimonials, setTestimonials] = useState<WebsiteTestimonialItem[]>(
    () => cfg.testimonials ?? [],
  );
  const [showFaq, setShowFaq] = useState(cfg.showFaqOnHome ?? true);
  const [faqs, setFaqs] = useState<WebsiteFaqItem[]>(() => cfg.faqs ?? []);
  const [saving, setSaving] = useState(false);

  // Testimonial popup state
  const [tmDialog, setTmDialog] = useState(false);
  const [tmEditId, setTmEditId] = useState<string | null>(null);
  const [tmName, setTmName] = useState('');
  const [tmRole, setTmRole] = useState('');
  const [tmQuote, setTmQuote] = useState('');
  const [tmPhoto, setTmPhoto] = useState<string | null>(null);
  const [mediaOpen, setMediaOpen] = useState(false);

  // FAQ popup state
  const [faqDialog, setFaqDialog] = useState(false);
  const [faqEditId, setFaqEditId] = useState<string | null>(null);
  const [faqQuestion, setFaqQuestion] = useState('');
  const [faqAnswer, setFaqAnswer] = useState('');

  const persist = async (
    patch: Parameters<WebsiteSettingsFormState['savePatch']>[0],
    msg: string,
  ) => {
    setSaving(true);
    try {
      await settings.savePatch(patch, msg);
    } finally {
      setSaving(false);
    }
  };

  const openTmPopup = (item: WebsiteTestimonialItem | null) => {
    setTmEditId(item?.id ?? null);
    setTmName(item?.name ?? '');
    setTmRole(item?.role ?? '');
    setTmQuote(item?.quote ?? '');
    setTmPhoto(item?.photoUrl ?? null);
    setTmDialog(true);
  };

  const saveTmPopup = async (e: React.FormEvent) => {
    e.preventDefault();
    const entry: WebsiteTestimonialItem = {
      id: tmEditId ?? `tm-${Date.now()}`,
      name: tmName.trim(),
      role: tmRole.trim(),
      quote: tmQuote.trim(),
      photoUrl: tmPhoto?.trim() || null,
    };
    if (!entry.name || !entry.quote) return;
    const next = tmEditId
      ? testimonials.map((x) => (x.id === tmEditId ? entry : x))
      : [...testimonials, entry];
    setTestimonials(next);
    await persist(
      { testimonials: next },
      tmEditId ? 'Testimoni diperbarui.' : 'Testimoni ditambahkan.',
    );
    setTmDialog(false);
  };

  const deleteTm = async (id: string) => {
    const next = testimonials.filter((x) => x.id !== id);
    setTestimonials(next);
    await persist({ testimonials: next }, 'Testimoni dihapus.');
  };

  const openFaqPopup = (item: WebsiteFaqItem | null) => {
    setFaqEditId(item?.id ?? null);
    setFaqQuestion(item?.question ?? '');
    setFaqAnswer(item?.answer ?? '');
    setFaqDialog(true);
  };

  const saveFaqPopup = async (e: React.FormEvent) => {
    e.preventDefault();
    const entry: WebsiteFaqItem = {
      id: faqEditId ?? `faq-${Date.now()}`,
      question: faqQuestion.trim(),
      answer: faqAnswer.trim(),
    };
    if (!entry.question || !entry.answer) return;
    const next = faqEditId ? faqs.map((x) => (x.id === faqEditId ? entry : x)) : [...faqs, entry];
    setFaqs(next);
    await persist({ faqs: next }, faqEditId ? 'FAQ diperbarui.' : 'FAQ ditambahkan.');
    setFaqDialog(false);
  };

  const deleteFaq = async (id: string) => {
    const next = faqs.filter((x) => x.id !== id);
    setFaqs(next);
    await persist({ faqs: next }, 'FAQ dihapus.');
  };

  return (
    <TabsContent value="extras" className="mt-4 space-y-4">
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-base">
              <Video className="size-4 text-primary" />
              Video Profil Sekolah (YouTube)
            </CardTitle>
            <CardDescription>
              Tempel link YouTube profil sekolah atau virtual tour. Hanya tampil jika link diisi.
            </CardDescription>
          </div>
          <label className="flex shrink-0 cursor-pointer items-center gap-2 text-xs font-medium">
            <Checkbox
              checked={showVideo}
              onCheckedChange={(v) => {
                const next = v === true;
                setShowVideo(next);
                void persist({ showProfileVideoOnHome: next }, 'Pengaturan video disimpan.');
              }}
              disabled={!canManage || saving}
            />
            <span>Tampilkan di Beranda</span>
          </label>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="profile-video-title">Judul Seksi (opsional)</Label>
              <Input
                id="profile-video-title"
                value={videoTitle}
                onChange={(e) => setVideoTitle(e.target.value)}
                placeholder="Mengenal Lebih Dekat Sekolah Kami"
                disabled={!canManage}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="profile-video-url">Link Video YouTube</Label>
              <Input
                id="profile-video-url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                disabled={!canManage}
              />
            </div>
          </div>
          {canManage && (
            <div className="flex justify-end">
              <Button
                type="button"
                size="sm"
                disabled={saving}
                onClick={() =>
                  void persist(
                    {
                      showProfileVideoOnHome: showVideo,
                      profileVideoTitle: videoTitle.trim(),
                      profileVideoUrl: videoUrl.trim(),
                    },
                    'Video profil disimpan.',
                  )
                }
              >
                Simpan Video
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div className="space-y-1">
            <CardTitle className="text-base">Alur SPMB 4 Langkah &amp; Hitung Mundur</CardTitle>
            <CardDescription>
              Menampilkan 4 langkah pendaftaran + sisa hari penutupan otomatis dari gelombang SPMB
              yang sedang dibuka.
            </CardDescription>
          </div>
          <label className="flex shrink-0 cursor-pointer items-center gap-2 text-xs font-medium">
            <Checkbox
              checked={showPpdbSteps}
              onCheckedChange={(v) => {
                const next = v === true;
                setShowPpdbSteps(next);
                void persist({ showPpdbStepsOnHome: next }, 'Pengaturan Alur SPMB disimpan.');
              }}
              disabled={!canManage || saving}
            />
            <span>Tampilkan di Beranda</span>
          </label>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-base">
              <MessageSquareQuote className="size-4 text-primary" />
              Testimoni Alumni / Orang Tua ({testimonials.length})
            </CardTitle>
            <CardDescription>
              Kutipan singkat alumni atau orang tua untuk membangun kepercayaan calon pendaftar.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
              <Checkbox
                checked={showTestimonials}
                onCheckedChange={(v) => {
                  const next = v === true;
                  setShowTestimonials(next);
                  void persist({ showTestimonialsOnHome: next }, 'Pengaturan testimoni disimpan.');
                }}
                disabled={!canManage || saving}
              />
              <span>Tampilkan di Beranda</span>
            </label>
            {canManage && testimonials.length < 12 && (
              <Button type="button" size="sm" onClick={() => openTmPopup(null)}>
                <Plus className="mr-1.5 size-4" />
                Tambah Testimoni
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {testimonials.length === 0 ? (
            <p className="text-sm text-muted-foreground">Belum ada testimoni.</p>
          ) : (
            testimonials.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 rounded-lg border p-3.5"
              >
                <div className="flex min-w-0 items-start gap-3">
                  {item.photoUrl && (
                    <img
                      src={normalizeImageUrl(item.photoUrl)}
                      alt={item.name}
                      className="size-10 shrink-0 rounded-full object-cover"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="text-sm font-semibold">{item.name}</div>
                    {item.role && <div className="text-xs text-muted-foreground">{item.role}</div>}
                    <p className="mt-1 line-clamp-2 text-sm text-foreground/85">
                      &ldquo;{item.quote}&rdquo;
                    </p>
                  </div>
                </div>
                {canManage && (
                  <div className="flex shrink-0 gap-1">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      title="Ubah"
                      onClick={() => openTmPopup(item)}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      title="Hapus"
                      className="text-destructive"
                      onClick={() => void deleteTm(item.id)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-base">
              <HelpCircle className="size-4 text-primary" />
              FAQ Singkat ({faqs.length})
            </CardTitle>
            <CardDescription>
              Pertanyaan yang sering diajukan orang tua/calon siswa agar mengurangi chat berulang.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
              <Checkbox
                checked={showFaq}
                onCheckedChange={(v) => {
                  const next = v === true;
                  setShowFaq(next);
                  void persist({ showFaqOnHome: next }, 'Pengaturan FAQ disimpan.');
                }}
                disabled={!canManage || saving}
              />
              <span>Tampilkan di Beranda</span>
            </label>
            {canManage && faqs.length < 15 && (
              <Button type="button" size="sm" onClick={() => openFaqPopup(null)}>
                <Plus className="mr-1.5 size-4" />
                Tambah FAQ
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {faqs.length === 0 ? (
            <p className="text-sm text-muted-foreground">Belum ada FAQ.</p>
          ) : (
            faqs.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 rounded-lg border p-3.5"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold">{item.question}</div>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{item.answer}</p>
                </div>
                {canManage && (
                  <div className="flex shrink-0 gap-1">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      title="Ubah"
                      onClick={() => openFaqPopup(item)}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      title="Hapus"
                      className="text-destructive"
                      onClick={() => void deleteFaq(item.id)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Dialog open={tmDialog} onOpenChange={setTmDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{tmEditId ? 'Ubah Testimoni' : 'Tambah Testimoni'}</DialogTitle>
          </DialogHeader>
          <form className="space-y-3" onSubmit={(e) => void saveTmPopup(e)}>
            <div className="space-y-1.5">
              <Label htmlFor="tm-name">Nama</Label>
              <Input
                id="tm-name"
                value={tmName}
                onChange={(e) => setTmName(e.target.value)}
                placeholder="Mis. Ahmad Fauzi"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tm-role">Peran / Angkatan</Label>
              <Input
                id="tm-role"
                value={tmRole}
                onChange={(e) => setTmRole(e.target.value)}
                placeholder="Mis. Alumni 2024 — PT Telkom / Wali Murid"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tm-quote">Kutipan Testimoni</Label>
              <Textarea
                id="tm-quote"
                rows={3}
                value={tmQuote}
                onChange={(e) => setTmQuote(e.target.value)}
                placeholder="Tulis kutipan testimoni..."
                required
              />
            </div>
            <div className="flex items-center gap-2">
              {tmPhoto && (
                <img
                  src={normalizeImageUrl(tmPhoto)}
                  alt={tmName}
                  className="size-9 rounded-full object-cover"
                />
              )}
              <Button type="button" size="sm" variant="outline" onClick={() => setMediaOpen(true)}>
                <ImageIcon className="mr-1.5 size-3.5" />
                {tmPhoto ? 'Ganti Foto' : 'Pilih Foto (opsional)'}
              </Button>
              {tmPhoto && (
                <Button type="button" size="sm" variant="ghost" onClick={() => setTmPhoto(null)}>
                  Hapus Foto
                </Button>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setTmDialog(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={saving}>
                Simpan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={faqDialog} onOpenChange={setFaqDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{faqEditId ? 'Ubah FAQ' : 'Tambah FAQ'}</DialogTitle>
          </DialogHeader>
          <form className="space-y-3" onSubmit={(e) => void saveFaqPopup(e)}>
            <div className="space-y-1.5">
              <Label htmlFor="faq-question">Pertanyaan</Label>
              <Input
                id="faq-question"
                value={faqQuestion}
                onChange={(e) => setFaqQuestion(e.target.value)}
                placeholder="Mis. Kapan pendaftaran siswa baru dibuka?"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="faq-answer">Jawaban</Label>
              <Textarea
                id="faq-answer"
                rows={3}
                value={faqAnswer}
                onChange={(e) => setFaqAnswer(e.target.value)}
                placeholder="Jawaban singkat dan jelas..."
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFaqDialog(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={saving}>
                Simpan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <BlogMediaLibraryDialog
        open={mediaOpen}
        onOpenChange={setMediaOpen}
        onSelect={(url) => {
          setTmPhoto(url);
          setMediaOpen(false);
        }}
      />
    </TabsContent>
  );
}
