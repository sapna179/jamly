import React, { useRef, useState, useCallback } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import {
  FiX,
  FiChevronUp,
  FiChevronDown,
  FiTrash2,
  FiList,
  FiPlus,
} from 'react-icons/fi';
import { useMediaQuery } from 'usehooks-ts';
import { usePlayback } from '@/context/playbackContext';
import { useOnClickOutside } from '@/hooks/useOnClickOutside';
import { getImageUrl, cn } from '@/utils';
import { getTrackTitle } from '@/utils/queueHelpers';
import { ITrack } from '@/types';
import { Button } from '@/components/ui/button';
import { SaveQueueDialog } from './SaveQueueDialog';

const DRAG_TYPE = 'application/x-jamly-track';

const formatDuration = (ms?: number) => {
  if (!ms) return '';
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${m}:${s.toString().padStart(2, '0')}`;
};

interface QueueRowProps {
  track: ITrack;
  index: number;
  isNowPlaying?: boolean;
  isSelected?: boolean;
  onSelect: () => void;
  onRemove?: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onReAdd?: () => void;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent) => void;
}

const QueueRow: React.FC<QueueRowProps> = ({
  track,
  index,
  isNowPlaying,
  isSelected,
  onSelect,
  onRemove,
  onMoveUp,
  onMoveDown,
  onReAdd,
  draggable,
  onDragStart,
}) => {
  const title = getTrackTitle(track);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => e.key === 'Enter' && onSelect()}
      draggable={draggable}
      onDragStart={onDragStart}
      className={cn(
        'flex items-center gap-3 rounded-lg px-2 py-2 transition-colors',
        isSelected && 'bg-accent-orange/15 ring-1 ring-accent-orange/40',
        isNowPlaying && 'bg-spotify-green/10',
        !isNowPlaying && 'hover:bg-gray-100 dark:hover:bg-gray-800'
      )}
    >
      <span className="w-5 text-xs text-text-muted shrink-0">{index + 1}</span>
      <img
        src={getImageUrl(track.poster_path)}
        alt=""
        className="h-10 w-10 rounded object-cover shrink-0"
      />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium truncate text-gray-900 dark:text-white">
          {title}
          {isNowPlaying && (
            <span className="ml-2 text-xs text-spotify-green font-semibold">Now playing</span>
          )}
        </p>
        <p className="text-xs text-text-muted truncate">{track.artist || 'Unknown Artist'}</p>
      </div>
      {formatDuration(track.duration) && (
        <span className="text-xs text-text-muted shrink-0">{formatDuration(track.duration)}</span>
      )}
      {onReAdd && (
        <Button
          size="sm"
          variant="ghost"
          className="h-8 px-2"
          onClick={(e) => {
            e.stopPropagation();
            onReAdd();
          }}
          aria-label="Add to queue"
        >
          <FiPlus className="h-4 w-4" />
        </Button>
      )}
      {onMoveUp && (
        <div className="flex flex-col shrink-0">
          <button
            type="button"
            className="p-0.5 text-text-muted hover:text-gray-900 dark:hover:text-white"
            onClick={(e) => {
              e.stopPropagation();
              onMoveUp();
            }}
            aria-label="Move up"
          >
            <FiChevronUp className="h-4 w-4" />
          </button>
          <button
            type="button"
            className="p-0.5 text-text-muted hover:text-gray-900 dark:hover:text-white"
            onClick={(e) => {
              e.stopPropagation();
              onMoveDown?.();
            }}
            aria-label="Move down"
          >
            <FiChevronDown className="h-4 w-4" />
          </button>
        </div>
      )}
      {onRemove && (
        <button
          type="button"
          className="p-1 text-text-muted hover:text-red-500 shrink-0"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          aria-label="Remove from queue"
        >
          <FiTrash2 className="h-4 w-4" />
        </button>
      )}
    </div>
  );
};

export const QueuePanel: React.FC = () => {
  const isMobile = useMediaQuery('(max-width: 768px)');
  const [saveOpen, setSaveOpen] = useState(false);
  const [dragOverNext, setDragOverNext] = useState(false);
  const touchStartY = useRef(0);
  const panelRef = useRef<HTMLDivElement>(null);

  const {
    queue,
    queueIndex,
    upcoming,
    upcomingCount,
    history,
    panelOpen,
    activeTab,
    selectedIndex,
    currentTrack,
    stats,
    autoFillNotice,
    settings,
    closePanel,
    setActiveTab,
    setSelectedIndex,
    removeAt,
    moveItem,
    clearUpcoming,
    removeDuplicates,
    insertPlayNext,
    reAddFromHistory,
    setAutoFillQueue,
  } = usePlayback();

  const { ref: outsideRef } = useOnClickOutside({
    action: closePanel,
    enable: panelOpen,
  });

  const setRefs = useCallback(
    (node: HTMLDivElement | null) => {
      (panelRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
      (outsideRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
    },
    [outsideRef]
  );

  const handleDragTrack = (e: React.DragEvent, track: ITrack) => {
    e.dataTransfer.setData(DRAG_TYPE, JSON.stringify({ id: track.id }));
    e.dataTransfer.setData('text/plain', track.id);
    (window as Window & { __jamlyDragTrack?: ITrack }).__jamlyDragTrack = track;
  };

  const resolveDraggedTrack = (): ITrack | null => {
    const w = window as Window & { __jamlyDragTrack?: ITrack };
    return w.__jamlyDragTrack ?? null;
  };

  const handleDropPlayNext = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOverNext(false);
    const track = resolveDraggedTrack();
    if (track) insertPlayNext(track);
    delete (window as Window & { __jamlyDragTrack?: ITrack }).__jamlyDragTrack;
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const delta = e.changedTouches[0].clientY - touchStartY.current;
    if (delta > 80) closePanel();
  };

  const nowPlaying = currentTrack ?? queue[queueIndex] ?? null;
  const queueTracksToSave = queue.slice(queueIndex);

  if (!panelOpen) return null;

  const panelContent = (
    <>
      <div
        className={cn(
          'flex items-center justify-between border-b border-gray-200 dark:border-gray-700 px-4 py-3 shrink-0',
          isMobile && 'cursor-grab'
        )}
        onTouchStart={isMobile ? handleTouchStart : undefined}
        onTouchEnd={isMobile ? handleTouchEnd : undefined}
      >
        {isMobile && (
          <div className="absolute top-2 left-1/2 -translate-x-1/2 w-10 h-1 rounded-full bg-gray-300 dark:bg-gray-600" />
        )}
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2 mt-2 md:mt-0">
          <FiList />
          Queue
        </h2>
        <button
          type="button"
          onClick={closePanel}
          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
          aria-label="Close queue"
        >
          <FiX className="h-5 w-5" />
        </button>
      </div>

      <div className="flex border-b border-gray-200 dark:border-gray-700 px-2 shrink-0">
        <button
          type="button"
          className={cn(
            'flex-1 py-2 text-sm font-medium border-b-2 transition-colors',
            activeTab === 'queue'
              ? 'border-accent-orange text-accent-orange'
              : 'border-transparent text-text-muted'
          )}
          onClick={() => setActiveTab('queue')}
        >
          Queue ({upcomingCount + (nowPlaying ? 1 : 0)})
        </button>
        <button
          type="button"
          className={cn(
            'flex-1 py-2 text-sm font-medium border-b-2 transition-colors',
            activeTab === 'history'
              ? 'border-accent-orange text-accent-orange'
              : 'border-transparent text-text-muted'
          )}
          onClick={() => setActiveTab('history')}
        >
          History ({history.length})
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3 min-h-0">
        {activeTab === 'queue' ? (
          <>
            {nowPlaying && (
              <div className="mb-4 rounded-xl bg-gradient-to-r from-spotify-green/20 to-accent-orange/10 p-3 border border-spotify-green/30">
                <p className="text-xs uppercase tracking-wide text-spotify-green font-semibold mb-2">
                  Now playing
                </p>
                <div className="flex gap-3 items-center">
                  <img
                    src={getImageUrl(nowPlaying.poster_path)}
                    alt=""
                    className="h-14 w-14 rounded-lg object-cover shadow-md"
                  />
                  <div className="min-w-0">
                    <p className="font-bold text-gray-900 dark:text-white truncate">
                      {getTrackTitle(nowPlaying)}
                    </p>
                    <p className="text-sm text-text-muted truncate">
                      {nowPlaying.artist || 'Unknown Artist'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverNext(true);
              }}
              onDragLeave={() => setDragOverNext(false)}
              onDrop={handleDropPlayNext}
              className={cn(
                'mb-3 rounded-lg border-2 border-dashed px-3 py-2 text-center text-xs font-medium transition-colors',
                dragOverNext
                  ? 'border-accent-orange bg-accent-orange/10 text-accent-orange'
                  : 'border-gray-300 dark:border-gray-600 text-text-muted'
              )}
            >
              Drag here to play next
            </div>

            {autoFillNotice && (
              <p className="text-xs text-spotify-green mb-2 text-center">{autoFillNotice}</p>
            )}

            <div className="flex gap-2 mb-3 flex-wrap">
              <Button size="sm" variant="outline" onClick={clearUpcoming}>
                Clear queue
              </Button>
              <Button size="sm" variant="outline" onClick={removeDuplicates}>
                Remove duplicates
              </Button>
            </div>

            <label className="flex items-center gap-2 mb-3 text-xs text-text-muted cursor-pointer">
              <input
                type="checkbox"
                checked={settings.autoFillQueue}
                onChange={(e) => setAutoFillQueue(e.target.checked)}
                className="rounded"
              />
              Auto-fill queue when low
            </label>

            {upcoming.length === 0 ? (
              <p className="text-sm text-text-muted text-center py-6">
                Queue is empty. Add songs from any tile.
              </p>
            ) : (
              upcoming.map((track, i) => {
                const absoluteIndex = queueIndex + 1 + i;
                return (
                  <QueueRow
                    key={`${track.id}-${absoluteIndex}`}
                    track={track}
                    index={i}
                    isSelected={selectedIndex === absoluteIndex}
                    onSelect={() => setSelectedIndex(absoluteIndex)}
                    onRemove={() => removeAt(absoluteIndex)}
                    onMoveUp={
                      absoluteIndex > queueIndex + 1
                        ? () => moveItem(absoluteIndex, absoluteIndex - 1)
                        : undefined
                    }
                    onMoveDown={
                      absoluteIndex < queue.length - 1
                        ? () => moveItem(absoluteIndex, absoluteIndex + 1)
                        : undefined
                    }
                    draggable
                    onDragStart={(e) => handleDragTrack(e, track)}
                  />
                );
              })
            )}
          </>
        ) : (
          <>
            {history.length === 0 ? (
              <p className="text-sm text-text-muted text-center py-6">
                No history yet. Play some tracks!
              </p>
            ) : (
              history.map((track, i) => (
                <QueueRow
                  key={`hist-${track.id}-${i}`}
                  track={track}
                  index={i}
                  onSelect={() => {}}
                  onReAdd={() => reAddFromHistory(track)}
                />
              ))
            )}
          </>
        )}
      </div>

      <div className="border-t border-gray-200 dark:border-gray-700 px-4 py-3 shrink-0 space-y-2 bg-gray-50 dark:bg-gray-900/80">
        <div className="text-xs text-text-muted space-y-0.5">
          <p>Total queue duration: {stats.totalDuration}</p>
          <p>Songs added today: {stats.songsAddedToday}</p>
          <p>
            Most queued artist: {stats.topArtist ?? '—'}
          </p>
        </div>
        <Button
          className="w-full"
          variant="outline"
          onClick={() => setSaveOpen(true)}
          disabled={!queueTracksToSave.length}
        >
          Save queue as playlist
        </Button>
      </div>

      <SaveQueueDialog
        open={saveOpen}
        onOpenChange={setSaveOpen}
        tracks={queueTracksToSave}
      />
    </>
  );

  return (
    <AnimatePresence>
      {panelOpen && (
        <>
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[55] bg-black/50"
            onClick={closePanel}
            aria-hidden
          />
          <m.aside
            ref={setRefs}
            initial={isMobile ? { y: '100%' } : { x: '100%' }}
            animate={isMobile ? { y: 0 } : { x: 0 }}
            exit={isMobile ? { y: '100%' } : { x: '100%' }}
            transition={{ type: 'tween', duration: 0.28, ease: 'easeOut' }}
            className={cn(
              'fixed z-[56] flex flex-col bg-white dark:bg-deep-dark shadow-2xl',
              isMobile
                ? 'inset-x-0 bottom-0 max-h-[85vh] rounded-t-2xl'
                : 'top-0 right-0 h-full w-full max-w-[400px] border-l border-gray-200 dark:border-gray-700'
            )}
          >
            {panelContent}
          </m.aside>
        </>
      )}
    </AnimatePresence>
  );
};
