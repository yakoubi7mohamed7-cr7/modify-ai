import React, { useState } from 'react';
import {
  ExternalLink,
  Heart,
  ListPlus,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ArtworkImage } from '../components/ArtworkImage';
import { MoodVisualizer } from '../components/MoodVisualizer';
import { TrackCard } from '../components/TrackCard';
import { PlaylistItem, RecommendationEntry, SongAnalysis, Track } from '../types';
import { formatDuration, getEnergyDescriptor, getMoodVisual } from '../utils/moodTheme';

interface PlayerPageProps {
  track: Track | null;
  analysis: SongAnalysis | null;
  analyzing: boolean;
  analysisError: string | null;
  demoModeAvailable: boolean;
  recommendations: RecommendationEntry[];
  isPlaying: boolean;
  currentTime: number;
  maxPlayableSeconds: number;
  remainingSeconds: number;
  actualDuration: number;
  limitReached: boolean;
  isPreviewOnly: boolean;
  volume: number;
  isFavorite: boolean;
  isAuthenticated: boolean;
  playlists: PlaylistItem[];
  analyserNode: AnalyserNode | null;
  favoriteIds: Set<string>;
  onTogglePlay: () => void;
  onRestart: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (val: number) => void;
  onAnalyze: (track: Track, opts?: { allowDemoMode?: boolean; forceRefresh?: boolean }) => void;
  onToggleFavorite: (track: Track) => void;
  onAddToPlaylist: (playlistId: number, track: Track) => void;
  onPlayTrack: (track: Track) => void;
  onOpenFullAnalysis: () => void;
  onGoToBrowse: () => void;
}

