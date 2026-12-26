import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { DiagnosticReport } from '../solver';

export function TimetableCapacityCard({ diagnostic }: { diagnostic: DiagnosticReport }) {
  return (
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
  );
}
