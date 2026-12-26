import { TimetableBoardTab } from '../components/timetable-board-tab';
import { TimetableShell } from '../components/timetable-shell';

export function Component() {
  return (
    <TimetableShell title="Susun Jadwal">
      {({ ws, plan, canManage, canPublish, invalidate }) => (
        <TimetableBoardTab
          key={`${plan.id}-${plan.slots.length}-${plan.status}`}
          plan={plan}
          classrooms={ws.classrooms}
          teachers={ws.teachers}
          subjects={ws.subjects}
          canManage={canManage}
          canPublish={canPublish}
          onChanged={invalidate}
        />
      )}
    </TimetableShell>
  );
}
