import { useSearchParams } from 'react-router';

import { TabsList, TabsTrigger } from '@/components/ui/tabs';

import { ExtrasTab } from '../components/website-extras-tab';
import { PartnersTab } from '../components/website-partners-tab';
import { WebsiteSectionShell } from '../components/website-section-shell';

const VALID_TABS = new Set(['partners', 'extras']);

export function Component() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryTab = searchParams.get('tab') ?? '';
  const initialTab = VALID_TABS.has(queryTab) ? queryTab : 'partners';

  return (
    <WebsiteSectionShell
      title="Mitra, Video & Testimoni"
      description="Kelola logo mitra/DUDI, video profil YouTube, alur SPMB, testimoni alumni/orang tua, dan FAQ beranda publik."
      initialTab={initialTab}
      hideSaveBar={(s) => s.tab === 'extras'}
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
      tabsList={({ settings }) => (
        <TabsList className="w-full justify-start overflow-x-auto">
          <TabsTrigger value="partners">
            Mitra &amp; Kerja Sama ({settings.partners.length})
          </TabsTrigger>
          <TabsTrigger value="extras">Video, Testimoni &amp; FAQ</TabsTrigger>
        </TabsList>
      )}
    >
      {({ settings, canManage }) => (
        <>
          <PartnersTab settings={settings} canManage={canManage} />
          <ExtrasTab settings={settings} canManage={canManage} />
        </>
      )}
    </WebsiteSectionShell>
  );
}
