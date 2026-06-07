import { ITrack } from '@/types';
import {
  QUEUE_STORAGE_KEY,
  QUEUE_HISTORY_KEY,
  QUEUE_SETTINGS_KEY,
  QUEUE_STATS_KEY,
  QueuePersistedState,
  QueueSettings,
  QueueSessionStats,
  defaultQueueSettings,
  slimTrack,
  getTodayKey,
} from './queueHelpers';

export const loadPersistedQueue = (): QueuePersistedState | null => {
  try {
    const raw = localStorage.getItem(QUEUE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as QueuePersistedState;
    if (!parsed.queue?.length) return null;
    return parsed;
  } catch {
    return null;
  }
};

export const savePersistedQueue = (queue: ITrack[], queueIndex: number) => {
  const payload: QueuePersistedState = {
    queue: queue.map(slimTrack),
    queueIndex,
    savedAt: Date.now(),
  };
  localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(payload));
};

export const clearPersistedQueue = () => {
  localStorage.removeItem(QUEUE_STORAGE_KEY);
};

export const loadHistory = (): ITrack[] => {
  try {
    const raw = localStorage.getItem(QUEUE_HISTORY_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as ITrack[];
  } catch {
    return [];
  }
};

export const saveHistory = (history: ITrack[]) => {
  localStorage.setItem(
    QUEUE_HISTORY_KEY,
    JSON.stringify(history.slice(0, 50).map(slimTrack))
  );
};

export const loadQueueSettings = (): QueueSettings => {
  try {
    const raw = localStorage.getItem(QUEUE_SETTINGS_KEY);
    if (!raw) return { ...defaultQueueSettings };
    return { ...defaultQueueSettings, ...JSON.parse(raw) };
  } catch {
    return { ...defaultQueueSettings };
  }
};

export const saveQueueSettings = (settings: QueueSettings) => {
  localStorage.setItem(QUEUE_SETTINGS_KEY, JSON.stringify(settings));
};

export const loadSessionStats = (): QueueSessionStats => {
  const today = getTodayKey();
  try {
    const raw = localStorage.getItem(QUEUE_STATS_KEY);
    if (!raw) {
      return { dateKey: today, songsAddedToday: 0, artistCounts: {} };
    }
    const parsed = JSON.parse(raw) as QueueSessionStats;
    if (parsed.dateKey !== today) {
      return { dateKey: today, songsAddedToday: 0, artistCounts: {} };
    }
    return parsed;
  } catch {
    return { dateKey: today, songsAddedToday: 0, artistCounts: {} };
  }
};

export const saveSessionStats = (stats: QueueSessionStats) => {
  localStorage.setItem(QUEUE_STATS_KEY, JSON.stringify(stats));
};
