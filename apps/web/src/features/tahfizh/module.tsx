import { BookOpen, ClipboardCheck, NotebookPen, Users, FileSpreadsheet, FileText, LayoutDashboard } from 'lucide-react';
import type { RouteObject } from 'react-router';
import type { AppModule } from '@/config/modules';

export const tahfizhModule: AppModule = {
  key: 'tahfizh',
  name: 'Tahfizh',
  icon: BookOpen,
  menus: [
    { label: 'Dashboard Tahfizh', path: '/tahfizh/dashboard', group: 'dashboard', permission: 'tahfizh.recap.read', icon: LayoutDashboard },
    { label: 'Kelompok halaqah', path: '/tahfizh/halaqahs', group: 'master', permission: 'tahfizh.halaqah.read', icon: Users },
    { label: 'Rekapitulasi Tahfizh', path: '/tahfizh', group: 'transaction', permission: 'tahfizh.recap.read', icon: NotebookPen },
    { label: 'Ujian Tahfizh', path: '/tahfizh/exams', group: 'transaction', permission: 'tahfizh.exam.read', icon: ClipboardCheck },
    { label: 'Rekap Nilai', path: '/tahfizh/grades', group: 'transaction', permission: 'tahfizh.grade.read', icon: FileSpreadsheet },
    { label: 'Rapor Tahfizh', path: '/tahfizh/reports', group: 'transaction', permission: 'tahfizh.grade.read', icon: FileText },
  ],
};
export const tahfizhPages: Record<string, RouteObject['lazy']> = {
  '/tahfizh/dashboard': () => import('./pages/dashboard-page'),
  '/tahfizh/halaqahs': () => import('./pages/halaqahs-page'),
  '/tahfizh/reports': () => import('./pages/reports-page'),
  '/tahfizh/grades': () => import('./pages/grades-page'),
  '/tahfizh/exams': () => import('./pages/exams-page'),
  '/tahfizh': () => import('./pages/recaps-page'),
};
