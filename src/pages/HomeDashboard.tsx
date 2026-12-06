import React, { useState } from 'react';
import { ArrowRight, Compass, Search, Sparkles, TrendingUp } from 'lucide-react';
import { TrackCard } from '../components/TrackCard';
import { apiClient } from '../services/apiClient';
import { RecommendationEntry, SongAnalysis, Track } from '../types';
import { getEnergyDescriptor, getMoodVisual } from '../utils/moodTheme';

interface HomeDashboardProps {
  username: string;
  isAuthenticated: boolean;
  trendingTracks: Track[];
  trendingLoading: boolean;
  trendingError: string | null;
  recentHistory: Array<{ song: Track; mood?: string | null; energyScore?: number | null }>;
  currentTrack: Track | null;
  currentAnalysis: SongAnalysis | null;
  recommendations: RecommendationEntry[];
  isPlaying: boolean;
  favoriteIds: Set<string>;
  onPlayTrack: (track: Track) => void;
  onAnalyzeTrack: (track: Track) => void;
  onToggleFavorite: (track: Track) => void;
  onNavigate: (page: 'player' | 'analysis' | 'daily-mood' | 'auth') => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  username,
  isAuthenticated,
  trendingTracks,
  trendingLoading,
  trendingError,
  recentHistory,
  currentTrack,
  currentAnalysis,
  recommendations,
  isPlaying,
  favoriteIds,
  onPlayTrack,
  onAnalyzeTrack,
  onToggleFavorite,
  onNavigate,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchType, setSearchType] = useState<'all' | 'song' | 'artist' | 'album'>('all');
  const [searchResults, setSearchResults] = useState<Track[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;

    setSearching(true);
    setSearchError(null);
    setHasSearched(true);
    try {
      const res = await apiClient.searchMusic(q, searchType);
      setSearchResults(res.tracks || []);
    } catch (err: any) {
      setSearchError(err?.message || 'Unable to search music catalog.');
    } finally {
      setSearching(false);
    }
  };

  const quickMoodQueries = [
    { label: 'Synth-Pop Energy', query: 'Blinding Lights The Weeknd' },
    { label: 'Peaceful Piano', query: 'Clair de Lune Debussy' },
    { label: 'Indie Nostalgia', query: 'Midnight City M83' },
    { label: 'Soul & Romance', query: 'Best Part Daniel Caesar' },
  ];

  const runQuickSearch = async (query: string) => {
    setSearchQuery(query);
    setSearching(true);
    setSearchError(null);
    setHasSearched(true);
    try {
      const res = await apiClient.searchMusic(query, 'all');
      setSearchResults(res.tracks || []);
    } catch (err: any) {
      setSearchError(err?.message || 'Unable to search music catalog.');
    } finally {
      setSearching(false);
    }
  };

  const moodVisual = getMoodVisual(currentAnalysis?.mood);

  return (
    <div className="space-y-10 pb-12">
      {/* Welcome & Current Listening Mood Banner */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-violet-600 dark:text-violet-400">
              {isAuthenticated ? 'Personal Audio Studio' : 'Guest Catalog Preview'}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
              {isAuthenticated ? `Welcome back, ${username}` : 'Discover & Analyze Live Music'}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 max-w-xl">
              Search any song, artist, or album from the official catalog. Play previews and run
              AI acoustic analysis to inspect emotional tone, energy, and matching tracks.
            </p>
          </div>

          <form onSubmit={handleSearch} className="mt-6 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by song title, artist, or album..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#090812] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50"
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
              >
                {searching ? 'Searching...' : 'Search Music'}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-white/[0.05]">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'song', label: 'Song Title' },
                    { id: 'artist', label: 'Artist' },
                    { id: 'album', label: 'Album' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSearchType(item.id)}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      searchType === item.id
                        ? 'bg-white dark:bg-[#1D1A2E] text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {quickMoodQueries.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => runQuickSearch(item.query)}
                    className="text-xs text-slate-500 dark:text-slate-400 hover:text-violet-500 dark:hover:text-violet-300 underline underline-offset-4 cursor-pointer"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </form>
        </div>

        {/* Current Listening Mood Card */}
        <div
          className={`lg:col-span-5 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-gradient-to-br ${moodVisual.gradientClass} bg-white dark:bg-[#110F1D] p-6 flex flex-col justify-between`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Current Listening Mood
            </span>
            {currentAnalysis && (
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                {currentAnalysis.tempo} BPM · {currentAnalysis.energyScore}/100
              </span>
            )}
          </div>

          {currentTrack && currentAnalysis ? (
            <div className="my-4">
              <p className={`font-display text-3xl font-bold ${moodVisual.textAccentClass}`}>
                {currentAnalysis.mood}
                {currentAnalysis.secondaryMood ? ` / ${currentAnalysis.secondaryMood}` : ''}
              </p>
              <p className="text-sm text-slate-700 dark:text-slate-200 mt-1.5 font-medium truncate">
                {currentTrack.title} · {currentTrack.artist}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                {getEnergyDescriptor(currentAnalysis.energyScore)} · {currentAnalysis.genre} ·{' '}
                {currentAnalysis.atmosphere}
              </p>
            </div>
          ) : (
            <div className="my-4">
              <p className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                No track analyzed yet
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                Select any trending song below and click Analyze to uncover its emotional mood,
                energy profile, and reactive visual canvas.
              </p>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-200/70 dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => onNavigate(currentAnalysis ? 'analysis' : 'player')}
              className="text-xs font-medium text-violet-600 dark:text-violet-300 hover:underline inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>{currentAnalysis ? 'Open AI Analysis' : 'Open Reactive Player'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            {isAuthenticated && (
              <button
                type="button"
                onClick={() => onNavigate('daily-mood')}
                className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-violet-500 cursor-pointer"
              >
                Your Daily Mood
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Search Results */}
      {hasSearched && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Compass className="w-5 h-5 text-violet-500" />
              <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                Search Results for &ldquo;{searchQuery}&rdquo;
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setHasSearched(false);
                setSearchResults([]);
              }}
              className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Clear results
            </button>
          </div>

          {searchError && (
            <div className="p-4 rounded-xl border border-red-500/30 bg-red-500/10 text-sm text-red-500 dark:text-red-300">
              {searchError}
            </div>
          )}

          {searching ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-72 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-100 dark:bg-white/[0.03] animate-pulse"
                />
              ))}
            </div>
          ) : searchResults.length === 0 ? (
            <div className="p-8 rounded-xl border border-slate-200 dark:border-white/[0.08] text-center text-sm text-slate-500 dark:text-slate-400">
              No matching tracks found in the catalog. Try a different title, artist, or album.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {searchResults.map((track) => (
                <TrackCard
                  key={track.externalId}
                  track={track}
                  isActive={currentTrack?.externalId === track.externalId}
                  isPlaying={isPlaying}
                  isFavorite={favoriteIds.has(track.externalId)}
                  onPlay={onPlayTrack}
                  onAnalyze={onAnalyzeTrack}
                  onToggleFavorite={isAuthenticated ? onToggleFavorite : undefined}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* AI Recommended Songs */}
      {recommendations.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-cyan-500" />
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              Songs That Match Your Mood
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {recommendations.map((rec, idx) =>
              rec.track ? (
                <TrackCard
                  key={`${rec.track.externalId}-${idx}`}
                  track={rec.track}
                  isActive={currentTrack?.externalId === rec.track.externalId}
                  isPlaying={isPlaying}
                  isFavorite={favoriteIds.has(rec.track.externalId)}
                  moodLabel={rec.mood}
                  energyScore={rec.energyScore}
                  subtitleNote={rec.reason}
                  onPlay={onPlayTrack}
                  onAnalyze={onAnalyzeTrack}
                  onToggleFavorite={isAuthenticated ? onToggleFavorite : undefined}
                />
              ) : null
            )}
          </div>
        </section>
      )}

      {/* Trending Songs */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-violet-500" />
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              Trending Songs
            </h2>
          </div>
          {!isAuthenticated && (
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="text-xs font-medium text-violet-500 hover:underline cursor-pointer"
            >
              Sign in to save history &amp; daily mood reports
            </button>
          )}
        </div>

        {trendingError && (
          <div className="p-4 rounded-xl border border-red-500/30 bg-red-500/10 text-sm text-red-500 dark:text-red-300">
            {trendingError}
          </div>
        )}

        {trendingLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="h-72 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-100 dark:bg-white/[0.03] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {trendingTracks.slice(0, 12).map((track) => (
              <TrackCard
                key={track.externalId}
                track={track}
                isActive={currentTrack?.externalId === track.externalId}
                isPlaying={isPlaying}
                isFavorite={favoriteIds.has(track.externalId)}
                onPlay={onPlayTrack}
                onAnalyze={onAnalyzeTrack}
                onToggleFavorite={isAuthenticated ? onToggleFavorite : undefined}
              />
            ))}
          </div>
        )}
      </section>

      {/* Recently Played */}
      {recentHistory.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
            Recently Played
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {recentHistory.slice(0, 4).map((item, idx) => (
              <TrackCard
                key={`${item.song.externalId}-${idx}`}
                track={item.song}
                isActive={currentTrack?.externalId === item.song.externalId}
                isPlaying={isPlaying}
                isFavorite={favoriteIds.has(item.song.externalId)}
                moodLabel={item.mood || undefined}
                energyScore={typeof item.energyScore === 'number' ? item.energyScore : undefined}
                onPlay={onPlayTrack}
                onAnalyze={onAnalyzeTrack}
                onToggleFavorite={isAuthenticated ? onToggleFavorite : undefined}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
