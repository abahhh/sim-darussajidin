import { toast } from 'sonner';
import { ApiError } from '@/lib/api';
import type {
  InstalledCommunityTheme,
  MajorMediaItem,
  WebsiteAchievementItem,
  WebsiteConfig,
  WebsiteCustomExtracurricular,
  WebsiteDownloadItem,
  WebsiteEventItem,
  WebsiteExtracurricularExtra,
  WebsiteGalleryAlbum,
  WebsiteHighlightItem,
  WebsiteLayoutPreset,
  WebsiteNavItem,
  WebsitePartnerItem,
  WebsiteProgramItem,
  WebsiteStaticPage,
  WebsiteTeacherProfile,
} from '../types';
import type { SettingsFormValues } from '../website-settings-schema';

export function isValidWebsiteImageRef(u: string): boolean {
  return (
    /^https?:\/\//i.test(u) ||
    /^\/api\/public\/blog\/media\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(webp|png|jpg)$/i.test(u) ||
    /^\/api\/public\/institution\/media\/[0-9a-f-]{36}\.(webp|png|jpg)$/i.test(u)
  );
}

export function showWebsiteConflictToast(err: unknown): boolean {
  if (err instanceof ApiError && err.code === 'WEBSITE_CONFIG_CONFLICT') {
    toast.warning(err.message, {
      id: 'website-config-conflict',
      duration: Infinity,
      action: {
        label: 'Muat ulang',
        onClick: () => window.location.reload(),
      },
    });
    return true;
  }
  return false;
}

export interface BuildWebsitePayloadInput {
  values: SettingsFormValues;
  majors: { code: string; name: string }[];
  majorDrafts: Record<string, { imageUrl: string; summary: string }>;
  layoutPreset: WebsiteLayoutPreset;
  heroImages: string[];
  highlights: WebsiteHighlightItem[];
  programsTitle: string;
  programs: WebsiteProgramItem[];
  pages: WebsiteStaticPage[];
  albums: WebsiteGalleryAlbum[];
  navItems: WebsiteNavItem[];
  events: WebsiteEventItem[];
  showTeachersPublic: boolean;
  teacherProfiles: Record<string, WebsiteTeacherProfile>;
  showExtracurricularsPublic: boolean;
  extracurricularExtras: Record<string, WebsiteExtracurricularExtra>;
  customExtracurriculars: WebsiteCustomExtracurricular[];
  achievements: WebsiteAchievementItem[];
  downloads: WebsiteDownloadItem[];
  partnersTitle: string;
  partners: WebsitePartnerItem[];
  customHtml: string;
  customCss: string;
  customHeaderHtml: string;
  customFooterHtml: string;
  activeCommunityThemeId: string | null;
  installedThemes: InstalledCommunityTheme[];
  updatedAt?: string | null;
}

