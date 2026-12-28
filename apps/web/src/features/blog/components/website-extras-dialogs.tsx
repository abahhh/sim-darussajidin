import { Image as ImageIcon } from 'lucide-react';
import type { FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

import { normalizeImageUrl } from '../types';

export function TestimonialEditorDialog({
  open,
  onOpenChange,
  isEdit,
  name,
  onNameChange,
  role,
  onRoleChange,
  quote,
  onQuoteChange,
  photo,
  onClearPhoto,
  onOpenMedia,
  saving,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isEdit: boolean;
  name: string;
  onNameChange: (v: string) => void;
  role: string;
  onRoleChange: (v: string) => void;
  quote: string;
  onQuoteChange: (v: string) => void;
  photo: string | null;
  onClearPhoto: () => void;
  onOpenMedia: () => void;
  saving: boolean;
  onSubmit: (e: FormEvent) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Ubah Testimoni' : 'Tambah Testimoni'}</DialogTitle>
        </DialogHeader>
        <form className="space-y-3" onSubmit={onSubmit}>
          <div className="space-y-1.5">
            <Label htmlFor="tm-name">Nama</Label>
            <Input
              id="tm-name"
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
              placeholder="Mis. Ahmad Fauzi"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tm-role">Peran / Angkatan</Label>
            <Input
              id="tm-role"
              value={role}
              onChange={(e) => onRoleChange(e.target.value)}
              placeholder="Mis. Alumni 2024 — PT Telkom / Wali Murid"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tm-quote">Kutipan Testimoni</Label>
            <Textarea
              id="tm-quote"
              rows={3}
              value={quote}
              onChange={(e) => onQuoteChange(e.target.value)}
              placeholder="Tulis kutipan testimoni..."
              required
            />
          </div>
          <div className="flex items-center gap-2">
            {photo && (
              <img
                src={normalizeImageUrl(photo)}
                alt={name}
                className="size-9 rounded-full object-cover"
              />
            )}
            <Button type="button" size="sm" variant="outline" onClick={onOpenMedia}>
              <ImageIcon className="mr-1.5 size-3.5" />
              {photo ? 'Ganti Foto' : 'Pilih Foto (opsional)'}
            </Button>
            {photo && (
              <Button type="button" size="sm" variant="ghost" onClick={onClearPhoto}>
                Hapus Foto
              </Button>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={saving}>
              Simpan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function FaqEditorDialog({
  open,
  onOpenChange,
  isEdit,
  question,
  onQuestionChange,
  answer,
  onAnswerChange,
  saving,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isEdit: boolean;
  question: string;
  onQuestionChange: (v: string) => void;
  answer: string;
  onAnswerChange: (v: string) => void;
  saving: boolean;
  onSubmit: (e: FormEvent) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Ubah FAQ' : 'Tambah FAQ'}</DialogTitle>
        </DialogHeader>
        <form className="space-y-3" onSubmit={onSubmit}>
          <div className="space-y-1.5">
            <Label htmlFor="faq-question">Pertanyaan</Label>
            <Input
              id="faq-question"
              value={question}
              onChange={(e) => onQuestionChange(e.target.value)}
              placeholder="Mis. Kapan pendaftaran siswa baru dibuka?"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="faq-answer">Jawaban</Label>
            <Textarea
              id="faq-answer"
              rows={3}
              value={answer}
              onChange={(e) => onAnswerChange(e.target.value)}
              placeholder="Jawaban singkat dan jelas..."
              required
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={saving}>
              Simpan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
