import { ClipboardCheck, DoorOpen, FilePlus, History, LayoutDashboard, Users } from 'lucide-react';
import type { RouteObject } from 'react-router';
import type { AppModule } from '@/config/modules';
const permission = 'perizinan.permit.read';
export const perizinanModule: AppModule = {
  key: 'perizinan', name: 'Perizinan Santri', icon: ClipboardCheck,
  menus: [
    { label: 'Dashboard Perizinan', path: '/perizinan', group: 'dashboard', permission, icon: LayoutDashboard },
    { label: 'Pengajuan Izin', path: '/perizinan/pengajuan', group: 'transaction', permission, icon: FilePlus },
    { label: 'Persetujuan Izin', path: '/perizinan/persetujuan', group: 'transaction', permission, icon: ClipboardCheck },
    { label: 'Pos Gerbang', path: '/perizinan/gerbang', group: 'transaction', permission, icon: DoorOpen },
    { label: 'Santri di Luar Pondok', path: '/perizinan/luar', group: 'transaction', permission, icon: Users },
    { label: 'Riwayat & Rekapitulasi', path: '/perizinan/riwayat', group: 'transaction', permission, icon: History },
  ],
};
export const perizinanPages: Record<string, RouteObject['lazy']> = Object.fromEntries(
  perizinanModule.menus.map(menu => [menu.path, () => import('./page')]),
);
