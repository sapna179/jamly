import React, { useCallback } from 'react';
import { usePlayback } from '@/context/playbackContext';
import { MiniPlayer } from '@/components/ui/MiniPlayer';
import { QueuePanel, RestoreQueuePrompt } from '@/components/queue';
import { useQueueKeyboard } from '@/hooks/useQueueKeyboard';

interface PlaybackShellProps {
  children: React.ReactNode;
  commandPaletteOpen: boolean;
}

export const PlaybackShell: React.FC<PlaybackShellProps> = ({
  children,
  commandPaletteOpen,
}) => {
  const playback = usePlayback();
  const {
    currentTrack,
    isPlaying,
    progress,
    volume,
    isShuffled,
    repeatMode,
    isMinimized,
    togglePlay,
    skipNext,
    skipPrevious,
    seek,
    setVolume,
    toggleShuffle,
    toggleRepeat,
    toggleFavorite,
    toggleMinimize,
    openPanel,
    panelOpen,
    togglePanel,
    lastSelectedTrack,
    selectedIndex,
    addToQueueAndOpen,
    getQueuePosition,
    removeSelected,
    pendingRestore,
    restoreQueue,
    dismissRestore,
    queue,
  } = playback;

  const handleAddShortcut = useCallback(() => {
    if (!lastSelectedTrack) return;
    if (getQueuePosition(lastSelectedTrack.id) !== null) {
      openPanel();
      return;
    }
    addToQueueAndOpen(lastSelectedTrack);
  }, [lastSelectedTrack, getQueuePosition, openPanel, addToQueueAndOpen]);

  useQueueKeyboard({
    enabled: true,
    commandPaletteOpen,
    panelOpen,
    lastSelectedTrack,
    selectedIndex,
    onAddToQueue: handleAddShortcut,
    onTogglePanel: togglePanel,
    onRemoveSelected: removeSelected,
  });

  return (
    <>
      {children}
      <QueuePanel />
      {pendingRestore && (
        <RestoreQueuePrompt
          trackCount={pendingRestore.queue.length}
          onRestore={restoreQueue}
          onDismiss={() => dismissRestore(false)}
          onDontAskAgain={() => dismissRestore(true)}
        />
      )}
      {currentTrack && (
        <MiniPlayer
          currentTrack={currentTrack}
          isPlaying={isPlaying}
          progress={progress}
          volume={volume}
          isShuffled={isShuffled}
          repeatMode={repeatMode}
          isMinimized={isMinimized}
          onTogglePlay={togglePlay}
          onSkipPrevious={skipPrevious}
          onSkipNext={skipNext}
          onSeek={seek}
          onVolumeChange={setVolume}
          onToggleShuffle={toggleShuffle}
          onToggleRepeat={toggleRepeat}
          onToggleFavorite={toggleFavorite}
          onToggleMinimize={toggleMinimize}
          onOpenQueue={openPanel}
          queueCount={queue.length}
        />
      )}
    </>
  );
};
