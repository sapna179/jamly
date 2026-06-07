import React from 'react';
import { Button } from '@/components/ui/button';

interface RestoreQueuePromptProps {
  trackCount: number;
  onRestore: () => void;
  onDismiss: () => void;
  onDontAskAgain: () => void;
}

export const RestoreQueuePrompt: React.FC<RestoreQueuePromptProps> = ({
  trackCount,
  onRestore,
  onDismiss,
  onDontAskAgain,
}) => {
  return (
    <div className="fixed bottom-24 left-1/2 z-[60] -translate-x-1/2 w-[calc(100%-2rem)] max-w-md rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-xl p-4 md:bottom-28">
      <p className="text-sm font-medium text-gray-900 dark:text-white mb-3">
        Restore previous queue? ({trackCount} songs)
      </p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={onRestore}>
          Restore
        </Button>
        <Button size="sm" variant="outline" onClick={onDismiss}>
          No thanks
        </Button>
        <Button size="sm" variant="ghost" onClick={onDontAskAgain} className="text-xs">
          Don&apos;t ask again
        </Button>
      </div>
    </div>
  );
};
