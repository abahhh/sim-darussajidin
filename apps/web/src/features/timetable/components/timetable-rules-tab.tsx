import { Save } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { updateTimetablePlan } from '../api';
import type {
  TimetablePlan,
  TimetableRules,
  TimetableSchoolBlock,
  TimetableTeacherOption,
  TimetableTimeOffSlot,
} from '../types';

const BASIC_RULES: { key: keyof TimetableRules; label: string }[] = [
  { key: 'preventTeacherConflict', label: 'Cegah bentrok guru' },
  { key: 'preventRoomConflict', label: 'Cegah bentrok ruang khusus' },
  { key: 'respectTeacherTimeOff', label: 'Ikuti ketidaksediaan guru' },
  { key: 'preventBreakSplit', label: 'Jam ganda tidak melewati istirahat' },
  { key: 'preventSameSubjectSameDay', label: 'Mapel sama tidak di hari yang sama' },
  { key: 'respectTeacherMaxPeriods', label: 'Batasi maksimal JP guru per hari' },
  { key: 'limitCampusMoves', label: 'Batasi pindah gedung per hari' },
  { key: 'requireGapOnCampusMove', label: 'Jeda 1 JP saat pindah gedung' },
  { key: 'requireOneFreeDayPerWeek', label: 'Sisakan hari kosong guru per pekan' },
];

