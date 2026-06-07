import React, {
  createContext,
  useContext,
  ReactNode,
  useRef,
  useCallback,
  useEffect,
} from 'react';
import { useAudioPlayer } from '@/hooks/useAudioPlayer';
import { useQueue } from '@/hooks/useQueue';
import { ITrack } from '@/types';

type AudioPlayerReturn = ReturnType<typeof useAudioPlayer>;
type QueueReturn = ReturnType<typeof useQueue>;

export type PlaybackContextType = AudioPlayerReturn &
  QueueReturn & {
    playTrackFromCard: (track: ITrack) => void;
  };

const PlaybackContext = createContext<PlaybackContextType | undefined>(undefined);

export const PlaybackProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const onEndedRef = useRef<() => void>(() => {});

  const audio = useAudioPlayer({
    onTrackEnded: () => onEndedRef.current(),
  });

  const queue = useQueue({
    playTrack: audio.playTrack,
  });

  onEndedRef.current = () => {
    queue.advanceToNext();
  };

  useEffect(() => {
    queue.syncQueueIndexWithTrack(audio.currentTrack?.id ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sync index when track id changes only
  }, [audio.currentTrack?.id]);

  const playTrackFromCard = useCallback(
    (track: ITrack) => {
      queue.setLastSelectedTrack(track);
      queue.playTrackNow(track);
    },
    [queue]
  );

  const skipNext = useCallback(() => {
    if (!queue.advanceToNext()) {
      console.log('No more tracks in queue');
    }
  }, [queue]);

  const skipPrevious = useCallback(() => {
    queue.skipToPrevious();
  }, [queue]);

  const value: PlaybackContextType = {
    ...audio,
    ...queue,
    skipNext,
    skipPrevious,
    playTrackFromCard,
  };

  return (
    <PlaybackContext.Provider value={value}>{children}</PlaybackContext.Provider>
  );
};

export const usePlayback = () => {
  const context = useContext(PlaybackContext);
  if (!context) {
    throw new Error('usePlayback must be used within PlaybackProvider');
  }
  return context;
};

/** @deprecated Use usePlayback */
export const useAudioPlayerContext = usePlayback;
