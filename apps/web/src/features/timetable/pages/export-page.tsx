import { TimetableExportTab } from '../components/timetable-export-tab';
import { TimetableShell } from '../components/timetable-shell';

export function Component() {
  return (
    <TimetableShell title="Cetak & Unduh">
      {({ ws, plan, canManage, invalidate }) => (
        <TimetableExportTab
          schoolName={ws.school?.name ?? ''}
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
