const CHANNEL_NAME = 'simschool:school-context';

type SchoolSwitchMessage = {
  type: 'switched';
  schoolId: string;
  schoolName?: string;
};

type MismatchListener = (nextSchoolName?: string) => void;

let tabSchoolId: string | null = null;
const listeners = new Set<MismatchListener>();
let channel: BroadcastChannel | null = null;

function notifyMismatch(nextSchoolName?: string) {
  for (const listener of listeners) {
    listener(nextSchoolName);
  }
}

function ensureChannel() {
  if (channel || typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return;
  try {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.addEventListener('message', (event: MessageEvent<SchoolSwitchMessage>) => {
      const data = event.data;
      if (data?.type !== 'switched' || !data.schoolId) return;
      if (tabSchoolId && tabSchoolId !== data.schoolId) {
        notifyMismatch(data.schoolName);
      }
    });
  } catch {
    channel = null;
  }
}

export function getTabSchoolId(): string | null {
  return tabSchoolId;
}

/**
 * Mengunci schoolId aktif milik tab ini pada muatan pertama `/me`.
 * Jika tab ini sudah terkunci ke sekolah A tetapi `/me` mengembalikan sekolah B
 * (karena tab lain berpindah sekolah), `tabSchoolId` TIDAK ditimpa agar header
 * `X-School-Id` tetap memblokir penyimpanan lintas sekolah di backend.
 */
export function initTabSchoolContext(schoolId: string, schoolName?: string): boolean {
  ensureChannel();
  if (!schoolId) return true;
  if (tabSchoolId === null) {
    tabSchoolId = schoolId;
    return true;
  }
  if (tabSchoolId !== schoolId) {
    notifyMismatch(schoolName);
    return false;
  }
  return true;
}

export function setTabSchoolContext(
  schoolId: string,
  schoolName?: string,
  broadcast = false,
): void {
  ensureChannel();
  tabSchoolId = schoolId || null;
  if (broadcast && schoolId && channel) {
    try {
      channel.postMessage({
        type: 'switched',
        schoolId,
        schoolName,
      } satisfies SchoolSwitchMessage);
    } catch {
      // Abaikan jika channel sudah tertutup
    }
  }
}

export function clearTabSchoolContext(): void {
  tabSchoolId = null;
}

export function notifySchoolContextMismatch(nextSchoolName?: string): void {
  notifyMismatch(nextSchoolName);
}

export function subscribeSchoolContextMismatch(listener: MismatchListener): () => void {
  ensureChannel();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
