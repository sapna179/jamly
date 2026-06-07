import { ITrack } from '@/types';

export const QUEUE_STORAGE_KEY = 'jamly_queue_v1';
export const QUEUE_HISTORY_KEY = 'jamly_queue_history_v1';
export const QUEUE_SETTINGS_KEY = 'jamly_queue_settings_v1';
export const QUEUE_STATS_KEY = 'jamly_queue_stats_v1';

export type QueueTab = 'queue' | 'history';

export interface QueuePersistedState {
  queue: ITrack[];
  queueIndex: number;
  savedAt: number;
}

export interface QueueSettings {
  autoFillQueue: boolean;
  restorePromptDismissed: boolean;
}

export interface QueueSessionStats {
  dateKey: string;
  songsAddedToday: number;
  artistCounts: Record<string, number>;
}

export const defaultQueueSettings: QueueSettings = {
  autoFillQueue: false,
  restorePromptDismissed: false,
};

export const slimTrack = (track: ITrack): ITrack => ({
  id: track.id,
  poster_path: track.poster_path,
  original_title: track.original_title || track.name || '',
  name: track.name || track.original_title || '',
  overview: track.overview || '',
  backdrop_path: track.backdrop_path || track.poster_path,
  artist: track.artist,
  album: track.album,
  duration: track.duration,
  preview_url: track.preview_url,
  spotify_id: track.spotify_id,
  title: track.title,
});

export const getTrackTitle = (track: ITrack) =>
  track.original_title || track.name || track.title || 'Unknown Track';

export const formatQueueDuration = (tracks: ITrack[]): string => {
  const totalMs = tracks.reduce((sum, t) => sum + (t.duration ?? 180000), 0);
  const mins = Math.round(totalMs / 60000);
  if (mins < 1) return '< 1 min';
  return `${mins} min${mins === 1 ? '' : 's'}`;
};

export const getTodayKey = () => new Date().toISOString().slice(0, 10);

export const getTopArtist = (counts: Record<string, number>): string | null => {
  const entries = Object.entries(counts).filter(([, c]) => c > 0);
  if (!entries.length) return null;
  entries.sort((a, b) => b[1] - a[1]);
  return entries[0][0];
};

export const dedupeQueueTracks = (tracks: ITrack[], fromIndex: number): ITrack[] => {
  const seen = new Set<string>();
  return tracks.map((track, index) => {
    if (index <= fromIndex) {
      seen.add(track.id);
      return track;
    }
    if (seen.has(track.id)) return null;
    seen.add(track.id);
    return track;
  }).filter((t): t is ITrack => t !== null);
};

export const isTypingTarget = (target: EventTarget | null): boolean => {
  if (!target || !(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    target.isContentEditable ||
    target.closest('[role="dialog"]') !== null
  );
};

export const triggerHaptic = () => {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    navigator.vibrate(10);
  }
};
