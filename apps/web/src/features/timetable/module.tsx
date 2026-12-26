import {
  BookOpen,
  CalendarClock,
  CalendarDays,
  LayoutGrid,
  Printer,
  Settings2,
  SlidersHorizontal,
} from 'lucide-react';
import type { RouteObject } from 'react-router';

import type { AppModule } from '@/config/modules';

export const timetableModule: AppModule = {
  key: 'timetable',
  name: 'Generator Jadwal Cerdas',
  icon: CalendarClock,
  groupLabels: {
    transaction: 'Jadwal',
    master: 'Persiapan',
    report: 'Cetak',
  },
  menus: [
    {
      label: 'Susun jadwal',
      path: '/timetable',
      group: 'transaction',
      permission: 'timetable.schedule.read',
      icon: LayoutGrid,
    },
    {
      label: 'Jadwal saya',
      path: '/timetable/my',
      group: 'transaction',
      permission: 'timetable.schedule.read',
      icon: CalendarDays,
    },
    {
      label: 'Alokasi mapel',
      path: '/timetable/lessons',
      group: 'master',
      permission: 'timetable.schedule.manage',
      icon: BookOpen,
    },
    {
      label: 'Batasan',
      path: '/timetable/rules',
      group: 'master',
      permission: 'timetable.schedule.manage',
      icon: SlidersHorizontal,
    },
    {
      label: 'Jam & ruang',
      path: '/timetable/settings',
      group: 'master',
      permission: 'timetable.schedule.manage',
      icon: Settings2,
    },
    {
      label: 'Cetak & unduh',
      path: '/timetable/export',
      group: 'report',
      permission: 'timetable.schedule.read',
      icon: Printer,
    },
  ],
};

export const timetablePages: Record<string, RouteObject['lazy']> = {
  '/timetable': () => import('./pages/timetable-page'),
  '/timetable/my': () => import('./pages/my-schedule-page'),
  '/timetable/lessons': () => import('./pages/lessons-page'),
  '/timetable/rules': () => import('./pages/rules-page'),
  '/timetable/settings': () => import('./pages/settings-page'),
  '/timetable/export': () => import('./pages/export-page'),
};
