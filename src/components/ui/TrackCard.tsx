import React, { useState } from 'react';
import { Card, CardContent } from './card';
import { FaClock } from 'react-icons/fa';
import { FiPlus } from 'react-icons/fi';
import { ITrack } from '@/types';
import { getImageUrl, cn } from '@/utils';
import { usePlayback } from '@/context/playbackContext';

interface TrackCardProps {
  track: ITrack;
  category: string;
  isPlaying?: boolean;
  onPlay?: (track: ITrack) => void;
  variant?: 'compact' | 'detailed' | 'featured';
  className?: string;
}

export const TrackCard: React.FC<TrackCardProps> = ({
  track,
  category: _category,
  isPlaying: isPlayingProp,
  onPlay,
  variant = 'detailed',
  className,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  const {
    currentTrack,
    isPlaying,
    playTrackFromCard,
    addToQueueAndOpen,
    getQueuePosition,
    setLastSelectedTrack,
  } = usePlayback();

  const queuePosition = getQueuePosition(track.id);
  const isCurrentTrack = currentTrack?.id === track.id;
  const showPlaying = isPlayingProp ?? (isCurrentTrack && isPlaying);

  const { poster_path, original_title: title, name, artist, album, duration } = track;
  const displayTitle = title || name || 'Unknown Track';

  const formatDuration = (ms: number) => {
    if (!ms) return '';
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const handlePlay = () => {
    setLastSelectedTrack(track);
    if (onPlay) onPlay(track);
    else playTrackFromCard(track);
  };

  const handleAddToQueue = (e: React.MouseEvent) => {
    e.stopPropagation();
    setLastSelectedTrack(track);
    addToQueueAndOpen(track);
  };

  const handleDragStart = (e: React.DragEvent) => {
    (window as Window & { __jamlyDragTrack?: ITrack }).__jamlyDragTrack = track;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', track.id);
  };

  const cardHeight = variant === 'compact' ? 'h-52' : variant === 'featured' ? 'h-84' : 'h-80';
  const imageHeight = variant === 'compact' ? 160 : variant === 'featured' ? 240 : 200;

  return (
    <Card
      draggable
      onDragStart={handleDragStart}
      className={cn(
        'group relative transition-all duration-300 ease-out overflow-hidden',
        'hover:scale-[1.03] hover:-translate-y-2 cursor-pointer',
        'bg-white dark:bg-card-dark border-0',
        'shadow-sm hover:shadow-card-hover',
        'rounded-xl p-4',
        cardHeight,
        'w-[180px]',
        className
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={handlePlay}
    >
      {queuePosition !== null && (
        <span className="absolute top-2 right-2 z-10 rounded-full bg-accent-orange px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
          In queue: #{queuePosition}
        </span>
      )}

      <div className="block relative h-full">
        <div className="relative overflow-hidden rounded-lg mb-3">
          {!imageLoaded && (
            <div
              className="absolute inset-0 bg-gray-200 dark:bg-hover-gray animate-pulse rounded-lg"
              style={{ height: imageHeight }}
            />
          )}

          <img
            src={getImageUrl(poster_path)}
            alt={displayTitle}
            className={cn(
              'w-full object-cover transition-all duration-300 rounded-lg',
              'group-hover:scale-105',
              'dark:brightness-75 dark:contrast-110 dark:saturate-90',
              'dark:group-hover:brightness-90 dark:group-hover:contrast-105 dark:group-hover:saturate-95',
              imageLoaded ? 'opacity-100' : 'opacity-0',
              showPlaying && 'ring-2 ring-spotify-green'
            )}
            style={{ height: imageHeight }}
            onLoad={() => setImageLoaded(true)}
            loading="lazy"
          />

          <div
            className={cn(
              'absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent transition-opacity duration-300 rounded-lg',
              isHovered ? 'opacity-100' : 'opacity-0'
            )}
          />

          <button
            type="button"
            onClick={handleAddToQueue}
            className={cn(
              'absolute bottom-2 right-2 z-10 flex items-center gap-1 rounded-full bg-white/95 dark:bg-gray-900/95 px-2 py-1 text-[10px] font-semibold text-gray-900 dark:text-white shadow-md transition-all',
              isHovered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1 pointer-events-none'
            )}
            aria-label="Add to queue"
          >
            <FiPlus className="h-3 w-3" />
            Queue
          </button>
        </div>

        <CardContent className="p-0 space-y-2">
          <h3
            className={cn(
              'font-semibold text-gray-900 dark:text-text-primary truncate transition-colors duration-200',
              variant === 'compact' ? 'text-sm' : 'text-base',
              'group-hover:text-accent-orange dark:group-hover:text-accent-orange'
            )}
          >
            {displayTitle}
          </h3>

          <p
            className={cn(
              'text-gray-600 dark:text-text-secondary truncate font-medium',
              variant === 'compact' ? 'text-xs' : 'text-sm'
            )}
          >
            {artist || 'Unknown Artist'}
          </p>

          {variant === 'detailed' && (
            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center space-x-2 flex-1 mr-2">
                {album && (
                  <span className="text-xs text-text-muted dark:text-text-secondary/70 truncate">
                    {album}
                  </span>
                )}
              </div>
              {duration && (
                <div className="flex items-center text-xs text-text-muted dark:text-text-secondary/70 shrink-0">
                  <FaClock className="w-3 h-3 mr-1 opacity-60" />
                  {formatDuration(duration)}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </div>

      <div
        className={cn(
          'absolute -inset-1 bg-gradient-to-r from-spotify-green via-accent-orange to-warning-amber rounded-2xl opacity-0 transition-opacity duration-500 -z-10 blur-md',
          'dark:bg-gradient-to-r dark:from-blue-800 dark:via-slate-600 dark:to-blue-800',
          isHovered && 'opacity-10'
        )}
      />
    </Card>
  );
};
