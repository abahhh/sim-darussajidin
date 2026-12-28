import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { useUpdateWebsiteSettings } from '../hooks';
import { getInstitutionTerms, RECOMMENDED_LAYOUT } from '../site-terms';
import {
  type InstalledCommunityTheme,
  type InstitutionType,
  type WebsiteAchievementItem,
  type WebsiteConfig,
  type WebsiteCustomExtracurricular,
  type WebsiteDownloadItem,
  type WebsiteEventItem,
  type WebsiteExtracurricularExtra,
  type WebsiteGalleryAlbum,
  type WebsiteHighlightItem,
  type WebsiteLayoutPreset,
  type WebsiteNavItem,
  type WebsitePartnerItem,
  type WebsiteProgramItem,
  type WebsiteStaticPage,
  type WebsiteTeacherProfile,
} from '../types';
import { type SettingsFormValues, settingsSchema } from '../website-settings-schema';
import {
  buildWebsiteSettingsPayload,
  showWebsiteConflictToast,
} from './website-settings-form-helpers';

export function useWebsiteSettingsForm({
  initialConfig,
  updatedAt,
  majors,
  initialTab = 'theme',
  websiteHref,
}: {
  initialConfig: WebsiteConfig;
  updatedAt?: string | null;
  majors: { code: string; name: string }[];
  initialTab?: string;
  websiteHref?: string;
}) {
  const updateMut = useUpdateWebsiteSettings();
  const [tab, setTab] = useState(initialTab);
  const [layoutPreset, setLayoutPreset] = useState<WebsiteLayoutPreset>(
    initialConfig.layoutPreset ?? 'classic',
  );
  const [activeCommunityThemeId, setActiveCommunityThemeId] = useState<string | null>(
    initialConfig.activeCommunityThemeId ?? null,
  );
  const [installedThemes, setInstalledThemes] = useState<InstalledCommunityTheme[]>(
    () => initialConfig.installedThemes ?? [],
  );
  const [customHtml, setCustomHtml] = useState(initialConfig.customHtml ?? '');
  const [customCss, setCustomCss] = useState(initialConfig.customCss ?? '');
  const [customHeaderHtml, setCustomHeaderHtml] = useState(initialConfig.customHeaderHtml ?? '');
  const [customFooterHtml, setCustomFooterHtml] = useState(initialConfig.customFooterHtml ?? '');

  const selectBuiltinLayout = (preset: WebsiteLayoutPreset) => {
    setLayoutPreset(preset);
    setActiveCommunityThemeId(null);
    setCustomHtml('');
    setCustomCss('');
    setCustomHeaderHtml('');
    setCustomFooterHtml('');
  };

  const selectInstalledTheme = (theme: InstalledCommunityTheme) => {
    setLayoutPreset(theme.baseLayout);
    setActiveCommunityThemeId(theme.id);
    setCustomHtml(theme.customHtml ?? '');
    setCustomCss(theme.customCss ?? '');
    setCustomHeaderHtml(theme.customHeaderHtml ?? '');
    setCustomFooterHtml(theme.customFooterHtml ?? '');
  };
  const institutionType: InstitutionType = initialConfig.institutionType ?? 'smk';
  const terms = getInstitutionTerms(institutionType);
  const recommendedLayout = RECOMMENDED_LAYOUT[institutionType];
  const [highlights, setHighlights] = useState<WebsiteHighlightItem[]>(
    () => initialConfig.highlights ?? [],
  );
  const [heroImages, setHeroImages] = useState<string[]>(() => initialConfig.heroImages ?? []);
  const [programs, setPrograms] = useState<WebsiteProgramItem[]>(
    () => initialConfig.programs ?? [],
  );
  const [pages, setPages] = useState<WebsiteStaticPage[]>(() => initialConfig.pages ?? []);
  const [albums, setAlbums] = useState<WebsiteGalleryAlbum[]>(() => initialConfig.albums ?? []);
  const [navItems, setNavItems] = useState<WebsiteNavItem[]>(() => initialConfig.navItems ?? []);
  const [events, setEvents] = useState<WebsiteEventItem[]>(() => initialConfig.events ?? []);
  const [showTeachersPublic, setShowTeachersPublic] = useState<boolean>(
    () => initialConfig.showTeachersPublic ?? true,
  );
  const [teacherProfiles, setTeacherProfiles] = useState<Record<string, WebsiteTeacherProfile>>(
    () => initialConfig.teacherProfiles ?? {},
  );
  const [showExtracurricularsPublic, setShowExtracurricularsPublic] = useState<boolean>(
    () => initialConfig.showExtracurricularsPublic ?? true,
  );
  const [extracurricularExtras, setExtracurricularExtras] = useState<
    Record<string, WebsiteExtracurricularExtra>
  >(() => initialConfig.extracurricularExtras ?? {});
  const [customExtracurriculars, setCustomExtracurriculars] = useState<
    WebsiteCustomExtracurricular[]
  >(() => initialConfig.customExtracurriculars ?? []);
  const [achievements, setAchievements] = useState<WebsiteAchievementItem[]>(
    () => initialConfig.achievements ?? [],
  );
  const [downloads, setDownloads] = useState<WebsiteDownloadItem[]>(
    () => initialConfig.downloads ?? [],
  );
  const [partnersTitle, setPartnersTitle] = useState(initialConfig.partnersTitle ?? '');
  const [partners, setPartners] = useState<WebsitePartnerItem[]>(
    () => initialConfig.partners ?? [],
  );
  const [programsTitle, setProgramsTitle] = useState(initialConfig.programsTitle ?? '');
  const programLabel =
    programsTitle.trim() ||
    (majors.length > 0
      ? terms.program
      : terms.level === 'paud'
        ? 'Program Kegiatan'
        : 'Program Unggulan');
  const [majorDrafts, setMajorDrafts] = useState<
    Record<string, { imageUrl: string; summary: string }>
  >(() => {
    const init: Record<string, { imageUrl: string; summary: string }> = {};
    for (const m of majors) {
      const cur = initialConfig.majorMedia?.[m.code];
      init[m.code] = {
        imageUrl: cur?.imageUrl ?? '',
        summary: cur?.summary ?? '',
      };
    }
    return init;
  });
  const [majorUrlError, setMajorUrlError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isDirty: formIsDirty },
  } = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      tagline: initialConfig.tagline,
      heroTitle: initialConfig.heroTitle,
      heroSubtitle: initialConfig.heroSubtitle,
      heroImageUrl: initialConfig.heroImageUrl ?? '',
      principalName: initialConfig.principalName,
      principalTitle: initialConfig.principalTitle,
      principalPhotoUrl: initialConfig.principalPhotoUrl ?? '',
      principalMessage: initialConfig.principalMessage,
      vision: initialConfig.vision,
      missionsText: initialConfig.missions.join('\n'),
      address: initialConfig.address,
      phone: initialConfig.phone,
      email: initialConfig.email,
      whatsappNumber: initialConfig.whatsappNumber ?? '',
      whatsappMessage: initialConfig.whatsappMessage ?? '',
      socialInstagram: initialConfig.socialInstagram ?? '',
      socialYoutube: initialConfig.socialYoutube ?? '',
      socialTiktok: initialConfig.socialTiktok ?? '',
      socialFacebook: initialConfig.socialFacebook ?? '',
      latitude: initialConfig.latitude?.toString() ?? '',
      longitude: initialConfig.longitude?.toString() ?? '',
      announcement: {
        enabled: initialConfig.announcement?.enabled ?? false,
        text: initialConfig.announcement?.text ?? '',
        linkLabel: initialConfig.announcement?.linkLabel ?? '',
        linkUrl: initialConfig.announcement?.linkUrl ?? '',
        expiresAt: initialConfig.announcement?.expiresAt ?? '',
      },
      popup: {
        enabled: initialConfig.popup?.enabled ?? false,
        title: initialConfig.popup?.title ?? '',
        imageUrl: initialConfig.popup?.imageUrl ?? '',
        linkLabel: initialConfig.popup?.linkLabel ?? '',
        linkUrl: initialConfig.popup?.linkUrl ?? '',
        startsAt: initialConfig.popup?.startsAt ?? '',
        endsAt: initialConfig.popup?.endsAt ?? '',
      },
    },
  });
  const latText = useWatch({ control, name: 'latitude' });
  const lngText = useWatch({ control, name: 'longitude' });
  const pickedPoint =
    latText !== '' &&
    lngText !== '' &&
    Number.isFinite(Number(latText)) &&
    Number.isFinite(Number(lngText))
      ? { latitude: Number(latText), longitude: Number(lngText) }
      : null;
  const updateMajorField = (code: string, field: 'imageUrl' | 'summary', value: string) => {
    setMajorUrlError(null);
    setMajorDrafts((prev) => ({
      ...prev,
      [code]: {
        imageUrl: prev[code]?.imageUrl ?? '',
        summary: prev[code]?.summary ?? '',
        [field]: value,
      },
    }));
  };
  const onSubmit = (values: SettingsFormValues) => {
    const built = buildWebsiteSettingsPayload({
      values,
      majors,
      majorDrafts,
      layoutPreset,
      heroImages,
      highlights,
      programsTitle,
      programs,
      pages,
      albums,
      navItems,
      events,
      showTeachersPublic,
      teacherProfiles,
      showExtracurricularsPublic,
      extracurricularExtras,
      customExtracurriculars,
      achievements,
      downloads,
      partnersTitle,
      partners,
      customHtml,
      customCss,
      customHeaderHtml,
      customFooterHtml,
      activeCommunityThemeId,
      installedThemes,
      updatedAt,
    });
    if (!built.ok) {
      setMajorUrlError(built.error);
      return;
    }
    setMajorUrlError(null);

    updateMut.mutate(built.payload, {
      onSuccess: () =>
        toast.success('Pengaturan website sekolah berhasil disimpan', {
          action: websiteHref
            ? {
                label: 'Lihat Website',
                onClick: () => window.open(websiteHref, '_blank', 'noopener,noreferrer'),
              }
            : undefined,
        }),
      onError: (err) => {
        showWebsiteConflictToast(err);
      },
    });
  };

  const hasUnsavedChanges =
    formIsDirty ||
    layoutPreset !== (initialConfig.layoutPreset ?? 'classic') ||
    activeCommunityThemeId !== (initialConfig.activeCommunityThemeId ?? null) ||
    programsTitle !== (initialConfig.programsTitle ?? '') ||
    customHtml !== (initialConfig.customHtml ?? '') ||
    customCss !== (initialConfig.customCss ?? '') ||
    customHeaderHtml !== (initialConfig.customHeaderHtml ?? '') ||
    customFooterHtml !== (initialConfig.customFooterHtml ?? '') ||
    JSON.stringify(highlights) !== JSON.stringify(initialConfig.highlights ?? []) ||
    JSON.stringify(heroImages) !== JSON.stringify(initialConfig.heroImages ?? []) ||
    JSON.stringify(programs) !== JSON.stringify(initialConfig.programs ?? []) ||
    JSON.stringify(pages) !== JSON.stringify(initialConfig.pages ?? []) ||
    JSON.stringify(albums) !== JSON.stringify(initialConfig.albums ?? []) ||
    JSON.stringify(navItems) !== JSON.stringify(initialConfig.navItems ?? []) ||
    JSON.stringify(events) !== JSON.stringify(initialConfig.events ?? []) ||
    showTeachersPublic !== (initialConfig.showTeachersPublic ?? true) ||
    JSON.stringify(teacherProfiles) !== JSON.stringify(initialConfig.teacherProfiles ?? {}) ||
    showExtracurricularsPublic !== (initialConfig.showExtracurricularsPublic ?? true) ||
    JSON.stringify(extracurricularExtras) !==
      JSON.stringify(initialConfig.extracurricularExtras ?? {}) ||
    JSON.stringify(customExtracurriculars) !==
      JSON.stringify(initialConfig.customExtracurriculars ?? []) ||
    JSON.stringify(achievements) !== JSON.stringify(initialConfig.achievements ?? []) ||
    JSON.stringify(downloads) !== JSON.stringify(initialConfig.downloads ?? []) ||
    partnersTitle !== (initialConfig.partnersTitle ?? '') ||
    JSON.stringify(partners) !== JSON.stringify(initialConfig.partners ?? []) ||
    JSON.stringify(installedThemes) !== JSON.stringify(initialConfig.installedThemes ?? []) ||
    majors.some((m) => {
      const cur = initialConfig.majorMedia?.[m.code];
      const draft = majorDrafts[m.code];
      return (
        (draft?.imageUrl ?? '') !== (cur?.imageUrl ?? '') ||
        (draft?.summary ?? '') !== (cur?.summary ?? '')
      );
    });

  const savePatch = async (
    patch: Partial<WebsiteConfig> & { primaryColor?: string; accentColor?: string },
    successMessage?: string,
  ) => {
    try {
      await updateMut.mutateAsync({
        ...patch,
        ...(updatedAt ? { expectedUpdatedAt: updatedAt } : {}),
      });
      if (successMessage) {
        toast.success(successMessage);
      }
    } catch (err) {
      if (!showWebsiteConflictToast(err)) {
        toast.error(err instanceof Error ? err.message : 'Gagal menyimpan perubahan.');
      }
      throw err;
    }
  };

  return {
    initialConfig,
    updateMut,
    savePatch,
    hasUnsavedChanges,
    tab,
    setTab,
    layoutPreset,
    setLayoutPreset,
    activeCommunityThemeId,
    setActiveCommunityThemeId,
    installedThemes,
    setInstalledThemes,
    customHtml,
    setCustomHtml,
    customCss,
    setCustomCss,
    customHeaderHtml,
    setCustomHeaderHtml,
    customFooterHtml,
    setCustomFooterHtml,
    selectBuiltinLayout,
    selectInstalledTheme,
    institutionType,
    terms,
    recommendedLayout,
    highlights,
    setHighlights,
    heroImages,
    setHeroImages,
    programs,
    setPrograms,
    pages,
    setPages,
    albums,
    setAlbums,
    navItems,
    setNavItems,
    events,
    setEvents,
    showTeachersPublic,
    setShowTeachersPublic,
    teacherProfiles,
    setTeacherProfiles,
    showExtracurricularsPublic,
    setShowExtracurricularsPublic,
    extracurricularExtras,
    setExtracurricularExtras,
    customExtracurriculars,
    setCustomExtracurriculars,
    achievements,
    setAchievements,
    downloads,
    setDownloads,
    partnersTitle,
    setPartnersTitle,
    partners,
    setPartners,
    programsTitle,
    setProgramsTitle,
    programLabel,
    majorDrafts,
    setMajorDrafts,
    majorUrlError,
    setMajorUrlError,
    register,
    handleSubmit,
    setValue,
    control,
    errors,
    latText,
    lngText,
    pickedPoint,
    updateMajorField,
    onSubmit,
  };
}

export type WebsiteSettingsFormState = ReturnType<typeof useWebsiteSettingsForm>;
