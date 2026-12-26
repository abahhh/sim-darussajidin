import { useQuery } from '@tanstack/react-query';
import { CalendarClock, Clock, DoorOpen, Loader2, User } from 'lucide-react';
import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getDayPeriodTimeRange, type TimetableDayConfig } from '@/features/timetable/types';
import { api } from '@/lib/api';

interface PortalTimetableResponse {
  published: boolean;
  classroom: { id: string; name: string } | null;
  plan: {
    id: string;
    name: string;
    academicYear: string;
    term: string | null;
    daysConfig: TimetableDayConfig[];
    startTime: string;
    periodDuration: number;
    breakDuration: number;
    breakAfterPeriods: number[];
    publishedAt: string | null;
  } | null;
  slots: {
    id: string;
    day: number;
    startPeriod: number;
    length: number;
    subjectCode: string;
    subjectName: string;
    subjectColor: string;
    teacherName: string;
    roomCode: string | null;
    roomName: string | null;
    movingGroup: string | null;
    weekType: 'ALL' | 'ODD' | 'EVEN';
  }[];
}

export function Component() {
  const [weekFilter, setWeekFilter] = useState<'ALL' | 'ODD' | 'EVEN'>('ALL');
  const query = useQuery({
    queryKey: ['portal-timetable'],
    queryFn: () => api.get<PortalTimetableResponse>('/portal/timetable'),
  });

  const data = query.data;
  const hasSemiBlock = (data?.slots ?? []).some((s) => s.weekType && s.weekType !== 'ALL');

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Jadwal Pelajaran</h1>
          <p className="text-xs text-muted-foreground">
            {data?.classroom
              ? `Kelas ${data.classroom.name}${data.plan ? ` · ${data.plan.academicYear}${data.plan.term ? ` (${data.plan.term})` : ''}` : ''}`
              : 'Jadwal pelajaran mingguan kelas Anda.'}
          </p>
        </div>

        {data?.published && hasSemiBlock && (
          <div className="inline-flex rounded-lg border border-border bg-muted/40 p-0.5 text-xs">
            {(
              [
                { id: 'ALL', label: 'Semua' },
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
        )}
      </div>

      {query.isLoading ? (
        <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
          <Loader2 className="mr-2 size-4 animate-spin" />
          Memuat jadwal pelajaran...
        </div>
      ) : !data?.published || !data.plan ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <CalendarClock className="size-10 text-muted-foreground/50" />
            <h2 className="mt-3 text-sm font-semibold">Jadwal Belum Diterbitkan</h2>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              Jadwal pelajaran untuk kelas Anda belum diterbitkan oleh pihak sekolah.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.plan.daysConfig.map((dayCfg) => {
            const daySlots = data.slots
              .filter((s) => {
                if (s.day !== dayCfg.day) return false;
                if (weekFilter === 'ODD' && s.weekType === 'EVEN') return false;
                if (weekFilter === 'EVEN' && s.weekType === 'ODD') return false;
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
                      Tidak ada pelajaran terjadwal.
                    </p>
                  ) : (
                    daySlots.map((s) => {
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
                            <div className="flex items-center gap-1">
                              {s.weekType === 'ODD' && (
                                <Badge className="bg-amber-100 text-amber-900 hover:bg-amber-100 text-[10px]">
                                  Ganjil
                                </Badge>
                              )}
                              {s.weekType === 'EVEN' && (
                                <Badge className="bg-sky-100 text-sky-900 hover:bg-sky-100 text-[10px]">
                                  Genap
                                </Badge>
                              )}
                              {s.movingGroup && (
                                <Badge variant="outline" className="text-[10px]">
                                  {s.movingGroup}
                                </Badge>
                              )}
                            </div>
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="size-3" />
                              JP {s.startPeriod}
                              {s.length > 1 ? `–${s.startPeriod + s.length - 1}` : ''} ({timeStr})
                            </span>
                            {s.teacherName && (
                              <span className="inline-flex items-center gap-1">
                                <User className="size-3" />
                                {s.teacherName}
                              </span>
                            )}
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
