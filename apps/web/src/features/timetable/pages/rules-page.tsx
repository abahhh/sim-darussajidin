import { TimetableRulesTab } from '../components/timetable-rules-tab';
import { TimetableShell } from '../components/timetable-shell';

export function Component() {
  return (
    <TimetableShell title="Batasan">
      {({ ws, plan, canManage, invalidate }) => (
        <TimetableRulesTab
          key={plan.id}
          plan={plan}
          teachers={ws.teachers}
          canManage={canManage}
          onChanged={invalidate}
        />
      )}
    </TimetableShell>
  );
}
