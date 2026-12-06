import React, { useMemo, useState } from 'react';
import { Clock, Disc3, Heart, ListMusic, Plus, Sparkles, Trash2 } from 'lucide-react';
import { ArtworkImage } from '../components/ArtworkImage';
import { TrackCard } from '../components/TrackCard';
import { PlaylistItem, SongAnalysis, Track } from '../types';
import { ALLOWED_MOODS } from '../utils/moodConstants';
import { formatDuration } from '../utils/moodTheme';

interface LibraryPageProps {
  isAuthenticated: boolean;
  favorites: Track[];
  playlists: PlaylistItem[];
  history: Array<{
    history: {
      id: number;
      listeningDuration: number;
      mood: string | null;
      energyScore: number | null;
      listenedAt: string;
    };
    song: Track;
  }>;
  analyses: Array<{ analysis: SongAnalysis; song: Track }>;
  currentTrack: Track | null;
  isPlaying: boolean;
  favoriteIds: Set<string>;
  onPlayTrack: (track: Track) => void;
  onAnalyzeTrack: (track: Track) => void;
  onToggleFavorite: (track: Track) => void;
  onCreatePlaylist: (name: string, description?: string) => Promise<void>;
  onDeletePlaylist: (playlistId: number) => Promise<void>;
  onRemoveFromPlaylist: (playlistId: number, songId: number) => Promise<void>;
  onSelectAnalysis: (song: Track, analysis: SongAnalysis) => void;
  onRequireAuth: () => void;
}

