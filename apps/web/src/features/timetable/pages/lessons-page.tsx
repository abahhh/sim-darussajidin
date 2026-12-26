import { TimetableLessonsTab } from '../components/timetable-lessons-tab';
import { TimetableShell } from '../components/timetable-shell';

export function Component() {
  return (
    <TimetableShell title="Alokasi Mapel">
      {({ ws, plan, canManage, invalidate }) => (
        <TimetableLessonsTab
          plan={plan}
          classrooms={ws.classrooms}
          teachers={ws.teachers}
          subjects={ws.subjects}
          canManage={canManage}
          onChanged={invalidate}
        />
      )}
    </TimetableShell>
  );
}
