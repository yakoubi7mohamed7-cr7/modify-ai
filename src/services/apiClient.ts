import { auth } from '../lib/firebase';
import {
  AppNotification,
  DailyMoodReport,
  DailyMoodStats,
  PlaylistItem,
  RecommendationEntry,
  SongAnalysis,
  Track,
  UserProfile,
} from '../types';

async function getAuthHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) return { 'Content-Type': 'application/json' };
  const token = await user.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = await getAuthHeaders();
  const res = await fetch(url, {
    ...options,
    headers: {
      ...headers,
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`) as Error & {
      status?: number;
      demoModeAvailable?: boolean;
    };
    err.status = res.status;
    err.demoModeAvailable = data.demoModeAvailable;
    throw err;
  }
  return data as T;
}

export const apiClient = {
  getHealth: () => apiRequest<{ ok: boolean; aiConfigured: boolean }>('/api/health'),

  searchMusic: (query: string, type: 'all' | 'song' | 'artist' | 'album' = 'all') =>
    apiRequest<{ tracks: Track[] }>(
      `/api/music/search?q=${encodeURIComponent(query)}&type=${encodeURIComponent(type)}`
    ),

  getTrendingMusic: () => apiRequest<{ tracks: Track[] }>('/api/music/trending'),

  getMe: () =>
    apiRequest<{ user: UserProfile; aiConfigured: boolean }>('/api/auth/me'),

  updateProfile: (updates: Partial<UserProfile>) =>
    apiRequest<{ user: UserProfile }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }),

  analyzeSong: (track: Track, opts?: { allowDemoMode?: boolean; forceRefresh?: boolean }) =>
    apiRequest<{
      song: Track;
      analysis: SongAnalysis;
      resolvedRecommendations: RecommendationEntry[];
      cached: boolean;
    }>('/api/analysis/analyze', {
      method: 'POST',
      body: JSON.stringify({
        track,
        allowDemoMode: opts?.allowDemoMode ?? false,
        forceRefresh: opts?.forceRefresh ?? false,
      }),
    }),

  getAnalysisHistory: () =>
    apiRequest<{ items: Array<{ analysis: SongAnalysis; song: Track }> }>(
      '/api/analysis/history'
    ),

  logListening: (payload: {
    track: Track;
    listeningDuration: number;
    mood?: string;
    energyScore?: number;
    genre?: string;
  }) =>
    apiRequest<{ saved: boolean }>('/api/history/log', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getLibrary: () =>
    apiRequest<{
      favorites: Track[];
      playlists: PlaylistItem[];
      history: Array<{ history: { id: number; listeningDuration: number; mood: string | null; energyScore: number | null; listenedAt: string }; song: Track }>;
      analyses: Array<{ analysis: SongAnalysis; song: Track }>;
    }>('/api/library'),

  toggleFavorite: (track: Track) =>
    apiRequest<{ favorited: boolean; song: Track }>('/api/favorites/toggle', {
      method: 'POST',
      body: JSON.stringify({ track }),
    }),

  createPlaylist: (name: string, description?: string) =>
    apiRequest<{ playlist: PlaylistItem }>('/api/playlists', {
      method: 'POST',
      body: JSON.stringify({ name, description }),
    }),

  deletePlaylist: (playlistId: number) =>
    apiRequest<{ deleted: boolean }>(`/api/playlists/${playlistId}`, {
      method: 'DELETE',
    }),

  addSongToPlaylist: (playlistId: number, track: Track) =>
    apiRequest<{ added: boolean }>(`/api/playlists/${playlistId}/songs`, {
      method: 'POST',
      body: JSON.stringify({ track }),
    }),

  removeSongFromPlaylist: (playlistId: number, songId: number) =>
    apiRequest<{ removed: boolean }>(`/api/playlists/${playlistId}/songs/${songId}`, {
      method: 'DELETE',
    }),

  getDailyMood: (date?: string) =>
    apiRequest<{ stats: DailyMoodStats; reports: DailyMoodReport[] }>(
      `/api/mood/daily${date ? `?date=${encodeURIComponent(date)}` : ''}`
    ),

  generateDailyReport: (date?: string) =>
    apiRequest<{ report: DailyMoodReport }>('/api/reports/generate', {
      method: 'POST',
      body: JSON.stringify({ date }),
    }),

  getNotifications: () =>
    apiRequest<{ notifications: AppNotification[] }>('/api/notifications'),

  markNotificationRead: (id: number) =>
    apiRequest<{ ok: boolean }>(`/api/notifications/${id}/read`, {
      method: 'PATCH',
    }),

  markAllNotificationsRead: () =>
    apiRequest<{ ok: boolean }>('/api/notifications/read-all', {
      method: 'PATCH',
    }),
};
