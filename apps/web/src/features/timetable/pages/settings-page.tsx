import { TimetableSettingsTab } from '../components/timetable-settings-tab';
import { TimetableShell } from '../components/timetable-shell';

export function Component() {
  return (
    <TimetableShell title="Jam & Ruang">
      {({ ws, plan, diagnostic, canManage, invalidate }) => (
        <TimetableSettingsTab
          key={plan.id}
          plan={plan}
          classrooms={ws.classrooms}
          diagnostic={diagnostic}
          canManage={canManage}
          onChanged={invalidate}
        />
      )}
    </TimetableShell>
  );
}
