import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CalendarPlus, Check, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useConfirm } from '@/hooks/use-confirm';
import { api } from '@/lib/api';

import { attendanceKeys, formatDateId, type Holiday } from '../api';

type GenerateHolidaysResponse = {
  year: number;
  created: Holiday[];
  createdCount: number;
  skippedCount: number;
  complete: boolean;
};

type HolidayGroup = {
  key: string;
  ids: string[];
  startDate: string;
  endDate: string;
  name: string;
};

const SKB_PRESET_YEARS = new Set([2026, 2027]);

function isNextDay(prevYmd: string, nextYmd: string): boolean {
  const [py, pm, pd] = prevYmd.split('-').map(Number);
  const [ny, nm, nd] = nextYmd.split('-').map(Number);
  const prevUtc = Date.UTC(py, pm - 1, pd);
  const nextUtc = Date.UTC(ny, nm - 1, nd);
  return nextUtc - prevUtc === 86_400_000;
}

function groupConsecutiveHolidays(holidays: Holiday[]): HolidayGroup[] {
  const sorted = [...holidays].sort((a, b) => a.date.localeCompare(b.date));
  const groups: HolidayGroup[] = [];
  for (const h of sorted) {
    const last = groups[groups.length - 1];
    if (last && last.name === h.name && isNextDay(last.endDate, h.date)) {
      last.endDate = h.date;
      last.ids.push(h.id);
    } else {
      groups.push({
        key: h.id,
        ids: [h.id],
        startDate: h.date,
        endDate: h.date,
        name: h.name,
      });
    }
  }
  return groups;
}

