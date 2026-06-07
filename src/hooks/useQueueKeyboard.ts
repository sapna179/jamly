import { useEffect } from 'react';
import { isTypingTarget } from '@/utils/queueHelpers';

interface UseQueueKeyboardOptions {
  enabled: boolean;
  commandPaletteOpen: boolean;
  panelOpen: boolean;
  lastSelectedTrack: { id: string } | null;
  selectedIndex: number | null;
  onAddToQueue: () => void;
  onTogglePanel: () => void;
  onRemoveSelected: () => void;
}

export const useQueueKeyboard = ({
  enabled,
  commandPaletteOpen,
  panelOpen,
  lastSelectedTrack,
  selectedIndex,
  onAddToQueue,
  onTogglePanel,
  onRemoveSelected,
}: UseQueueKeyboardOptions) => {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (commandPaletteOpen) return;
      if (isTypingTarget(e.target)) return;

      if (e.key === 'Q' && e.shiftKey) {
        e.preventDefault();
        onTogglePanel();
        return;
      }

      if (e.key === 'q' || e.key === 'Q') {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        if (!lastSelectedTrack) return;
        e.preventDefault();
        onAddToQueue();
        return;
      }

      if (e.key === 'Delete' && panelOpen && selectedIndex !== null) {
        e.preventDefault();
        onRemoveSelected();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [
    enabled,
    commandPaletteOpen,
    panelOpen,
    lastSelectedTrack,
    selectedIndex,
    onAddToQueue,
    onTogglePanel,
    onRemoveSelected,
  ]);
};
