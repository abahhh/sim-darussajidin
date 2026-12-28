import { Trash2 } from 'lucide-react';
import { useState } from 'react';

import { useConfirm } from '@/components/confirm-dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { DateInput } from '@/components/ui/date-input';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import { usePklMutations } from '../hooks';
import type { PklOptions, PklPeriod } from '../types';
import {
  pklDialogContentLg,
  pklDialogFooter,
  pklDialogForm,
  pklDialogHeader,
} from './dialog-mobile';

export function PklPeriodDialog({
  open,
  onOpenChange,
  editPeriod,
  academicYears,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editPeriod: PklPeriod | null;
  academicYears: PklOptions['academicYears'];
}) {
  const m = usePklMutations();
  const confirm = useConfirm();
  const [ayId, setAyId] = useState(
    editPeriod?.academicYearId ??
      academicYears.find((a) => a.isActive)?.id ??
      academicYears[0]?.id ??
      '',
  );
  const [name, setName] = useState(editPeriod?.name ?? '');
  const [start, setStart] = useState(editPeriod ? editPeriod.startDate.slice(0, 10) : '');
  const [end, setEnd] = useState(editPeriod ? editPeriod.endDate.slice(0, 10) : '');
  const [active, setActive] = useState(editPeriod?.isActive ?? true);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={pklDialogContentLg}>
        <DialogHeader className={pklDialogHeader}>
          <DialogTitle>{editPeriod ? 'Edit Periode PKL' : 'Tambah Periode PKL'}</DialogTitle>
        </DialogHeader>
        <form
          className={`grid gap-3 ${pklDialogForm}`}
          onSubmit={(e) => {
            e.preventDefault();
            const body = {
              academicYearId: ayId,
              name,
              startDate: start,
              endDate: end,
              isActive: active,
            };
            if (editPeriod) {
              m.updatePeriod.mutate(
                { id: editPeriod.id, body },
                { onSuccess: () => onOpenChange(false) },
              );
            } else {
              m.createPeriod.mutate(body, { onSuccess: () => onOpenChange(false) });
            }
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="period-academic-year">Tahun Ajaran</Label>
            <Select value={ayId} onValueChange={setAyId}>
              <SelectTrigger id="period-academic-year" className="w-full">
                <SelectValue placeholder="Pilih tahun ajaran" />
              </SelectTrigger>
              <SelectContent>
                {academicYears.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="period-name">Nama Periode / Gelombang</Label>
            <Input
              id="period-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: PKL Gelombang 1 2026/2027"
              required
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 [&>*]:min-w-0">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="period-start">Tanggal Mulai</Label>
              <DateInput
                id="period-start"
                value={start}
                onChange={(e) => setStart(e.target.value)}
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="period-end">Tanggal Selesai</Label>
              <DateInput
                id="period-end"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
                required
              />
            </div>
          </div>
          {editPeriod && (
            <label
              htmlFor="period-active"
              className="flex cursor-pointer items-center justify-between rounded-md border px-3 py-2"
            >
              <span className="text-sm font-medium">Periode Aktif</span>
              <Checkbox
                id="period-active"
                checked={active}
                onCheckedChange={(v) => setActive(v === true)}
              />
            </label>
          )}
          <DialogFooter className={pklDialogFooter}>
            {editPeriod && (
              <Button
                type="button"
                variant="destructive"
                className="sm:mr-auto"
                disabled={m.deletePeriod.isPending}
                onClick={async () => {
                  const ok = await confirm({
                    title: `Hapus periode "${editPeriod.name}"?`,
                    description:
                      'Periode hanya dapat dihapus jika belum memiliki penempatan siswa.',
                    confirmLabel: 'Hapus',
                    destructive: true,
                  });
                  if (!ok) return;
                  m.deletePeriod.mutate(editPeriod.id, {
                    onSuccess: () => onOpenChange(false),
                  });
                }}
              >
                <Trash2 className="mr-1.5 size-4" />
                Hapus
              </Button>
            )}
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={m.createPeriod.isPending || m.updatePeriod.isPending}>
              Simpan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
