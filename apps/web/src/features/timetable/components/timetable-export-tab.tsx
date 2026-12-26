import { Download, ExternalLink, Printer, Save } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { currentLetterhead } from '@/lib/print/letterhead';
import { updateTimetablePlan } from '../api';
import {
  printAllClassTimetables,
  printClassTimetable,
  printTeacherTimetable,
} from '../print-timetable';
import type {
  TimetableClassroomOption,
  TimetablePlan,
  TimetableSubjectOption,
  TimetableTeacherOption,
} from '../types';

export function TimetableExportTab({
  schoolName,
  plan,
  classrooms,
  teachers,
  subjects,
  canManage,
  onChanged,
}: {
  schoolName: string;
  plan: TimetablePlan;
  classrooms: TimetableClassroomOption[];
  teachers: TimetableTeacherOption[];
  subjects: TimetableSubjectOption[];
  canManage: boolean;
  onChanged: () => void;
}) {
  const [wakaName, setWakaName] = useState(plan.signatureJson?.curriculumHeadName || '');
  const [saving, setSaving] = useState(false);
  const [selectedClassId, setSelectedClassId] = useState(classrooms[0]?.id ?? '');
  const [selectedTeacherId, setSelectedTeacherId] = useState(teachers[0]?.id ?? '');

  const lh = currentLetterhead({ name: schoolName });

  const lessonMap = useMemo(() => new Map(plan.lessons.map((l) => [l.id, l])), [plan.lessons]);
  const teacherMap = useMemo(() => new Map(teachers.map((t) => [t.id, t])), [teachers]);
  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const classMap = useMemo(() => new Map(classrooms.map((c) => [c.id, c])), [classrooms]);
  const roomMap = useMemo(() => new Map(plan.rooms.map((r) => [r.id, r])), [plan.rooms]);

  const printCtx = {
    school: { name: schoolName },
    plan,
    classrooms,
    teachers,
    subjects,
    curriculumHeadName: wakaName,
  };

  const handleSaveWaka = async () => {
    setSaving(true);
    try {
      await updateTimetablePlan(plan.id, {
        signatureJson: {
          ...plan.signatureJson,
          curriculumHeadName: wakaName.trim(),
        },
      });
      onChanged();
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    const header = [
      'Hari',
      'JP Mulai',
      'Durasi (JP)',
      'Minggu',
      'Rombel',
      'Kode Mapel',
      'Mata Pelajaran',
      'Guru',
      'Ruang',
    ];
    const dayLabelMap = new Map((plan.daysConfigJson || []).map((d) => [d.day, d.label]));
    const rows = plan.slots.map((s) => {
      const l = lessonMap.get(s.lessonId);
      const subj = l ? subjectMap.get(l.subjectId) : null;
      const teacher = l ? teacherMap.get(l.teacherId) : null;
      const room = (s.roomId || l?.roomId) ? roomMap.get((s.roomId || l?.roomId)!) : null;
      const cls = (l?.classroomIds || []).map((id) => classMap.get(id)?.name ?? '').join(' + ');
      const wt = l?.weekType === 'ODD' ? 'Ganjil' : l?.weekType === 'EVEN' ? 'Genap' : 'Semua';
      return [
        dayLabelMap.get(s.day) ?? String(s.day),
        String(s.startPeriod),
        String(s.length),
        wt,
        cls,
        subj?.code ?? '',
        subj?.name ?? '',
        teacher?.name ?? '',
        room?.code ?? '',
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(',');
    });
    const csv = `\uFEFF${[header.join(','), ...rows].join('\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jadwal-${plan.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Left: Cetak Rombel, Guru & CSV */}
      <Card className="lg:col-span-7">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Cetak Jadwal (PDF / A4) &amp; CSV</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="print-cls" className="text-xs">
                Per Rombel
              </Label>
              <div className="flex gap-2">
                <select
                  id="print-cls"
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="flex h-9 flex-1 rounded-md border border-input bg-background px-2.5 text-sm"
                >
                  {classrooms.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <Button
                  size="sm"
                  className="h-9"
                  disabled={!selectedClassId}
                  onClick={() => printClassTimetable(printCtx, selectedClassId)}
                >
                  <Printer className="mr-1.5 size-3.5" />
                  Cetak
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="print-teacher" className="text-xs">
                Per Guru
              </Label>
              <div className="flex gap-2">
                <select
                  id="print-teacher"
                  value={selectedTeacherId}
                  onChange={(e) => setSelectedTeacherId(e.target.value)}
                  className="flex h-9 flex-1 rounded-md border border-input bg-background px-2.5 text-sm"
                >
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-9"
                  disabled={!selectedTeacherId}
                  onClick={() => printTeacherTimetable(printCtx, selectedTeacherId)}
                >
                  <Printer className="mr-1.5 size-3.5" />
                  Cetak
                </Button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-border pt-3">
            <Button
              size="sm"
              disabled={classrooms.length === 0}
              onClick={() => printAllClassTimetables(printCtx)}
            >
              <Printer className="mr-1.5 size-4" />
              Cetak Semua Rombel ({classrooms.length})
            </Button>
            <Button size="sm" variant="outline" onClick={handleExportCsv}>
              <Download className="mr-1.5 size-4" />
              Unduh CSV (Excel)
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Right: Kop Surat & Penandatangan (otomatis dari Sistem > Kop Surat) */}
      <Card className="lg:col-span-5">
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="text-base">Kop Surat &amp; Penandatangan</CardTitle>
          <Button asChild variant="ghost" size="sm" className="h-7 px-2 text-xs">
            <Link to="/settings">
              Atur Kop Surat
              <ExternalLink className="ml-1 size-3" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          <div className="space-y-1 rounded-lg border border-border bg-muted/25 p-3">
            <div className="font-semibold text-foreground">{lh.schoolName || schoolName}</div>
            <div className="text-muted-foreground">
              {lh.principalTitle}:{' '}
              <span className="font-medium text-foreground">
                {lh.principalName || 'Belum diatur di Pengaturan'}
              </span>
            </div>
            {lh.signCity && (
              <div className="text-muted-foreground">Kota: {lh.signCity}</div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sig-waka" className="text-xs">
              Waka Kurikulum (opsional, tampil berdampingan)
            </Label>
            <div className="flex gap-2">
              <Input
                id="sig-waka"
                value={wakaName}
                onChange={(e) => setWakaName(e.target.value)}
                placeholder="Nama Waka Kurikulum"
                disabled={!canManage}
                className="h-8 text-xs"
              />
              {canManage && (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8"
                  onClick={() => void handleSaveWaka()}
                  disabled={saving}
                >
                  <Save className="size-3.5" />
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
