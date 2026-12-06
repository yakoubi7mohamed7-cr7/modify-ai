import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Heart, ListPlus, Pause, Play, Sparkles } from 'lucide-react';
import { PlaylistItem, Track } from '../types';
import { formatDuration } from '../utils/moodTheme';
import { ArtworkImage } from './ArtworkImage';

interface TrackCardProps {
  track: Track;
  isActive?: boolean;
  isPlaying?: boolean;
  isFavorite?: boolean;
  moodLabel?: string;
  energyScore?: number;
  subtitleNote?: string;
  playlists?: PlaylistItem[];
  onPlay: (track: Track) => void;
  onAnalyze?: (track: Track) => void;
  onToggleFavorite?: (track: Track) => void;
  onAddToPlaylist?: (playlistId: number, track: Track) => void;
}

export const TrackCard: React.FC<TrackCardProps> = ({
  track,
  isActive = false,
  isPlaying = false,
  isFavorite = false,
  moodLabel,
  energyScore,
  subtitleNote,
  playlists,
  onPlay,
  onAnalyze,
  onToggleFavorite,
  onAddToPlaylist,
}) => {
  const [playlistMenuOpen, setPlaylistMenuOpen] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className={`group relative rounded-xl border transition-colors p-3.5 flex flex-col gap-3 ${
        isActive
          ? 'bg-violet-500/10 border-violet-500/40'
          : 'bg-white dark:bg-[#110F1D] border-slate-200 dark:border-white/[0.08] hover:border-violet-500/35'
      }`}
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-slate-900">
        <ArtworkImage
          src={track.artworkUrl}
          alt={`${track.title} by ${track.artist}`}
          mood={moodLabel}
          className="w-full h-full transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-80 group-hover:opacity-100 transition-opacity" />

        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onPlay(track)}
            aria-label={isActive && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
            className="h-10 w-10 rounded-lg bg-violet-600 hover:bg-violet-500 text-white flex items-center justify-center shadow-lg transition-transform active:scale-95 cursor-pointer"
          >
            {isActive && isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </button>

          <div className="flex items-center gap-1.5">
            {onToggleFavorite && (
              <button
                type="button"
                onClick={() => onToggleFavorite(track)}
                aria-label={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
                className={`h-9 w-9 rounded-lg border backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer ${
                  isFavorite
                    ? 'bg-rose-500/25 border-rose-400/50 text-rose-300'
                    : 'bg-black/45 border-white/15 text-white/80 hover:text-white'
                }`}
              >
                <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
              </button>
            )}
            {onAddToPlaylist && playlists && playlists.length > 0 && (
              <button
                type="button"
                onClick={() => setPlaylistMenuOpen((o) => !o)}
                aria-label={`Add ${track.title} to playlist`}
                title="Add to playlist"
                className="h-9 w-9 rounded-lg border border-white/15 bg-black/45 text-white/80 hover:text-white backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer"
              >
                <ListPlus className="w-4 h-4" />
              </button>
            )}
            {onAnalyze && (
              <button
                type="button"
                onClick={() => onAnalyze(track)}
                aria-label={`Analyze ${track.title} with AI`}
                title="Analyze with AI"
                className="h-9 px-2.5 rounded-lg bg-black/55 hover:bg-violet-600/80 border border-white/15 text-xs font-medium text-white backdrop-blur-md flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Analyze</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {playlistMenuOpen && playlists && onAddToPlaylist && (
        <div className="rounded-lg border border-slate-200 dark:border-white/[0.12] bg-slate-50 dark:bg-[#181529] p-2 space-y-1">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 px-1.5">
            Add to playlist
          </p>
          {playlists.map((pl) => (
            <button
              key={pl.id}
              type="button"
              onClick={() => {
                onAddToPlaylist(pl.id, track);
                setPlaylistMenuOpen(false);
              }}
              className="w-full text-left px-2 py-1 rounded text-xs text-slate-800 dark:text-slate-200 hover:bg-violet-500/15 truncate cursor-pointer"
            >
              {pl.name}
            </button>
          ))}
        </div>
      )}

      <div className="min-w-0 flex-1 flex flex-col gap-1">
        <button
          type="button"
          onClick={() => onPlay(track)}
          className="text-left font-display font-semibold text-[15px] text-slate-900 dark:text-slate-100 truncate hover:text-violet-500 dark:hover:text-violet-400 transition-colors cursor-pointer"
        >
          {track.title}
        </button>
        <p className="text-sm text-slate-600 dark:text-slate-400 truncate">{track.artist}</p>

        {/* Clean unboxed zero-pill metadata */}
        <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
          <span className="truncate">{track.genre}</span>
          <span aria-hidden="true">·</span>
          <span>{formatDuration(track.duration)}</span>
          {moodLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-violet-600 dark:text-violet-300 font-medium">
                {moodLabel}
              </span>
            </>
          )}
          {typeof energyScore === 'number' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{energyScore}/100</span>
            </>
          )}
        </div>

        {subtitleNote && (
          <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
            {subtitleNote}
          </p>
        )}
      </div>
    </motion.div>
  );
};
