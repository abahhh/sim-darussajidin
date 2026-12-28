import { useSearchParams } from 'react-router';

import { TabsList, TabsTrigger } from '@/components/ui/tabs';

import { AlumniPublicTab } from '../components/website-alumni-tab';
import { WebsiteSectionShell } from '../components/website-section-shell';
import { TeachersTab } from '../components/website-teachers-tab';

const VALID_TABS = new Set(['teachers', 'alumni']);

export function Component() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryTab = searchParams.get('tab') ?? '';
  const initialTab = VALID_TABS.has(queryTab) ? queryTab : 'teachers';

  return (
    <WebsiteSectionShell
      title="Direktori PTK & Alumni"
      description="Atur tampilan publik Direktori Guru/PTK (/guru) dan Direktori Sebaran Alumni (/alumni) secara aman tanpa data kontak pribadi."
      initialTab={initialTab}
      hideSaveBar
      onTabChange={(nextTab) => {
        setSearchParams(
          (prev) => {
            const next = new URLSearchParams(prev);
            next.set('tab', nextTab);
            return next;
          },
          { replace: true },
        );
      }}
      tabsList={() => (
        <TabsList className="w-full justify-start overflow-x-auto">
          <TabsTrigger value="teachers">Direktori PTK (/guru)</TabsTrigger>
          <TabsTrigger value="alumni">Direktori Alumni (/alumni)</TabsTrigger>
        </TabsList>
      )}
    >
      {({ settings, canManage, teachers, schoolSlug }) => (
        <>
          <TeachersTab settings={settings} canManage={canManage} teachers={teachers} />
          <AlumniPublicTab settings={settings} canManage={canManage} schoolSlug={schoolSlug} />
        </>
      )}
    </WebsiteSectionShell>
  );
}