export function buildWebsiteSettingsPayload(
  input: BuildWebsitePayloadInput,
):
  | { ok: true; payload: Partial<WebsiteConfig> & { expectedUpdatedAt?: string } }
  | { ok: false; error: string } {
  const { values, majors, majorDrafts, programs } = input;
  const majorMedia: Record<string, MajorMediaItem> = {};
  for (const m of majors) {
    const draft = majorDrafts[m.code];
    const url = (draft?.imageUrl ?? '').trim();
    const summary = (draft?.summary ?? '').trim();
    if (url && !isValidWebsiteImageRef(url)) {
      return {
        ok: false,
        error: `URL gambar jurusan ${m.code} harus diawali http:// atau https://`,
      };
    }
    if (url || summary) {
      majorMedia[m.code] = { imageUrl: url || null, summary };
    }
  }

  const cleanPrograms = programs
    .map((p) => ({
      title: p.title.trim(),
      description: p.description.trim(),
      imageUrl: (p.imageUrl ?? '').trim() || null,
    }))
    .filter((p) => p.title.length > 0);
  const badProgram = cleanPrograms.find((p) => p.imageUrl && !isValidWebsiteImageRef(p.imageUrl));
  if (badProgram) {
    return {
      ok: false,
      error: `URL gambar program "${badProgram.title}" harus diawali http:// atau https://`,
    };
  }

  const missions = values.missionsText
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .slice(0, 15);

  return {
    ok: true,
    payload: {
      layoutPreset: input.layoutPreset,
      tagline: values.tagline,
      heroTitle: values.heroTitle,
      heroSubtitle: values.heroSubtitle,
      heroImageUrl: values.heroImageUrl || null,
      heroImages: input.heroImages
        .map((u) => u.trim())
        .filter(Boolean)
        .slice(0, 5),
      principalName: values.principalName,
      principalTitle: values.principalTitle,
      principalPhotoUrl: values.principalPhotoUrl || null,
      principalMessage: values.principalMessage,
      vision: values.vision,
      missions,
      address: values.address,
      latitude: values.latitude === '' ? null : Number(Number(values.latitude).toFixed(6)),
      longitude: values.longitude === '' ? null : Number(Number(values.longitude).toFixed(6)),
      phone: values.phone,
      email: values.email,
      whatsappNumber: values.whatsappNumber,
      whatsappMessage: values.whatsappMessage,
      socialInstagram: values.socialInstagram,
      socialYoutube: values.socialYoutube,
      socialTiktok: values.socialTiktok,
      socialFacebook: values.socialFacebook,
      highlights: input.highlights
        .map((h) => ({ title: h.title.trim(), description: h.description.trim() }))
        .filter((h) => h.title.length > 0),
      announcement: {
        enabled: values.announcement.enabled,
        text: values.announcement.text.trim(),
        linkLabel: values.announcement.linkLabel.trim(),
        linkUrl: values.announcement.linkUrl.trim(),
        expiresAt: values.announcement.expiresAt.trim(),
      },
      popup: {
        enabled: values.popup.enabled,
        title: values.popup.title.trim(),
        imageUrl: values.popup.imageUrl.trim() || null,
        linkLabel: values.popup.linkLabel.trim(),
        linkUrl: values.popup.linkUrl.trim(),
        startsAt: values.popup.startsAt.trim(),
        endsAt: values.popup.endsAt.trim(),
      },
      majorMedia,
      programsTitle: input.programsTitle.trim(),
      programs: cleanPrograms,
      pages: input.pages
        .map((p) => ({
          slug: p.slug
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9-]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 60),
          title: p.title.trim(),
          content: p.content,
          showInNav: p.showInNav,
        }))
        .filter((p) => p.slug.length > 0 && p.title.length > 0),
      albums: input.albums
        .map((a) => ({
          id: a.id.trim() || `album-${Date.now()}`,
          title: a.title.trim(),
          description: a.description.trim(),
          date: a.date.trim(),
          photos: a.photos.filter((ph) => ph.url.trim().length > 0).slice(0, 12),
        }))
        .filter((a) => a.title.length > 0),
      navItems: input.navItems
        .map((item) => ({
          id: item.id.trim() || `nav-${Date.now()}`,
          label: item.label.trim(),
          target: item.target.trim(),
          visible: item.visible,
          parentId: item.parentId?.trim() || null,
        }))
        .filter((item) => item.label.length > 0 && item.target.length > 0),
      events: input.events
        .map((ev) => ({
          ...ev,
          id: ev.id.trim() || `ev-${Date.now()}`,
          title: ev.title.trim(),
          startDate: ev.startDate.trim(),
          endDate: ev.endDate.trim(),
          time: ev.time.trim(),
          location: ev.location.trim(),
          description: ev.description.trim(),
        }))
        .filter((ev) => ev.title.length > 0 && ev.startDate.length > 0),
      showTeachersPublic: input.showTeachersPublic,
      teacherProfiles: input.teacherProfiles,
      showExtracurricularsPublic: input.showExtracurricularsPublic,
      extracurricularExtras: input.extracurricularExtras,
      customExtracurriculars: input.customExtracurriculars
        .map((ex) => ({
          ...ex,
          id: ex.id.trim() || `ex-${Date.now()}`,
          name: ex.name.trim(),
          coachName: ex.coachName.trim(),
          schedule: ex.schedule.trim(),
          description: ex.description.trim(),
          photoUrl: ex.photoUrl?.trim() || null,
        }))
        .filter((ex) => ex.name.length > 0),
      achievements: input.achievements
        .map((ac) => ({
          ...ac,
          id: ac.id.trim() || `ac-${Date.now()}`,
          title: ac.title.trim(),
          studentOrTeam: ac.studentOrTeam.trim(),
          year: ac.year.trim(),
          category: ac.category.trim(),
          description: ac.description.trim(),
          photoUrl: ac.photoUrl?.trim() || null,
        }))
        .filter((ac) => ac.title.length > 0),
      downloads: input.downloads
        .map((dl) => ({
          ...dl,
          id: dl.id.trim() || `dl-${Date.now()}`,
          title: dl.title.trim(),
          category: dl.category.trim(),
          url: dl.url.trim(),
          description: dl.description.trim(),
          publishedDate: dl.publishedDate.trim(),
        }))
        .filter((dl) => dl.title.length > 0 && dl.url.length > 0),
      partnersTitle: input.partnersTitle.trim(),
      partners: input.partners
        .map((p) => ({
          id: p.id.trim() || `pt-${Date.now()}`,
          name: p.name.trim(),
          logoUrl: p.logoUrl?.trim() || null,
          category: p.category.trim(),
          websiteUrl: p.websiteUrl.trim(),
        }))
        .filter((p) => p.name.length > 0),
      customHtml: input.customHtml,
      customCss: input.customCss,
      customHeaderHtml: input.customHeaderHtml,
      customFooterHtml: input.customFooterHtml,
      activeCommunityThemeId: input.activeCommunityThemeId,
      installedThemes: input.installedThemes,
      ...(input.updatedAt ? { expectedUpdatedAt: input.updatedAt } : {}),
    },
  };
}