export function HolidaysCard() {
  const confirm = useConfirm();
  const qc = useQueryClient();

  const holidaysQ = useQuery({
    queryKey: attendanceKeys.holidays,
    queryFn: () => api.get<Holiday[]>('/attendance/holidays'),
  });

  const [hDate, setHDate] = useState('');
  const [hEndDate, setHEndDate] = useState('');
  const [hName, setHName] = useState('');
  const [genYear, setGenYear] = useState<number>(() => new Date().getFullYear());
  const [includeCuti, setIncludeCuti] = useState(false);

  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editIds, setEditIds] = useState<string[]>([]);
  const [editStart, setEditStart] = useState('');
  const [editEnd, setEditEnd] = useState('');
  const [editName, setEditName] = useState('');

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: attendanceKeys.holidays });
    void qc.invalidateQueries({ queryKey: ['attendance', 'day'] });
  };

  const generateMut = useMutation({
    mutationFn: () =>
      api.post<GenerateHolidaysResponse>('/attendance/holidays/generate-indonesia', {
        year: genYear,
        includeCutiBersama: includeCuti,
      }),
    onSuccess: (res) => {
      invalidate();
      if (res.createdCount === 0) {
        toast.info(`Semua hari libur nasional ${res.year} sudah terdaftar`);
        return;
      }
      const skippedNote = res.skippedCount > 0 ? ` (${res.skippedCount} sudah ada dilewati)` : '';
      const dynamicNote = res.complete
        ? ''
        : ' (estimasi kalender dinamis — Nyepi, Waisak & Cuti Bersama dapat ditambah manual)';
      toast.success(
        `${res.createdCount} hari libur nasional ${res.year} ditambahkan${skippedNote}${dynamicNote}`,
      );
    },
  });

  const addMut = useMutation({
    mutationFn: () =>
      api.post<Holiday[]>('/attendance/holidays', {
        date: hDate,
        ...(hEndDate ? { endDate: hEndDate } : {}),
        name: hName,
      }),
    onSuccess: (created) => {
      invalidate();
      setHDate('');
      setHEndDate('');
      setHName('');
      toast.success(
        created.length > 1 ? `${created.length} hari libur ditambahkan` : 'Hari libur ditambahkan',
      );
    },
  });

  const updateRangeMut = useMutation({
    mutationFn: () =>
      api.put<Holiday[]>('/attendance/holidays/range', {
        ids: editIds,
        date: editStart,
        ...(editEnd && editEnd !== editStart ? { endDate: editEnd } : {}),
        name: editName,
      }),
    onSuccess: (saved) => {
      invalidate();
      setEditingKey(null);
      toast.success(
        saved.length > 1
          ? `Rentang ${saved.length} hari libur diperbarui`
          : 'Hari libur diperbarui',
      );
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Gagal memperbarui hari libur');
    },
  });

  const delMut = useMutation({
    mutationFn: (ids: string[]) =>
      ids.length === 1
        ? api.delete<void>(`/attendance/holidays/${ids[0]}`)
        : api.post<void>('/attendance/holidays/bulk-delete', { ids }),
    onSuccess: () => {
      invalidate();
      toast.success('Hari libur dihapus');
    },
  });

  const groups = useMemo(() => groupConsecutiveHolidays(holidaysQ.data ?? []), [holidaysQ.data]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Hari Libur</CardTitle>
        <CardDescription>
          Tanggal libur otomatis ditandai &ldquo;L&rdquo; dan tidak dihitung dalam persentase
          kehadiran. Tanggal berurutan dengan nama sama dikelompokkan sebagai 1 rentang.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-2.5 rounded-lg border bg-muted/30 p-3">
          <div>
            <div className="text-sm font-medium">Generate Hari Libur Nasional Indonesia</div>
            <p className="text-xs text-muted-foreground">
              Isi otomatis tanggal merah nasional (tanggal yang sudah ada tidak
              ditimpa/diduplikasi).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <Label htmlFor="hol-gen-year" className="text-xs text-muted-foreground">
                Tahun
              </Label>
              <Input
                id="hol-gen-year"
                type="number"
                min={2020}
                max={2100}
                className="h-9 w-24 bg-background"
                value={genYear}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (Number.isFinite(v)) setGenYear(v);
                }}
              />
            </div>
            {SKB_PRESET_YEARS.has(genYear) && (
              <label className="flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground">
                <Checkbox
                  checked={includeCuti}
                  onCheckedChange={(c) => setIncludeCuti(c === true)}
                />
                Sertakan Cuti Bersama
              </label>
            )}
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="ml-auto"
              disabled={generateMut.isPending || genYear < 2020 || genYear > 2100}
              onClick={() => generateMut.mutate()}
            >
              {generateMut.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <CalendarPlus className="size-4" aria-hidden="true" />
              )}
              Generate {genYear}
            </Button>
          </div>
          {generateMut.error && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>{generateMut.error.message}</AlertDescription>
            </Alert>
          )}
        </div>

        <form
          className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            addMut.mutate();
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="hol-date">Tanggal mulai</Label>
            <Input
              id="hol-date"
              type="date"
              required
              value={hDate}
              onChange={(e) => {
                const next = e.target.value;
                setHDate(next);
                if (hEndDate && next && hEndDate < next) setHEndDate(next);
              }}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="hol-end-date">Sampai tanggal (opsional)</Label>
            <Input
              id="hol-end-date"
              type="date"
              min={hDate || undefined}
              value={hEndDate}
              onChange={(e) => setHEndDate(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor="hol-name">Keterangan</Label>
            <div className="flex gap-2">
              <Input
                id="hol-name"
                required
                maxLength={120}
                placeholder="Contoh: Libur Natal atau Libur Semester Ganjil"
                className="flex-1"
                value={hName}
                onChange={(e) => setHName(e.target.value)}
              />
              <Button type="submit" disabled={addMut.isPending}>
                <Plus className="size-4" aria-hidden="true" />
                Tambah
              </Button>
            </div>
          </div>
        </form>
        {addMut.error && (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{addMut.error.message}</AlertDescription>
          </Alert>
        )}

        {holidaysQ.isLoading ? (
          <Skeleton className="h-16 w-full" />
        ) : groups.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Belum ada hari libur terdaftar.
          </p>
        ) : (
          <ul
            className="flex max-h-80 flex-col divide-y overflow-y-auto rounded-lg border"
            data-testid="att-holidays"
          >
            {groups.map((g) => (
              <li key={g.key} className="flex items-center justify-between gap-2 px-3 py-2.5">
                {editingKey === g.key ? (
                  <form
                    className="flex flex-1 flex-col gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      updateRangeMut.mutate();
                    }}
                  >
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <Input
                        type="date"
                        required
                        aria-label="Edit tanggal mulai libur"
                        className="h-8 text-xs"
                        value={editStart}
                        onChange={(e) => {
                          const next = e.target.value;
                          setEditStart(next);
                          if (editEnd && next && editEnd < next) setEditEnd(next);
                        }}
                      />
                      <Input
                        type="date"
                        min={editStart || undefined}
                        aria-label="Edit sampai tanggal libur"
                        className="h-8 text-xs"
                        value={editEnd}
                        onChange={(e) => setEditEnd(e.target.value)}
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Input
                        required
                        maxLength={120}
                        aria-label="Edit keterangan libur"
                        className="h-8 flex-1 text-xs"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                      />
                      <Button
                        type="submit"
                        size="icon"
                        variant="secondary"
                        className="size-8 shrink-0"
                        aria-label="Simpan perubahan hari libur"
                        disabled={updateRangeMut.isPending}
                      >
                        {updateRangeMut.isPending ? (
                          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Check className="size-3.5" aria-hidden="true" />
                        )}
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-8 shrink-0"
                        aria-label="Batal edit"
                        onClick={() => setEditingKey(null)}
                      >
                        <X className="size-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium">{g.name}</span>
                        {g.ids.length > 1 && (
                          <Badge variant="secondary" className="shrink-0 text-[10px]">
                            {g.ids.length} hari
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {g.startDate === g.endDate
                          ? formatDateId(g.startDate)
                          : `${formatDateId(g.startDate)} – ${formatDateId(g.endDate)}`}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label={`Edit ${g.name}`}
                        onClick={() => {
                          setEditingKey(g.key);
                          setEditIds(g.ids);
                          setEditStart(g.startDate);
                          setEditEnd(g.endDate);
                          setEditName(g.name);
                        }}
                      >
                        <Pencil className="size-4" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label={`Hapus ${g.name}`}
                        disabled={delMut.isPending}
                        onClick={() =>
                          void confirm({
                            title:
                              g.ids.length > 1
                                ? `Hapus ${g.ids.length} hari libur "${g.name}"?`
                                : `Hapus hari libur "${g.name}"?`,
                            confirmLabel: 'Hapus',
                            destructive: true,
                          }).then((ok) => ok && delMut.mutate(g.ids))
                        }
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
