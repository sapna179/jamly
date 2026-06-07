import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { ITrack } from '@/types';
import { getMockData, shouldUseMockData } from '@/data/mockMusicData';
import {
  dedupeQueueTracks,
  formatQueueDuration,
  getTodayKey,
  getTopArtist,
  QueueTab,
  triggerHaptic,
} from '@/utils/queueHelpers';
import {
  loadPersistedQueue,
  savePersistedQueue,
  loadHistory,
  saveHistory,
  loadQueueSettings,
  saveQueueSettings,
  loadSessionStats,
  saveSessionStats,
  clearPersistedQueue,
} from '@/utils/queueStorage';

const MAX_HISTORY = 50;

export interface UseQueueOptions {
  playTrack: (track: ITrack) => void;
}

export const useQueue = ({ playTrack }: UseQueueOptions) => {
  const [queue, setQueue] = useState<ITrack[]>([]);
  const [queueIndex, setQueueIndex] = useState(0);
  const [history, setHistory] = useState<ITrack[]>(() => loadHistory());
  const [panelOpen, setPanelOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<QueueTab>('queue');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [settings, setSettings] = useState(() => loadQueueSettings());
  const [sessionStats, setSessionStats] = useState(() => loadSessionStats());
  const [pendingRestore, setPendingRestore] = useState<ReturnType<typeof loadPersistedQueue>>(null);
  const [lastSelectedTrack, setLastSelectedTrack] = useState<ITrack | null>(null);
  const [autoFillNotice, setAutoFillNotice] = useState<string | null>(null);

  const playTrackRef = useRef(playTrack);
  playTrackRef.current = playTrack;

  useEffect(() => {
    const saved = loadPersistedQueue();
    if (saved && !settings.restorePromptDismissed) {
      setPendingRestore(saved);
    }
  }, [settings.restorePromptDismissed]);

  useEffect(() => {
    if (!queue.length) return;
    const t = setTimeout(() => savePersistedQueue(queue, queueIndex), 400);
    return () => clearTimeout(t);
  }, [queue, queueIndex]);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  useEffect(() => {
    saveQueueSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveSessionStats(sessionStats);
  }, [sessionStats]);

  const recordAdd = useCallback((track: ITrack) => {
    const today = getTodayKey();
    setSessionStats((prev) => {
      const base =
        prev.dateKey === today
          ? prev
          : { dateKey: today, songsAddedToday: 0, artistCounts: {} };
      const artist = track.artist || 'Unknown Artist';
      return {
        dateKey: today,
        songsAddedToday: base.songsAddedToday + 1,
        artistCounts: {
          ...base.artistCounts,
          [artist]: (base.artistCounts[artist] || 0) + 1,
        },
      };
    });
  }, []);

  const upcoming = useMemo(
    () => (queueIndex < queue.length - 1 ? queue.slice(queueIndex + 1) : []),
    [queue, queueIndex]
  );

  const upcomingCount = upcoming.length;

  const pushToHistory = useCallback((track: ITrack) => {
    setHistory((prev) => {
      const next = [track, ...prev.filter((t) => t.id !== track.id)];
      return next.slice(0, MAX_HISTORY);
    });
  }, []);

  const addTrack = useCallback(
    (track: ITrack, opts?: { position?: 'end' | 'next'; openPanel?: boolean }) => {
      const position = opts?.position ?? 'end';
      const openPanel = opts?.openPanel ?? false;

      setQueue((prev) => {
        const exists = prev.findIndex((t) => t.id === track.id);
        if (exists >= 0 && position === 'end') return prev;

        let next = [...prev];
        if (!next.length) {
          next = [track];
          setQueueIndex(0);
          playTrackRef.current(track);
          recordAdd(track);
          return next;
        }

        if (position === 'next') {
          const insertAt = queueIndex + 1;
          next.splice(insertAt, 0, track);
        } else {
          next.push(track);
        }
        recordAdd(track);
        return next;
      });

      setLastSelectedTrack(track);
      if (openPanel) setPanelOpen(true);
    },
    [queueIndex, recordAdd]
  );

  const addToQueueAndOpen = useCallback(
    (track: ITrack) => {
      setQueue((prev) => {
        if (prev.some((t) => t.id === track.id)) {
          return prev;
        }
        let next = [...prev];
        if (!next.length) {
          setQueueIndex(0);
          playTrackRef.current(track);
          recordAdd(track);
          return [track];
        }
        next.push(track);
        recordAdd(track);
        return next;
      });
      setLastSelectedTrack(track);
      setPanelOpen(true);
      setActiveTab('queue');
    },
    [recordAdd]
  );

  const playTrackNow = useCallback(
    (track: ITrack) => {
      setLastSelectedTrack(track);
      setQueue((prev) => {
        const idx = prev.findIndex((t) => t.id === track.id);
        if (idx >= 0) {
          setQueueIndex(idx);
          return prev;
        }
        if (!prev.length) {
          setQueueIndex(0);
          return [track];
        }
        const current = prev[queueIndex];
        if (current && current.id !== track.id) {
          pushToHistory(current);
        }
        const next = [...prev];
        const insertAt = queueIndex + 1;
        next.splice(insertAt, 0, track);
        setQueueIndex(insertAt);
        return next;
      });
      playTrackRef.current(track);
    },
    [queueIndex, pushToHistory]
  );

  const insertPlayNext = useCallback(
    (track: ITrack) => {
      setQueue((prev) => {
        const without = prev.filter((t, i) => !(t.id === track.id && i > queueIndex));
        let next = [...without];
        if (!next.length) {
          setQueueIndex(0);
          playTrackRef.current(track);
          recordAdd(track);
          return [track];
        }
        const insertAt = Math.min(queueIndex + 1, next.length);
        const existingIdx = next.findIndex((t) => t.id === track.id);
        if (existingIdx >= 0 && existingIdx <= queueIndex) {
          next.splice(existingIdx, 1);
        }
        next.splice(insertAt, 0, track);
        recordAdd(track);
        return next;
      });
      triggerHaptic();
    },
    [queueIndex, recordAdd]
  );

  const removeAt = useCallback(
    (index: number) => {
      if (index < 0 || index >= queue.length) return;
      if (index === queueIndex) return;

      setQueue((prev) => {
        const next = prev.filter((_, i) => i !== index);
        return next.length ? next : prev;
      });
      setQueueIndex((prev) => (index < prev ? prev - 1 : prev));
      setSelectedIndex((prev) => {
        if (prev === null) return null;
        if (prev === index) return null;
        if (prev > index) return prev - 1;
        return prev;
      });
      triggerHaptic();
    },
    [queue.length, queueIndex]
  );

  const moveItem = useCallback(
    (from: number, to: number) => {
      if (from <= queueIndex || to <= queueIndex) return;
      if (from === to) return;

      setQueue((prev) => {
        const next = [...prev];
        const [item] = next.splice(from, 1);
        next.splice(to, 0, item);
        return next;
      });
      setSelectedIndex((prev) => {
        if (prev === from) return to;
        return prev;
      });
      triggerHaptic();
    },
    [queueIndex]
  );

  const clearUpcoming = useCallback(() => {
    setQueue((prev) => {
      if (!prev.length) return prev;
      const current = prev[queueIndex];
      if (!current) return [];
      setQueueIndex(0);
      return [current];
    });
    setSelectedIndex(null);
  }, [queueIndex]);

  const removeDuplicates = useCallback(() => {
    setQueue((prev) => dedupeQueueTracks(prev, queueIndex));
    triggerHaptic();
  }, [queueIndex]);

  const advanceToNext = useCallback(() => {
    const current = queue[queueIndex];
    if (current) pushToHistory(current);

    const nextIndex = queueIndex + 1;
    if (nextIndex < queue.length) {
      setQueueIndex(nextIndex);
      playTrackRef.current(queue[nextIndex]);
      return true;
    }

    if (settings.autoFillQueue) {
      tryAutoFill();
    }
    return false;
  }, [queue, queueIndex, pushToHistory, settings.autoFillQueue]);

  const skipToPrevious = useCallback(() => {
    if (queueIndex > 0) {
      const prevIndex = queueIndex - 1;
      setQueueIndex(prevIndex);
      playTrackRef.current(queue[prevIndex]);
      return;
    }
    playTrackRef.current(queue[queueIndex]);
  }, [queue, queueIndex]);

  const getQueuePosition = useCallback(
    (trackId: string): number | null => {
      const idx = queue.findIndex((t) => t.id === trackId);
      if (idx < 0) return null;
      return idx + 1;
    },
    [queue]
  );

  const restoreQueue = useCallback(() => {
    if (!pendingRestore) return;
    setQueue(pendingRestore.queue);
    setQueueIndex(
      Math.min(pendingRestore.queueIndex, pendingRestore.queue.length - 1)
    );
    setPendingRestore(null);
  }, [pendingRestore]);

  const dismissRestore = useCallback((dontAskAgain = false) => {
    setPendingRestore(null);
    clearPersistedQueue();
    if (dontAskAgain) {
      setSettings((s) => ({ ...s, restorePromptDismissed: true }));
    }
  }, []);

  const reAddFromHistory = useCallback(
    (track: ITrack) => {
      addTrack(track, { position: 'end' });
    },
    [addTrack]
  );

  const tryAutoFill = useCallback(() => {
    const need = 3 - upcomingCount;
    if (need <= 0 || !settings.autoFillQueue) return;

    const inQueue = new Set(queue.map((t) => t.id));
    let candidates: ITrack[] = [];

    if (shouldUseMockData()) {
      const popular = getMockData('tracks', 'popular');
      const latest = getMockData('tracks', 'latest');
      candidates = [...popular.results, ...latest.results];
    } else {
      const popular = getMockData('tracks', 'popular');
      candidates = popular.results;
    }

    const dominantArtist =
      queue[queueIndex]?.artist ||
      queue.find((t) => t.artist)?.artist;

    const filtered = candidates
      .filter((t) => !inQueue.has(t.id))
      .sort((a, b) => {
        if (!dominantArtist) return 0;
        const aMatch = a.artist === dominantArtist ? 1 : 0;
        const bMatch = b.artist === dominantArtist ? 1 : 0;
        return bMatch - aMatch;
      })
      .slice(0, need);

    if (!filtered.length) return;

    setQueue((prev) => [...prev, ...filtered]);
    filtered.forEach((t) => recordAdd(t));
    setAutoFillNotice(`Added ${filtered.length} recommendation${filtered.length > 1 ? 's' : ''}`);
    setTimeout(() => setAutoFillNotice(null), 4000);
  }, [upcomingCount, settings.autoFillQueue, queue, queueIndex, recordAdd]);

  useEffect(() => {
    if (settings.autoFillQueue && upcomingCount < 3 && queue.length > 0) {
      tryAutoFill();
    }
  }, [settings.autoFillQueue, upcomingCount, queue.length, tryAutoFill]);

  const stats = useMemo(
    () => ({
      totalDuration: formatQueueDuration(queue.slice(queueIndex)),
      songsAddedToday: sessionStats.songsAddedToday,
      topArtist: getTopArtist(sessionStats.artistCounts),
    }),
    [queue, queueIndex, sessionStats]
  );

  const setAutoFillQueue = useCallback((enabled: boolean) => {
    setSettings((s) => ({ ...s, autoFillQueue: enabled }));
  }, []);

  const removeSelected = useCallback(() => {
    if (selectedIndex === null) return;
    if (selectedIndex === queueIndex) return;
    removeAt(selectedIndex);
  }, [selectedIndex, queueIndex, removeAt]);

  const syncQueueIndexWithTrack = useCallback((trackId: string | null) => {
    if (!trackId || !queue.length) return;
    const idx = queue.findIndex((t) => t.id === trackId);
    if (idx >= 0) setQueueIndex(idx);
  }, [queue]);

  return {
    queue,
    queueIndex,
    upcoming,
    upcomingCount,
    history,
    panelOpen,
    activeTab,
    selectedIndex,
    settings,
    pendingRestore,
    lastSelectedTrack,
    autoFillNotice,
    stats,
    setPanelOpen,
    setActiveTab,
    setSelectedIndex,
    setLastSelectedTrack,
    addTrack,
    addToQueueAndOpen,
    playTrackNow,
    insertPlayNext,
    removeAt,
    moveItem,
    clearUpcoming,
    removeDuplicates,
    advanceToNext,
    skipToPrevious,
    getQueuePosition,
    restoreQueue,
    dismissRestore,
    reAddFromHistory,
    setAutoFillQueue,
    removeSelected,
    syncQueueIndexWithTrack,
    openPanel: () => setPanelOpen(true),
    closePanel: () => setPanelOpen(false),
    togglePanel: () => setPanelOpen((o) => !o),
  };
};
