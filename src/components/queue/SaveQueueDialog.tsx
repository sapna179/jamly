import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { saveUserPlaylist } from '@/utils/userPlaylists';
import { ITrack } from '@/types';

interface SaveQueueDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tracks: ITrack[];
}

export const SaveQueueDialog: React.FC<SaveQueueDialogProps> = ({
  open,
  onOpenChange,
  tracks,
}) => {
  const [name, setName] = useState('');
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    if (!tracks.length) return;
    saveUserPlaylist(name, tracks);
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      setName('');
      onOpenChange(false);
    }, 1200);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Save queue as playlist</DialogTitle>
          <DialogDescription>
            Saves {tracks.length} song{tracks.length !== 1 ? 's' : ''} on this device.
          </DialogDescription>
        </DialogHeader>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Playlist name"
          className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-orange"
          onKeyDown={(e) => e.key === 'Enter' && handleSave()}
        />
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={!tracks.length}>
            {saved ? 'Saved!' : 'Save'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
