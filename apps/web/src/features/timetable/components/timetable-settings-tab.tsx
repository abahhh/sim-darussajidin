import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  createTimetableCampus,
  createTimetableRoom,
  deleteTimetableCampus,
  deleteTimetableRoom,
  updateTimetablePlan,
} from '../api';
import type { DiagnosticReport } from '../solver';
import type {
  TimetableClassroomOption,
  TimetableDayConfig,
  TimetableDayPattern,
  TimetablePlan,
} from '../types';

const PATTERN_PRESETS: Record<TimetableDayPattern, TimetableDayConfig[]> = {
  MON_FRI: [
    { day: 1, label: 'Senin', periods: 9 },
    { day: 2, label: 'Selasa', periods: 9 },
    { day: 3, label: 'Rabu', periods: 9 },
    { day: 4, label: 'Kamis', periods: 9 },
    { day: 5, label: 'Jumat', periods: 6 },
  ],
  MON_SAT: [
    { day: 1, label: 'Senin', periods: 8 },
    { day: 2, label: 'Selasa', periods: 8 },
    { day: 3, label: 'Rabu', periods: 8 },
    { day: 4, label: 'Kamis', periods: 8 },
    { day: 5, label: 'Jumat', periods: 6 },
    { day: 6, label: 'Sabtu', periods: 6 },
  ],
  SAT_THU: [
    { day: 6, label: 'Sabtu', periods: 8 },
    { day: 0, label: 'Ahad', periods: 8 },
    { day: 1, label: 'Senin', periods: 8 },
    { day: 2, label: 'Selasa', periods: 8 },
    { day: 3, label: 'Rabu', periods: 8 },
    { day: 4, label: 'Kamis', periods: 8 },
  ],
};

