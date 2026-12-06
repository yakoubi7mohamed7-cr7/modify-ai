export type AppPage =
  | 'landing'
  | 'auth'
  | 'home'
  | 'player'
  | 'analysis'
  | 'library'
  | 'daily-mood'
  | 'settings';

export type MoodCategory =
  | 'Happy'
  | 'Sad'
  | 'Romantic'
  | 'Relaxed'
  | 'Melancholic'
  | 'Angry'
  | 'Nostalgic'
  | 'Motivational'
  | 'Peaceful';

export interface Track {
  id?: number;
  externalId: string;
  title: string;
  artist: string;
  album: string;
  artworkUrl: string;
  previewUrl: string | null;
  externalUrl: string | null;
  duration: number;
  genre: string;
  source: string;
  streamType?: 'full_stream' | 'preview_30s';
}

export interface RecommendationEntry {
  title: string;
  artist: string;
  mood: string;
  energyScore: number;
  reason: string;
  searchQuery: string;
  track?: Track | null;
}

export interface SongAnalysis {
  id?: number;
  songId?: number;
  mood: MoodCategory | string;
  secondaryMood?: string;
  energyScore: number;
  tempo: number;
  tempoLabel: 'Low' | 'Moderate' | 'High' | 'Very High' | string;
  genre: string;
  subgenre: string;
  rhythm: string;
  danceability: number;
  acousticness: number;
  instrumentalOrVocal: 'Vocal' | 'Instrumental' | 'Hybrid' | string;
  vocalIntensity: number;
  atmosphere: string;
  analysisSummary: string;
  analysisMode: 'ai_audio_preview' | 'ai_metadata' | 'demo_mode' | string;
  recommendationsJson?: RecommendationEntry[];
  analyzedAt?: string;
}

export interface UserProfile {
  id: number;
  uid: string;
  username: string;
  email: string;
  avatarUrl: string | null;
  theme: 'dark' | 'light';
  notificationsEnabled: boolean;
  dailyReportTime: string;
  privacySaveHistory: boolean;
  privacyAllowPersonalization: boolean;
  createdAt: string;
}

export interface PlaylistItem {
  id: number;
  name: string;
  description: string | null;
  createdAt: string;
  songs: Track[];
}

export interface DailyMoodStats {
  date: string;
  totalListeningTime: number;
  songsListenedCount: number;
  songsAnalyzedCount: number;
  averageEnergy: number;
  dominantMood: string;
  topGenre: string;
  moodDistribution: Record<string, number>;
  genreDistribution: Record<string, number>;
  timeline: Array<{ hour: string; minutes: number; avgEnergy: number; plays: number }>;
}

export interface DailyMoodReport {
  id: number;
  reportDate: string;
  moodDistribution: Record<string, number>;
  averageEnergy: number;
  totalListeningTime: number;
  songsAnalyzedCount: number;
  dominantMood: string;
  topGenre: string | null;
  aiSummary: string;
  createdAt: string;
}

export interface AppNotification {
  id: number;
  title: string;
  message: string;
  type: string;
  reportDate: string | null;
  createdAt: string;
  isRead: boolean;
}