export const PlayerPage: React.FC<PlayerPageProps> = ({
  track,
  analysis,
  analyzing,
  analysisError,
  demoModeAvailable,
  recommendations,
  isPlaying,
  currentTime,
  maxPlayableSeconds,
  remainingSeconds,
  actualDuration,
  limitReached,
  isPreviewOnly,
  volume,
  isFavorite,
  isAuthenticated,
  playlists,
  analyserNode,
  favoriteIds,
  onTogglePlay,
  onRestart,
  onSeek,
  onVolumeChange,
  onAnalyze,
  onToggleFavorite,
  onAddToPlaylist,
  onPlayTrack,
  onOpenFullAnalysis,
  onGoToBrowse,
}) => {
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string>('');
  const [playlistFeedback, setPlaylistFeedback] = useState<string | null>(null);

  if (!track) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-12 text-center max-w-xl mx-auto my-12">
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Select a track to launch the immersive player
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
          Search or choose any trending song to start audio playback, reactive mood
          visualizations, and AI characteristic extraction.
        </p>
        <button
          type="button"
          onClick={onGoToBrowse}
          className="mt-6 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors cursor-pointer"
        >
          Browse Music
        </button>
      </div>
    );
  }

  const moodVisual = getMoodVisual(analysis?.mood);
  const effectiveLimit = maxPlayableSeconds > 0 ? maxPlayableSeconds : 180;
  const streamModeLabel = !track.previewUrl
    ? 'Audio unavailable'
    : isPreviewOnly
    ? '30s Official Preview (Provider Limit)'
    : actualDuration > 180
    ? 'Full Stream · 3:00 Playback Limit'
    : `Full Track · ${formatDuration(actualDuration)}`;

  const handlePlaylistAdd = async () => {
    const pid = Number(selectedPlaylistId);
    if (!pid) return;
    await onAddToPlaylist(pid, track);
    setPlaylistFeedback('Added to playlist');
    setTimeout(() => setPlaylistFeedback(null), 2500);
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Main Split: Immersive Visualizer Player + AI Analysis Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Left: Reactive Visualizer & Playback Controls */}
        <div className="xl:col-span-7 relative rounded-2xl overflow-hidden border border-slate-200 dark:border-white/[0.08] bg-[#08070F] text-white flex flex-col justify-between min-h-[520px]">
          <div className="absolute inset-0">
            <MoodVisualizer
              mood={analysis?.mood}
              energyScore={analysis?.energyScore ?? 60}
              tempo={analysis?.tempo ?? 116}
              isPlaying={isPlaying}
              analyserNode={analyserNode}
            />
          </div>

          <div className="relative z-10 p-6 flex items-center justify-between gap-4 bg-gradient-to-b from-black/70 to-transparent">
            <div className="text-xs text-slate-300 flex items-center gap-2">
              <span className="font-medium text-white">Immersive Mood Stage</span>
              <span aria-hidden="true">·</span>
              <span>{streamModeLabel}</span>
            </div>

            {track.externalUrl && (
              <a
                href={track.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-slate-200 hover:text-cyan-300 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Open Full Track</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>

          <div className="relative z-10 p-6 bg-gradient-to-t from-black/90 via-black/70 to-transparent space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              <ArtworkImage
                src={track.artworkUrl}
                alt={`${track.title} album art`}
                mood={analysis?.mood}
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl border border-white/15 shrink-0 shadow-2xl"
              />
              <div className="min-w-0 flex-1">
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-white truncate">
                  {track.title}
                </h1>
                <p className="text-base text-slate-300 truncate mt-0.5">{track.artist}</p>
                <p className="text-xs text-slate-400 mt-1 truncate">
                  {track.album} · {track.genre} · Full track {formatDuration(track.duration)}
                </p>
              </div>
            </div>

            {limitReached && (
              <div className="px-3.5 py-2.5 rounded-xl border border-violet-400/40 bg-violet-500/20 text-xs text-violet-100 flex items-center justify-between gap-3">
                <span>3:00 playback limit reached. Restart to listen again.</span>
                <button
                  type="button"
                  onClick={onRestart}
                  className="px-3 py-1 rounded-md bg-violet-600 hover:bg-violet-500 text-white font-medium whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Restart Track
                </button>
              </div>
            )}

            {/* Seek Bar & Countdown Timer */}
            <div className="space-y-1.5">
              <input
                type="range"
                min={0}
                max={effectiveLimit}
                step={0.1}
                value={Math.min(currentTime, effectiveLimit)}
                onChange={(e) => onSeek(Number(e.target.value))}
                aria-label="Playback position"
                className="w-full accent-violet-500 cursor-pointer h-1.5 bg-white/20 rounded-lg"
              />
              <div className="flex items-center justify-between text-xs font-mono text-slate-300 tabular-nums">
                <span>{formatDuration(currentTime)}</span>
                <span className="text-cyan-300">
                  Countdown: -{formatDuration(remainingSeconds)}
                </span>
                <span>
                  {formatDuration(effectiveLimit)}
                  {!isPreviewOnly && actualDuration > 180 ? ' cap' : ''}
                </span>
              </div>
            </div>

            {/* Transport & Actions */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onTogglePlay}
                  disabled={!track.previewUrl}
                  aria-label={isPlaying ? 'Pause' : 'Resume'}
                  className="h-12 px-5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white font-medium text-sm flex items-center gap-2 transition-colors cursor-pointer"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-4 h-4 fill-current" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      <span>{currentTime > 0 && !limitReached ? 'Resume' : 'Play'}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onRestart}
                  disabled={!track.previewUrl}
                  aria-label="Restart song"
                  className="h-12 px-4 rounded-xl border border-white/15 bg-white/[0.06] hover:bg-white/15 disabled:opacity-40 text-white text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Restart</span>
                </button>

                {isAuthenticated && (
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(track)}
                    aria-label={isFavorite ? 'Remove favorite' : 'Save favorite'}
                    className={`h-11 w-11 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                      isFavorite
                        ? 'bg-rose-500/20 border-rose-400/50 text-rose-300'
                        : 'border-white/15 bg-white/[0.06] text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onVolumeChange(volume > 0 ? 0 : 0.8)}
                  aria-label={volume === 0 ? 'Unmute' : 'Mute'}
                  className="text-slate-300 hover:text-white cursor-pointer"
                >
                  {volume === 0 ? (
                    <VolumeX className="w-4 h-4" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={volume}
                  onChange={(e) => onVolumeChange(Number(e.target.value))}
                  aria-label="Volume"
                  className="w-24 accent-violet-500 cursor-pointer"
                />
              </div>
            </div>

            {isAuthenticated && playlists.length > 0 && (
              <div className="pt-3 border-t border-white/10 flex flex-wrap items-center gap-2.5">
                <select
                  value={selectedPlaylistId}
                  onChange={(e) => setSelectedPlaylistId(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs text-white focus:outline-none"
                >
                  <option value="" className="bg-slate-900">
                    Add to playlist...
                  </option>
                  {playlists.map((pl) => (
                    <option key={pl.id} value={pl.id} className="bg-slate-900">
                      {pl.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!selectedPlaylistId}
                  onClick={handlePlaylistAdd}
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 text-xs font-medium text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ListPlus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
                {playlistFeedback && (
                  <span className="text-xs text-emerald-300">{playlistFeedback}</span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: AI Analysis Panel */}
        <div className="xl:col-span-5 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  AI Audio Analysis
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {analysis
                    ? analysis.analysisMode === 'ai_audio_preview'
                      ? 'Analyzed from real audio preview stream'
                      : analysis.analysisMode === 'demo_mode'
                      ? 'Demo Mode · Catalog genre heuristic (AI key unconfigured)'
                      : 'Analyzed from verified track acoustics'
                    : 'Run AI inspection on this track'}
                </p>
              </div>
              <button
                type="button"
                disabled={analyzing}
                onClick={() => onAnalyze(track, { forceRefresh: Boolean(analysis) })}
                className="px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {analyzing ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>{analyzing ? 'Analyzing...' : analysis ? 'Re-analyze' : 'Analyze Song'}</span>
              </button>
            </div>

            {analysisError && (
              <div className="mt-4 p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-700 dark:text-amber-300 space-y-2">
                <p>{analysisError}</p>
                {demoModeAvailable && (
                  <button
                    type="button"
                    onClick={() => onAnalyze(track, { allowDemoMode: true })}
                    className="px-3 py-1.5 rounded-md bg-amber-500 text-slate-950 font-medium text-xs cursor-pointer"
                  >
                    Run Demo Analysis Mode
                  </button>
                )}
              </div>
            )}

            {analyzing && !analysis && (
              <div className="mt-6 space-y-4">
                <div className="h-20 rounded-xl bg-slate-100 dark:bg-white/[0.04] animate-pulse" />
                <div className="h-32 rounded-xl bg-slate-100 dark:bg-white/[0.04] animate-pulse" />
              </div>
            )}

            {analysis && (
              <div className="mt-6 space-y-5">
                {analysis.analysisMode === 'demo_mode' && (
                  <div className="p-3 rounded-lg border border-amber-500/30 bg-amber-500/10 text-xs text-amber-700 dark:text-amber-300">
                    Demo Mode Active: Real audio AI is not configured. Values shown are
                    genre-based estimates.
                  </div>
                )}

                <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-slate-200 dark:border-white/[0.08]">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Emotional Mood</p>
                    <p className={`font-display text-2xl font-bold mt-0.5 ${moodVisual.textAccentClass}`}>
                      {analysis.mood}
                      {analysis.secondaryMood ? ` / ${analysis.secondaryMood}` : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Tempo</p>
                    <p className="font-mono text-xl font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">
                      {analysis.tempo} BPM
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {analysis.tempoLabel}
                    </p>
                  </div>
                </div>

                {/* Energy Bar */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-600 dark:text-slate-300 font-medium">
                      Energy Level · {getEnergyDescriptor(analysis.energyScore)}
                    </span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                      {analysis.energyScore}/100
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-200 dark:bg-white/[0.08] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-violet-500 to-pink-500 transition-all duration-500"
                      style={{ width: `${analysis.energyScore}%` }}
                    />
                  </div>
                </div>

                {/* Characteristic Grid */}
                <dl className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Genre / Subgenre</dt>
                    <dd className="font-medium text-slate-900 dark:text-white mt-0.5">
                      {analysis.genre} · {analysis.subgenre}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Vocal Profile</dt>
                    <dd className="font-medium text-slate-900 dark:text-white mt-0.5 tabular-nums">
                      {analysis.instrumentalOrVocal} ({analysis.vocalIntensity}%)
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Danceability</dt>
                    <dd className="font-mono font-medium text-slate-900 dark:text-white mt-0.5 tabular-nums">
                      {analysis.danceability}/100
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Acousticness</dt>
                    <dd className="font-mono font-medium text-slate-900 dark:text-white mt-0.5 tabular-nums">
                      {analysis.acousticness}/100
                    </dd>
                  </div>
                </dl>

                <div className="pt-3 border-t border-slate-200 dark:border-white/[0.08]">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Atmosphere</p>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                    {analysis.atmosphere}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                    {analysis.analysisSummary}
                  </p>
                </div>
              </div>
            )}
          </div>

          {analysis && (
            <button
              type="button"
              onClick={onOpenFullAnalysis}
              className="w-full py-2.5 rounded-lg border border-slate-200 dark:border-white/[0.12] hover:border-violet-500/50 text-xs font-medium text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
            >
              Open Full Analysis Charts
            </button>
          )}
        </div>
      </div>

      {/* Songs That Match Your Mood */}
      {recommendations.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Songs That Match Your Mood
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Matched by emotional tone, energy score, genre, and tempo
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {recommendations.map((rec, i) =>
              rec.track ? (
                <TrackCard
                  key={`${rec.track.externalId}-${i}`}
                  track={rec.track}
                  isActive={track.externalId === rec.track.externalId}
                  isPlaying={isPlaying}
                  isFavorite={favoriteIds.has(rec.track.externalId)}
                  moodLabel={rec.mood}
                  energyScore={rec.energyScore}
                  subtitleNote={rec.reason}
                  playlists={playlists}
                  onPlay={onPlayTrack}
                  onAnalyze={(t) => onAnalyze(t)}
                  onToggleFavorite={isAuthenticated ? onToggleFavorite : undefined}
                  onAddToPlaylist={isAuthenticated ? onAddToPlaylist : undefined}
                />
              ) : null
            )}
          </div>
        </section>
      )}
    </div>
  );
};
