import { ITrack } from '@/types';
import { slimTrack } from './queueHelpers';

export const USER_PLAYLISTS_KEY = 'jamly_user_playlists_v1';

export interface UserPlaylist {
  id: string;
  name: string;
  tracks: ITrack[];
  createdAt: number;
}

export const loadUserPlaylists = (): UserPlaylist[] => {
  try {
    const raw = localStorage.getItem(USER_PLAYLISTS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as UserPlaylist[];
  } catch {
    return [];
  }
};

export const saveUserPlaylist = (name: string, tracks: ITrack[]): UserPlaylist => {
  const playlists = loadUserPlaylists();
  const playlist: UserPlaylist = {
    id: `pl_${Date.now()}`,
    name: name.trim() || 'Untitled Queue',
    tracks: tracks.map(slimTrack),
    createdAt: Date.now(),
  };
  playlists.unshift(playlist);
  localStorage.setItem(USER_PLAYLISTS_KEY, JSON.stringify(playlists));
  return playlist;
};
