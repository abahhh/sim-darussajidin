import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/layout/page-header';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';

import { attendanceKeys, WEEKDAY_LABELS, type AttendanceSettings } from '../api';
import { HolidaysCard } from '../components/holidays-card';

export function Component() {
  const qc = useQueryClient();

  const settingsQ = useQuery({
    queryKey: attendanceKeys.settings,
    queryFn: () => api.get<AttendanceSettings>('/attendance/settings'),
  });
  const [daysDraft, setDays] = useState<number[] | null>(null);
  const [correctionDraft, setCorrection] = useState<string | null>(null);
  const days = daysDraft ?? settingsQ.data?.schoolDays ?? [];
  const correction = correctionDraft ?? String(settingsQ.data?.correctionDays ?? 0);

  const saveMut = useMutation({
    mutationFn: () =>
      api.put<AttendanceSettings>('/attendance/settings', {
        schoolDays: days,
        correctionDays: Number(correction),
      }),
    onSuccess: (saved) => {
      qc.setQueryData(attendanceKeys.settings, saved);
      setDays(null);
      setCorrection(null);
      void qc.invalidateQueries({ queryKey: ['attendance', 'day'] });
      toast.success('Pengaturan absensi disimpan');
    },
  });

  const toggleDay = (iso: number, on: boolean) =>
    setDays(on ? [...days, iso] : days.filter((d) => d !== iso));

  return (
    <div className="flex w-full flex-col gap-6">
      <PageHeader
        title="Pengaturan Absensi"
        description="Hari sekolah, batas waktu perubahan absensi, dan daftar hari libur."
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Aturan Absensi</CardTitle>
            <CardDescription>
              Tentukan hari belajar aktif dan batas hari koreksi absensi ke belakang.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {settingsQ.isLoading ? (
              <Skeleton className="h-32 w-full" />
            ) : (
              <form
                className="flex flex-col gap-5"
                onSubmit={(e) => {
                  e.preventDefault();
                  saveMut.mutate();
                }}
              >
                {settingsQ.error && (
                  <Alert variant="destructive">
                    <AlertCircle aria-hidden="true" />
                    <AlertDescription>{settingsQ.error.message}</AlertDescription>
                  </Alert>
                )}
                {saveMut.error && (
                  <Alert variant="destructive">
                    <AlertCircle aria-hidden="true" />
                    <AlertDescription>{saveMut.error.message}</AlertDescription>
                  </Alert>
                )}
                <fieldset className="flex flex-col gap-2">
                  <legend className="mb-1 text-sm font-medium">Hari sekolah</legend>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                    {WEEKDAY_LABELS.map((label, i) => (
                      <label
                        key={label}
                        className="flex h-9 max-md:h-11 cursor-pointer items-center justify-center gap-1.5 rounded-md border px-2 text-sm transition-colors hover:bg-muted/40"
                      >
                        <Checkbox
                          checked={days.includes(i + 1)}
                          onCheckedChange={(c) => toggleDay(i + 1, c === true)}
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="att-correction">Batas koreksi (hari ke belakang)</Label>
                  <Input
                    id="att-correction"
                    type="number"
                    min={0}
                    max={31}
                    className="w-32"
                    value={correction}
                    onChange={(e) => setCorrection(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    0 = absensi hanya dapat diubah pada hari yang sama. Setelah batas ini, perubahan
                    memerlukan izin koreksi.
                  </p>
                </div>
                <div className="flex justify-end border-t pt-4">
                  <Button type="submit" disabled={saveMut.isPending || days.length === 0}>
                    {saveMut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
                    Simpan
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>

        <HolidaysCard />
      </div>
    </div>
  );
}