export function TimetableRulesTab({
  plan,
  teachers,
  canManage,
  onChanged,
}: {
  plan: TimetablePlan;
  teachers: TimetableTeacherOption[];
  canManage: boolean;
  onChanged: () => void;
}) {
  const [rules, setRules] = useState<TimetableRules>(plan.rulesJson);
  const [schoolBlocks, setSchoolBlocks] = useState<TimetableSchoolBlock[]>(
    plan.schoolBlocksJson || [],
  );
  const [teacherTimeOff, setTeacherTimeOff] = useState<Record<string, TimetableTimeOffSlot[]>>(
    plan.teacherTimeOffJson || {},
  );
  const [matrixTab, setMatrixTab] = useState<'school' | 'teacher'>('school');
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(teachers[0]?.id ?? '');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const days = plan.daysConfigJson || [];
  const maxPeriods = Math.max(1, ...days.map((d) => d.periods));

  const isSchoolBlocked = (day: number, period: number) =>
    schoolBlocks.some((b) => b.day === day && b.period === period);

  const toggleSchoolBlock = (day: number, period: number) => {
    if (!canManage) return;
    setSchoolBlocks((prev) => {
      const exists = prev.some((b) => b.day === day && b.period === period);
      if (exists) return prev.filter((b) => !(b.day === day && b.period === period));
      return [...prev, { day, period }];
    });
  };

  const isTeacherOff = (teacherId: string, day: number, period: number) =>
    (teacherTimeOff[teacherId] || []).some((s) => s.day === day && s.period === period);

  const toggleTeacherOff = (day: number, period: number) => {
    if (!canManage || !selectedTeacherId) return;
    setTeacherTimeOff((prev) => {
      const cur = prev[selectedTeacherId] || [];
      const exists = cur.some((s) => s.day === day && s.period === period);
      const next = exists
        ? cur.filter((s) => !(s.day === day && s.period === period))
        : [...cur, { day, period }];
      return { ...prev, [selectedTeacherId]: next };
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setSavedMsg(null);
    try {
      await updateTimetablePlan(plan.id, {
        rulesJson: rules,
        schoolBlocksJson: schoolBlocks,
        teacherTimeOffJson: teacherTimeOff,
      });
      setSavedMsg('Batasan disimpan.');
      onChanged();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Left: Basic Rules & Limits */}
      <Card className="lg:col-span-5">
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="text-base">Aturan Penyusunan</CardTitle>
          {canManage && (
            <Button size="sm" onClick={() => void handleSave()} disabled={saving}>
              <Save className="mr-1.5 size-3.5" />
              {saving ? 'Menyimpan...' : 'Simpan'}
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          {savedMsg && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs text-emerald-900">
              {savedMsg}
            </div>
          )}

          <div className="space-y-2">
            {BASIC_RULES.map((r) => (
              <label
                key={r.key}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border px-3 py-2 text-xs font-medium hover:bg-muted/30"
              >
                <input
                  type="checkbox"
                  checked={Boolean(rules[r.key])}
                  disabled={!canManage}
                  onChange={(e) =>
                    setRules((prev) => ({ ...prev, [r.key]: e.target.checked }))
                  }
                  className="accent-primary"
                />
                <span>{r.label}</span>
              </label>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-3">
            <div className="space-y-1">
              <Label htmlFor="r-maxjp" className="text-[11px]">
                Maks JP/hari
              </Label>
              <Input
                id="r-maxjp"
                type="number"
                min={1}
                max={16}
                disabled={!canManage}
                value={rules.maxPeriodsPerTeacherDay}
                onChange={(e) =>
                  setRules((p) => ({ ...p, maxPeriodsPerTeacherDay: Number(e.target.value) || 7 }))
                }
                className="h-8 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="r-moves" className="text-[11px]">
                Maks pindah
              </Label>
              <Input
                id="r-moves"
                type="number"
                min={0}
                max={5}
                disabled={!canManage}
                value={rules.maxCampusMovesPerDay}
                onChange={(e) =>
                  setRules((p) => ({ ...p, maxCampusMovesPerDay: Number(e.target.value) || 1 }))
                }
                className="h-8 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="r-free" className="text-[11px]">
                Hari kosong
              </Label>
              <Input
                id="r-free"
                type="number"
                min={0}
                max={3}
                disabled={!canManage}
                value={rules.minFreeDaysPerWeek}
                onChange={(e) =>
                  setRules((p) => ({ ...p, minFreeDaysPerWeek: Number(e.target.value) || 1 }))
                }
                className="h-8 text-xs"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Right: Tabbed Matrix (Jam Non-Pelajaran / Ketidaksediaan Guru) */}
      <Card className="lg:col-span-7">
        <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex rounded-lg border border-border bg-muted/40 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setMatrixTab('school')}
              className={`rounded-md px-3 py-1.5 font-medium ${
                matrixTab === 'school'
                  ? 'bg-background text-foreground shadow-2xs'
                  : 'text-muted-foreground'
              }`}
            >
              Jam Non-Pelajaran ({schoolBlocks.length})
            </button>
            <button
              type="button"
              onClick={() => setMatrixTab('teacher')}
              className={`rounded-md px-3 py-1.5 font-medium ${
                matrixTab === 'teacher'
                  ? 'bg-background text-foreground shadow-2xs'
                  : 'text-muted-foreground'
              }`}
            >
              Ketidaksediaan Guru
            </button>
          </div>

          {matrixTab === 'school' && canManage && schoolBlocks.length > 0 && (
            <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => setSchoolBlocks([])}>
              Reset
            </Button>
          )}
        </CardHeader>

        <CardContent className="space-y-3 overflow-x-auto">
          {matrixTab === 'teacher' && (
            <select
              value={selectedTeacherId}
              onChange={(e) => setSelectedTeacherId(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({(teacherTimeOff[t.id] || []).length} jam diblokir)
                </option>
              ))}
            </select>
          )}

          <table className="w-full border-collapse text-center text-xs">
            <thead>
              <tr>
                <th className="w-16 border border-border bg-muted/40 px-2 py-1.5">JP</th>
                {days.map((d) => (
                  <th key={d.day} className="border border-border bg-muted/40 px-2 py-1.5">
                    {d.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: maxPeriods }, (_, idx) => idx + 1).map((p) => (
                <tr key={p}>
                  <td className="border border-border bg-muted/20 px-2 py-1 font-mono font-medium">
                    JP {p}
                  </td>
                  {days.map((d) => {
                    const outOfRange = p > d.periods;
                    if (outOfRange) {
                      return (
                        <td key={d.day} className="border border-border bg-muted/30 p-0.5 text-muted-foreground/40">
                          —
                        </td>
                      );
                    }
                    const blocked =
                      matrixTab === 'school'
                        ? isSchoolBlocked(d.day, p)
                        : isTeacherOff(selectedTeacherId, d.day, p);
                    return (
                      <td key={d.day} className="border border-border p-0.5">
                        <button
                          type="button"
                          disabled={!canManage}
                          onClick={() =>
                            matrixTab === 'school'
                              ? toggleSchoolBlock(d.day, p)
                              : toggleTeacherOff(d.day, p)
                          }
                          className={`h-7 w-full rounded text-[11px] font-medium transition-colors ${
                            blocked
                              ? 'bg-destructive/15 text-destructive hover:bg-destructive/25'
                              : 'bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20'
                          }`}
                        >
                          {blocked ? 'Tutup' : 'Aktif'}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