export const LibraryPage: React.FC<LibraryPageProps> = ({
  isAuthenticated,
  favorites,
  playlists,
  history,
  analyses,
  currentTrack,
  isPlaying,
  favoriteIds,
  onPlayTrack,
  onAnalyzeTrack,
  onToggleFavorite,
  onCreatePlaylist,
  onDeletePlaylist,
  onRemoveFromPlaylist,
  onSelectAnalysis,
  onRequireAuth,
}) => {
  const [activeTab, setActiveTab] = useState<'favorites' | 'playlists' | 'history' | 'analyzed'>(
    'favorites'
  );
  const [moodFilter, setMoodFilter] = useState<string>('ALL');
  const [genreFilter, setGenreFilter] = useState<string>('ALL');
  const [energyFilter, setEnergyFilter] = useState<'ALL' | 'CALM' | 'MODERATE' | 'HIGH'>('ALL');

  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [creatingPlaylist, setCreatingPlaylist] = useState(false);

  const uniqueGenres = useMemo(() => {
    const set = new Set<string>();
    favorites.forEach((s) => set.add(s.genre));
    analyses.forEach((a) => set.add(a.analysis.genre));
    history.forEach((h) => set.add(h.song.genre));
    return Array.from(set).sort();
  }, [favorites, analyses, history]);

  const matchesEnergy = (score?: number | null) => {
    if (energyFilter === 'ALL') return true;
    if (typeof score !== 'number') return false;
    if (energyFilter === 'CALM') return score <= 40;
    if (energyFilter === 'MODERATE') return score > 40 && score <= 70;
    return score > 70;
  };

  const filteredAnalyses = useMemo(() => {
    return analyses.filter((item) => {
      if (moodFilter !== 'ALL' && item.analysis.mood !== moodFilter) return false;
      if (genreFilter !== 'ALL' && item.analysis.genre !== genreFilter && item.song.genre !== genreFilter)
        return false;
      if (!matchesEnergy(item.analysis.energyScore)) return false;
      return true;
    });
  }, [analyses, moodFilter, genreFilter, energyFilter]);

  const filteredFavorites = useMemo(() => {
    return favorites.filter((song) => {
      if (genreFilter !== 'ALL' && song.genre !== genreFilter) return false;
      return true;
    });
  }, [favorites, genreFilter]);

  const filteredHistory = useMemo(() => {
    return history.filter((item) => {
      if (moodFilter !== 'ALL' && item.history.mood !== moodFilter) return false;
      if (genreFilter !== 'ALL' && item.song.genre !== genreFilter) return false;
      if (!matchesEnergy(item.history.energyScore)) return false;
      return true;
    });
  }, [history, moodFilter, genreFilter, energyFilter]);

  if (!isAuthenticated) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-12 text-center max-w-xl mx-auto my-12">
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Sign in to access your Music Library
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
          Save favorite songs, organize custom playlists, and revisit your full listening
          and AI analysis history across sessions.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="mt-6 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors cursor-pointer"
        >
          Sign In or Create Account
        </button>
      </div>
    );
  }

  const handleCreatePlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaylistName.trim()) return;
    setCreatingPlaylist(true);
    try {
      await onCreatePlaylist(newPlaylistName.trim());
      setNewPlaylistName('');
    } finally {
      setCreatingPlaylist(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Personal Music Library
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {favorites.length} favorites · {playlists.length} playlists · {analyses.length} analyzed tracks
          </p>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.05]">
          {(
            [
              { id: 'favorites', label: 'Favorites', icon: Heart },
              { id: 'playlists', label: 'Playlists', icon: ListMusic },
              { id: 'history', label: 'History', icon: Clock },
              { id: 'analyzed', label: 'Analyzed Songs', icon: Sparkles },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-white dark:bg-[#1B182D] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filters */}
      {activeTab !== 'playlists' && (
        <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-4 flex flex-wrap items-center gap-4">
          {activeTab !== 'favorites' && (
            <div className="flex items-center gap-2">
              <label className="text-xs text-slate-500 dark:text-slate-400">Mood</label>
              <select
                value={moodFilter}
                onChange={(e) => setMoodFilter(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090812] text-xs"
              >
                <option value="ALL">All moods</option>
                {ALLOWED_MOODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-500 dark:text-slate-400">Genre</label>
            <select
              value={genreFilter}
              onChange={(e) => setGenreFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090812] text-xs"
            >
              <option value="ALL">All genres</option>
              {uniqueGenres.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          {activeTab !== 'favorites' && (
            <div className="flex items-center gap-2">
              <label className="text-xs text-slate-500 dark:text-slate-400">Energy</label>
              <select
                value={energyFilter}
                onChange={(e) => setEnergyFilter(e.target.value as any)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090812] text-xs"
              >
                <option value="ALL">All energy levels</option>
                <option value="CALM">Calm (0–40)</option>
                <option value="MODERATE">Moderate (41–70)</option>
                <option value="HIGH">High (71–100)</option>
              </select>
            </div>
          )}
        </div>
      )}

      {/* Tab Content */}
      {activeTab === 'favorites' && (
        filteredFavorites.length === 0 ? (
          <div className="p-10 rounded-2xl border border-slate-200 dark:border-white/[0.08] text-center text-sm text-slate-500 dark:text-slate-400">
            No favorite songs saved yet. Tap the heart icon on any track to add it here.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredFavorites.map((track) => (
              <TrackCard
                key={track.externalId}
                track={track}
                isActive={currentTrack?.externalId === track.externalId}
                isPlaying={isPlaying}
                isFavorite={favoriteIds.has(track.externalId)}
                onPlay={onPlayTrack}
                onAnalyze={onAnalyzeTrack}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>
        )
      )}

      {activeTab === 'playlists' && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreatePlaylist}
            className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-4 flex flex-col sm:flex-row gap-3"
          >
            <input
              type="text"
              value={newPlaylistName}
              onChange={(e) => setNewPlaylistName(e.target.value)}
              placeholder="New playlist name (e.g., Late Night Synthwave)..."
              className="flex-1 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090812] text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40"
            />
            <button
              type="submit"
              disabled={creatingPlaylist || !newPlaylistName.trim()}
              className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Playlist</span>
            </button>
          </form>

          {playlists.length === 0 ? (
            <div className="p-10 rounded-2xl border border-slate-200 dark:border-white/[0.08] text-center text-sm text-slate-500 dark:text-slate-400">
              You have not created any playlists yet. Create one above and add songs from the Player.
            </div>
          ) : (
            <div className="space-y-5">
              {playlists.map((pl) => (
                <div
                  key={pl.id}
                  className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-5 space-y-4"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                        {pl.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {pl.songs.length} {pl.songs.length === 1 ? 'track' : 'tracks'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeletePlaylist(pl.id)}
                      className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                      aria-label={`Delete playlist ${pl.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {pl.songs.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Empty playlist. Open any track in the Player to add it here.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-200 dark:divide-white/[0.06]">
                      {pl.songs.map((song) => (
                        <div
                          key={song.externalId}
                          className="py-2.5 flex items-center justify-between gap-4"
                        >
                          <button
                            type="button"
                            onClick={() => onPlayTrack(song)}
                            className="flex items-center gap-3 min-w-0 text-left hover:text-violet-500 transition-colors cursor-pointer"
                          >
                            <ArtworkImage
                              src={song.artworkUrl}
                              alt={song.title}
                              className="w-10 h-10 rounded-md shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                                {song.title}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                {song.artist} · {formatDuration(song.duration)}
                              </p>
                            </div>
                          </button>
                          {song.id && (
                            <button
                              type="button"
                              onClick={() => onRemoveFromPlaylist(pl.id, song.id!)}
                              className="text-xs text-slate-400 hover:text-red-400 px-2 py-1 cursor-pointer"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'history' && (
        filteredHistory.length === 0 ? (
          <div className="p-10 rounded-2xl border border-slate-200 dark:border-white/[0.08] text-center text-sm text-slate-500 dark:text-slate-400">
            No listening sessions match your filters yet. Play any preview to log listening history.
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] overflow-hidden">
            <div className="divide-y divide-slate-200 dark:divide-white/[0.06]">
              {filteredHistory.map((item) => (
                <div
                  key={item.history.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-white/[0.02]"
                >
                  <button
                    type="button"
                    onClick={() => onPlayTrack(item.song)}
                    className="flex items-center gap-3.5 min-w-0 text-left cursor-pointer"
                  >
                    <ArtworkImage
                      src={item.song.artworkUrl}
                      alt={item.song.title}
                      mood={item.history.mood}
                      className="w-11 h-11 rounded-lg shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                        {item.song.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {item.song.artist} · {item.song.genre}
                        {item.history.mood ? ` · ${item.history.mood}` : ''}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                    <span>{formatDuration(item.history.listeningDuration)} listened</span>
                    <span>
                      {new Date(item.history.listenedAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      )}

      {activeTab === 'analyzed' && (
        filteredAnalyses.length === 0 ? (
          <div className="p-10 rounded-2xl border border-slate-200 dark:border-white/[0.08] text-center text-sm text-slate-500 dark:text-slate-400">
            No analyzed songs match the selected filters.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredAnalyses.map((item, idx) => (
              <TrackCard
                key={`${item.song.externalId}-${idx}`}
                track={item.song}
                isActive={currentTrack?.externalId === item.song.externalId}
                isPlaying={isPlaying}
                isFavorite={favoriteIds.has(item.song.externalId)}
                moodLabel={item.analysis.mood}
                energyScore={item.analysis.energyScore}
                subtitleNote={`${item.analysis.tempo} BPM · ${item.analysis.subgenre}`}
                onPlay={onPlayTrack}
                onAnalyze={() => onSelectAnalysis(item.song, item.analysis)}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>
        )
      )}
    </div>
  );
};