export function TimetableSettingsTab({
  plan,
  classrooms,
  diagnostic,
  canManage,
  onChanged,
}: {
  plan: TimetablePlan;
  classrooms: TimetableClassroomOption[];
  diagnostic: DiagnosticReport;
  canManage: boolean;
  onChanged: () => void;
}) {
  const [name, setName] = useState(plan.name);
  const [dayPattern, setDayPattern] = useState<TimetableDayPattern>(plan.dayPattern);
  const [daysConfig, setDaysConfig] = useState<TimetableDayConfig[]>(plan.daysConfigJson);
  const [startTime, setStartTime] = useState(plan.startTime);
  const [periodDuration, setPeriodDuration] = useState(plan.periodDuration);
  const [breakDuration, setBreakDuration] = useState(plan.breakDuration);
  const [breakText, setBreakText] = useState((plan.breakAfterPeriods || []).join(', '));
  const [classroomCampus, setClassroomCampus] = useState<Record<string, string>>(
    plan.classroomCampusJson || {},
  );
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [campusCode, setCampusCode] = useState('');
  const [campusName, setCampusName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [roomName, setRoomName] = useState('');
  const [roomCampusId, setRoomCampusId] = useState('');

  const handlePatternChange = (next: TimetableDayPattern) => {
    setDayPattern(next);
    setDaysConfig(PATTERN_PRESETS[next]);
  };

  const updateDayRow = (idx: number, patch: Partial<TimetableDayConfig>) => {
    setDaysConfig((prev) => prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)));
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    setNotice(null);
    try {
      const breakAfterPeriods = breakText
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isInteger(n) && n >= 1 && n <= 15);
      await updateTimetablePlan(plan.id, {
        name,
        dayPattern,
        daysConfigJson: daysConfig,
        startTime,
        periodDuration: Number(periodDuration) || 45,
        breakDuration: Number(breakDuration) || 15,
        breakAfterPeriods,
        classroomCampusJson: classroomCampus,
      });
      setNotice('Konfigurasi disimpan.');
      onChanged();
    } finally {
      setSaving(false);
    }
  };

  const handleAddCampus = async () => {
    if (!campusCode.trim() || !campusName.trim()) return;
    await createTimetableCampus(plan.id, { code: campusCode, name: campusName });
    setCampusCode('');
    setCampusName('');
    onChanged();
  };

  const handleAddRoom = async () => {
    if (!roomCode.trim() || !roomName.trim()) return;
    await createTimetableRoom(plan.id, {
      code: roomCode,
      name: roomName,
      campusId: roomCampusId || null,
    });
    setRoomCode('');
    setRoomName('');
    setRoomCampusId('');
    onChanged();
  };

  const handleDownloadBackup = () => {
    const blob = new Blob([JSON.stringify(plan, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jadwal-${plan.id.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Left: Hari & Jam Efektif */}
      <Card className="lg:col-span-7">
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="text-base">Hari &amp; Jam Efektif</CardTitle>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleDownloadBackup}>
              <Download className="mr-1.5 size-3.5" />
              JSON
            </Button>
            {canManage && (
              <Button size="sm" onClick={() => void handleSaveSettings()} disabled={saving}>
                <Save className="mr-1.5 size-3.5" />
                {saving ? 'Menyimpan...' : 'Simpan'}
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {notice && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs text-emerald-900">
              {notice}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="tt-plan-name" className="text-xs">
                Nama Jadwal
              </Label>
              <Input
                id="tt-plan-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={!canManage}
                className="h-9"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="tt-pattern" className="text-xs">
                Hari Sekolah
              </Label>
              <select
                id="tt-pattern"
                value={dayPattern}
                onChange={(e) => handlePatternChange(e.target.value as TimetableDayPattern)}
                disabled={!canManage}
                className="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
              >
                <option value="MON_FRI">Senin–Jumat (5 hari)</option>
                <option value="MON_SAT">Senin–Sabtu (6 hari)</option>
                <option value="SAT_THU">Sabtu–Kamis (Libur Jumat)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="space-y-1">
              <Label htmlFor="tt-start" className="text-xs">
                Mulai JP 1
              </Label>
              <Input
                id="tt-start"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                disabled={!canManage}
                className="h-8 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="tt-dur" className="text-xs">
                Durasi JP (mnt)
              </Label>
              <Input
                id="tt-dur"
                type="number"
                min={15}
                max={120}
                value={periodDuration}
                onChange={(e) => setPeriodDuration(Number(e.target.value))}
                disabled={!canManage}
                className="h-8 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="tt-brk-dur" className="text-xs">
                Istirahat (mnt)
              </Label>
              <Input
                id="tt-brk-dur"
                type="number"
                min={5}
                max={60}
                value={breakDuration}
                onChange={(e) => setBreakDuration(Number(e.target.value))}
                disabled={!canManage}
                className="h-8 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="tt-brk-after" className="text-xs">
                Setelah JP ke-
              </Label>
              <Input
                id="tt-brk-after"
                value={breakText}
                onChange={(e) => setBreakText(e.target.value)}
                placeholder="4, 6"
                disabled={!canManage}
                className="h-8 text-xs"
              />
            </div>
          </div>

          {/* Per-day JP & Duration */}
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Hari</th>
                  <th className="px-3 py-2 font-medium">JP</th>
                  <th className="px-3 py-2 font-medium">Mulai Khusus</th>
                  <th className="px-3 py-2 font-medium">Durasi/JP (mnt)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {daysConfig.map((d, idx) => (
                  <tr key={d.day}>
                    <td className="px-3 py-1.5 font-medium">{d.label}</td>
                    <td className="px-3 py-1.5">
                      <Input
                        type="number"
                        min={0}
                        max={16}
                        value={d.periods}
                        onChange={(e) =>
                          updateDayRow(idx, { periods: Math.max(0, Number(e.target.value)) })
                        }
                        disabled={!canManage}
                        className="h-7 w-18 text-xs"
                      />
                    </td>
                    <td className="px-3 py-1.5">
                      <Input
                        type="time"
                        value={d.startTime || ''}
                        onChange={(e) =>
                          updateDayRow(idx, { startTime: e.target.value || undefined })
                        }
                        disabled={!canManage}
                        className="h-7 w-28 text-xs"
                      />
                    </td>
                    <td className="px-3 py-1.5">
                      <Input
                        type="number"
                        min={15}
                        max={120}
                        value={d.periodDuration ?? ''}
                        placeholder={String(periodDuration)}
                        onChange={(e) =>
                          updateDayRow(idx, {
                            periodDuration: e.target.value ? Number(e.target.value) : undefined,
                          })
                        }
                        disabled={!canManage}
                        className="h-7 w-20 text-xs"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Right: Gedung, Ruang & Ringkasan Kapasitas */}
      <div className="flex flex-col gap-5 lg:col-span-5">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Gedung &amp; Ruang Khusus</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Gedung */}
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Gedung / Lokasi</Label>
              {canManage && (
                <div className="flex gap-1.5">
                  <Input
                    placeholder="G1"
                    value={campusCode}
                    onChange={(e) => setCampusCode(e.target.value)}
                    className="h-8 w-18 text-xs"
                  />
                  <Input
                    placeholder="Nama gedung..."
                    value={campusName}
                    onChange={(e) => setCampusName(e.target.value)}
                    className="h-8 flex-1 text-xs"
                  />
                  <Button size="sm" className="h-8 px-2.5" onClick={() => void handleAddCampus()}>
                    <Plus className="size-3.5" />
                  </Button>
                </div>
              )}
              {plan.campuses.length > 0 && (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    {plan.campuses.map((c) => (
                      <Badge key={c.id} variant="outline" className="gap-1.5 py-1 text-xs">
                        <span className="font-mono">{c.code}</span> {c.name}
                        {canManage && (
                          <button
                            type="button"
                            onClick={() => void deleteTimetableCampus(c.id).then(onChanged)}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="size-3" />
                          </button>
                        )}
                      </Badge>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {classrooms.map((cls) => (
                      <div
                        key={cls.id}
                        className="flex items-center justify-between gap-1 rounded border border-border px-2 py-1 text-xs"
                      >
                        <span className="truncate">{cls.name}</span>
                        <select
                          value={classroomCampus[cls.id] || ''}
                          onChange={(e) =>
                            setClassroomCampus((prev) => ({ ...prev, [cls.id]: e.target.value }))
                          }
                          disabled={!canManage}
                          className="h-6 rounded border border-input bg-background px-1 text-[11px]"
                        >
                          <option value="">—</option>
                          {plan.campuses.map((cp) => (
                            <option key={cp.id} value={cp.id}>
                              {cp.code}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Ruang Khusus */}
            <div className="space-y-2 border-t border-border pt-3">
              <Label className="text-xs text-muted-foreground">Ruang Khusus (Lab / Praktik)</Label>
              {canManage && (
                <div className="flex gap-1.5">
                  <Input
                    placeholder="LAB"
                    value={roomCode}
                    onChange={(e) => setRoomCode(e.target.value)}
                    className="h-8 w-18 text-xs"
                  />
                  <Input
                    placeholder="Nama ruang..."
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                    className="h-8 flex-1 text-xs"
                  />
                  {plan.campuses.length > 0 && (
                    <select
                      value={roomCampusId}
                      onChange={(e) => setRoomCampusId(e.target.value)}
                      className="h-8 rounded-md border border-input bg-background px-1.5 text-xs"
                    >
                      <option value="">—</option>
                      {plan.campuses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.code}
                        </option>
                      ))}
                    </select>
                  )}
                  <Button size="sm" className="h-8 px-2.5" onClick={() => void handleAddRoom()}>
                    <Plus className="size-3.5" />
                  </Button>
                </div>
              )}
              {plan.rooms.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {plan.rooms.map((r) => (
                    <Badge key={r.id} variant="secondary" className="gap-1.5 py-1 text-xs">
                      <span className="font-mono">{r.code}</span> {r.name}
                      {canManage && (
                        <button
                          type="button"
                          onClick={() => void deleteTimetableRoom(r.id).then(onChanged)}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="size-3" />
                        </button>
                      )}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Ringkasan Kapasitas */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="flex items-center gap-1.5 text-base">
              {diagnostic.ok ? (
                <CheckCircle2 className="size-4 text-emerald-600" />
              ) : (
                <AlertTriangle className="size-4 text-destructive" />
              )}
              Kapasitas Rombel
            </CardTitle>
            <Badge variant="outline" className="text-xs">
              {diagnostic.weeklySlotCapacity} JP/pekan
            </Badge>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {diagnostic.errors.map((err, i) => (
              <div
                key={i}
                className="rounded-lg border border-destructive/40 bg-destructive/5 px-2.5 py-1.5 text-xs text-destructive"
              >
                {err}
              </div>
            ))}
            <div className="space-y-2">
              {diagnostic.classLoads.map((cl) => {
                const pct =
                  cl.capacity > 0 ? Math.min(100, Math.round((cl.effectiveJp / cl.capacity) * 100)) : 0;
                return (
                  <div key={cl.classroomId} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{cl.classroomName}</span>
                      <span className={cl.overloaded ? 'text-destructive' : 'text-muted-foreground'}>
                        {cl.effectiveJp}/{cl.capacity} JP
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className={`h-full rounded-full ${cl.overloaded ? 'bg-destructive' : 'bg-emerald-600'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
