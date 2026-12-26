import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarClock, Loader2 } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';

import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { usePermission } from '@/features/auth/use-me';
import { useLetterhead } from '@/lib/print/use-letterhead';
import { fetchTimetableWorkspace } from '../api';
import { diagnoseTimetable, type DiagnosticReport } from '../solver';
import type { TimetablePlan, TimetableWorkspace } from '../types';

export interface TimetableShellContext {
  ws: TimetableWorkspace;
  plan: TimetablePlan;
  diagnostic: DiagnosticReport;
  canManage: boolean;
  canPublish: boolean;
  invalidate: () => void;
}

export function TimetableShell({
  title,
  children,
}: {
  title: string;
  children: (ctx: TimetableShellContext) => ReactNode;
}) {
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const canManage = usePermission('timetable.schedule.manage');
  const canPublish = usePermission('timetable.schedule.publish');

  // Preload school letterhead so Cetak & Unduh always uses central Kop Surat
  useLetterhead('/letterhead', true);

  const academicYearId = searchParams.get('yearId') || '';
  const termId = searchParams.get('termId') || '';

  const wsQuery = useQuery({
    queryKey: ['timetable-workspace', academicYearId, termId],
    queryFn: () =>
      fetchTimetableWorkspace({
        academicYearId: academicYearId || undefined,
        termId: termId || undefined,
      }),
  });

  const ws = wsQuery.data;
  const plan = ws?.plan ?? null;

  const selectedYear = useMemo(
    () =>
      ws?.academicYears.find(
        (y) => y.id === (academicYearId || ws.selectedAcademicYearId),
      ) ?? null,
    [ws, academicYearId],
  );

  const diagnostic = useMemo(() => {
    if (!plan || !ws) return null;
    return diagnoseTimetable(plan, ws.classrooms, ws.teachers);
  }, [plan, ws]);

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ['timetable-workspace'] });
  };

  const setYear = (nextYearId: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nextYearId) next.set('yearId', nextYearId);
      else next.delete('yearId');
      next.delete('termId');
      return next;
    });
  };

  const setTerm = (nextTermId: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nextTermId) next.set('termId', nextTermId);
      else next.delete('termId');
      return next;
    });
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={title}
        actions={
          ws && ws.academicYears.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={academicYearId || ws.selectedAcademicYearId || ''}
                onChange={(e) => setYear(e.target.value)}
                aria-label="Tahun ajaran"
                className="h-9 rounded-md border border-input bg-background px-3 text-sm"
              >
                {ws.academicYears.map((y) => (
                  <option key={y.id} value={y.id}>
                    {y.name}
                  </option>
                ))}
              </select>
              {selectedYear && selectedYear.terms.length > 0 && (
                <select
                  value={termId || ws.selectedTermId || ''}
                  onChange={(e) => setTerm(e.target.value)}
                  aria-label="Semester"
                  className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                >
                  {selectedYear.terms.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              )}
              {plan && (
                <Badge
                  variant={plan.status === 'PUBLISHED' ? 'default' : 'secondary'}
                  className={
                    plan.status === 'PUBLISHED'
                      ? 'bg-emerald-600 text-white hover:bg-emerald-600'
                      : undefined
                  }
                >
                  {plan.status === 'PUBLISHED'
                    ? 'Terbit'
                    : plan.status === 'ARCHIVED'
                      ? 'Arsip'
                      : 'Draf'}
                </Badge>
              )}
            </div>
          ) : undefined
        }
      />

      {wsQuery.isLoading ? (
        <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
          <Loader2 className="mr-2 size-4 animate-spin" />
          Memuat...
        </div>
      ) : !ws || !plan || !diagnostic ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <CalendarClock className="size-9 text-muted-foreground/50" />
            <p className="mt-3 text-sm font-medium">Tahun ajaran belum tersedia.</p>
          </CardContent>
        </Card>
      ) : (
        children({ ws, plan, diagnostic, canManage, canPublish, invalidate })
      )}
    </div>
  );
}
