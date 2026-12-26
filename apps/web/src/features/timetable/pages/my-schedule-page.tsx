import { useQuery } from '@tanstack/react-query';
import { CalendarDays, Clock, DoorOpen, Loader2 } from 'lucide-react';
import { useState } from 'react';

import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { fetchMyTeacherSchedule } from '../api';
import { getDayPeriodTimeRange } from '../types';

export function Component() {
  const [weekFilter, setWeekFilter] = useState<'ALL' | 'ODD' | 'EVEN'>('ALL');
  const query = useQuery({
    queryKey: ['timetable-my-schedule'],
    queryFn: fetchMyTeacherSchedule,
  });

  const data = query.data;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Jadwal Mengajar Saya"
        description={
          data?.plan
            ? `${data.plan.name} · ${data.plan.academicYear}${data.plan.term ? ` (${data.plan.term})` : ''}`
            : 'Jadwal mengajar mingguan Anda yang telah diterbitkan oleh Waka Kurikulum.'
        }
        actions={
          data?.published ? (
            <div className="inline-flex rounded-lg border border-border bg-muted/40 p-0.5 text-xs">
              {(
                [
                  { id: 'ALL', label: 'Semua Minggu' },
                  { id: 'ODD', label: 'Minggu Ganjil' },
                  { id: 'EVEN', label: 'Minggu Genap' },
                ] as const
              ).map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setWeekFilter(w.id)}
                  className={`rounded-md px-2.5 py-1.5 font-medium ${
                    weekFilter === w.id
                      ? 'bg-background text-foreground shadow-xs'
                      : 'text-muted-foreground'
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>
          ) : undefined
        }
      />

      {query.isLoading ? (
        <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
          <Loader2 className="mr-2 size-4 animate-spin" />
          Memuat jadwal mengajar...
        </div>
      ) : !data?.published || !data.plan ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <CalendarDays className="size-10 text-muted-foreground/50" />
            <h2 className="mt-3 text-base font-semibold">Belum Ada Jadwal Terbit</h2>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              {data?.teacher
                ? 'Jadwal pelajaran untuk semester ini belum diterbitkan oleh admin/Waka Kurikulum.'
                : 'Akun Anda belum terhubung dengan profil Guru di Data Sekolah.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.plan.daysConfig.map((dayCfg) => {
            const daySlots = data.slots
              .filter((s) => {
                if (s.day !== dayCfg.day) return false;
                const wt = (s as { weekType?: string }).weekType ?? 'ALL';
                if (weekFilter === 'ODD' && wt === 'EVEN') return false;
                if (weekFilter === 'EVEN' && wt === 'ODD') return false;
                return true;
              })
              .sort((a, b) => a.startPeriod - b.startPeriod);

            return (
              <Card key={dayCfg.day}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{dayCfg.label}</CardTitle>
                    <Badge variant="outline" className="text-xs">
                      {daySlots.reduce((sum, s) => sum + s.length, 0)} JP
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {daySlots.length === 0 ? (
                    <p className="py-4 text-center text-xs text-muted-foreground">
                      Tidak ada jam mengajar.
                    </p>
                  ) : (
                    daySlots.map((s) => {
                      const wt = (s as { weekType?: string }).weekType ?? 'ALL';
                      const timeStr = getDayPeriodTimeRange(
                        dayCfg,
                        data.plan!,
                        s.startPeriod,
                        s.length,
                      );
                      return (
                        <div
                          key={s.id}
                          style={{ borderLeftColor: s.subjectColor }}
                          className="rounded-lg border border-border border-l-4 p-3 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="font-semibold text-foreground">
                              {s.subjectName || s.subjectCode}
                            </div>
                            {wt !== 'ALL' && (
                              <Badge variant="secondary" className="text-[10px]">
                                {wt === 'ODD' ? 'Ganjil' : 'Genap'}
                              </Badge>
                            )}
                          </div>
                          <div className="mt-1 font-medium text-primary">
                            Kelas: {s.classrooms.join(', ')}
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="size-3" />
                              JP {s.startPeriod}
                              {s.length > 1 ? `–${s.startPeriod + s.length - 1}` : ''} ({timeStr})
                            </span>
                            {s.roomName && (
                              <span className="inline-flex items-center gap-1">
                                <DoorOpen className="size-3" />
                                {s.roomName}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
