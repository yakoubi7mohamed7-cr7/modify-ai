import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RefreshCw, Sparkles } from 'lucide-react';
import { ArtworkImage } from '../components/ArtworkImage';
import { TrackCard } from '../components/TrackCard';
import { RecommendationEntry, SongAnalysis, Track } from '../types';
import { getEnergyDescriptor, getMoodVisual } from '../utils/moodTheme';

interface AnalysisPageProps {
  currentTrack: Track | null;
  currentAnalysis: SongAnalysis | null;
  analyzing: boolean;
  analysisHistory: Array<{ analysis: SongAnalysis; song: Track }>;
  recommendations: RecommendationEntry[];
  isPlaying: boolean;
  isAuthenticated: boolean;
  favoriteIds: Set<string>;
  onSelectAnalyzedItem: (song: Track, analysis: SongAnalysis) => void;
  onAnalyze: (track: Track, opts?: { forceRefresh?: boolean }) => void;
  onPlayTrack: (track: Track) => void;
  onToggleFavorite: (track: Track) => void;
  onGoToBrowse: () => void;
}

export const AnalysisPage: React.FC<AnalysisPageProps> = ({
  currentTrack,
  currentAnalysis,
  analyzing,
  analysisHistory,
  recommendations,
  isPlaying,
  isAuthenticated,
  favoriteIds,
  onSelectAnalyzedItem,
  onAnalyze,
  onPlayTrack,
  onToggleFavorite,
  onGoToBrowse,
}) => {
  if (!currentTrack || !currentAnalysis) {
    return (
      <div className="space-y-8 pb-12">
        <div className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-10 text-center max-w-xl mx-auto">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            AI Acoustic Analysis Dashboard
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
            Choose any track from Home or your analyzed history to inspect its mood,
            energy score, BPM tempo, rhythm, danceability, and sonic profile.
          </p>
          <button
            type="button"
            onClick={onGoToBrowse}
            className="mt-6 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors cursor-pointer"
          >
            Discover Songs to Analyze
          </button>
        </div>

        {analysisHistory.length > 0 && (
          <section className="space-y-4">
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Previously Analyzed Songs
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {analysisHistory.slice(0, 8).map((item, idx) => (
                <TrackCard
                  key={`${item.song.externalId}-${idx}`}
                  track={item.song}
                  moodLabel={item.analysis.mood}
                  energyScore={item.analysis.energyScore}
                  onPlay={() => onSelectAnalyzedItem(item.song, item.analysis)}
                  onAnalyze={() => onSelectAnalyzedItem(item.song, item.analysis)}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  const visual = getMoodVisual(currentAnalysis.mood);
  const tempoNormalized = Math.min(
    100,
    Math.max(10, Math.round(((currentAnalysis.tempo - 45) / 145) * 100))
  );

  const radarData = [
    { metric: 'Energy', value: currentAnalysis.energyScore },
    { metric: 'Danceability', value: currentAnalysis.danceability },
    { metric: 'Acousticness', value: currentAnalysis.acousticness },
    { metric: 'Vocal Intensity', value: currentAnalysis.vocalIntensity },
    { metric: 'Tempo Index', value: tempoNormalized },
  ];

  const barData = [
    { name: 'Energy', score: currentAnalysis.energyScore },
    { name: 'Danceability', score: currentAnalysis.danceability },
    { name: 'Acousticness', score: currentAnalysis.acousticness },
    { name: 'Vocal Intensity', score: currentAnalysis.vocalIntensity },
  ];

  return (
    <div className="space-y-8 pb-12">
      {/* Song Header & Primary Metrics */}
      <section className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-5 min-w-0">
            <ArtworkImage
              src={currentTrack.artworkUrl}
              alt={currentTrack.title}
              mood={currentAnalysis.mood}
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl border border-slate-200 dark:border-white/10 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {currentAnalysis.analysisMode === 'ai_audio_preview'
                  ? 'Multimodal AI Audio Preview Inspection'
                  : currentAnalysis.analysisMode === 'demo_mode'
                  ? 'Demo Mode · Genre Baseline Estimate'
                  : 'AI Musical Characteristics Report'}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white truncate mt-0.5">
                {currentTrack.title}
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 truncate">
                {currentTrack.artist} · {currentTrack.album}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {analysisHistory.length > 1 && (
              <select
                value={currentTrack.externalId}
                onChange={(e) => {
                  const found = analysisHistory.find(
                    (item) => item.song.externalId === e.target.value
                  );
                  if (found) onSelectAnalyzedItem(found.song, found.analysis);
                }}
                aria-label="Switch analyzed track"
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#090812] text-xs text-slate-800 dark:text-slate-200 max-w-[200px]"
              >
                {analysisHistory.map((item, idx) => (
                  <option key={`${item.song.externalId}-${idx}`} value={item.song.externalId}>
                    {item.song.title} — {item.analysis.mood}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => onPlayTrack(currentTrack)}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-medium text-slate-800 dark:text-slate-200 hover:border-violet-500 transition-colors cursor-pointer"
            >
              Open in Player
            </button>
            <button
              type="button"
              disabled={analyzing}
              onClick={() => onAnalyze(currentTrack, { forceRefresh: true })}
              className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {analyzing ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>{analyzing ? 'Analyzing...' : 'Re-analyze Audio'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 mt-8 pt-6 border-t border-slate-200 dark:border-white/[0.08]">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Emotional Mood</p>
            <p className={`font-display text-2xl font-bold mt-1 ${visual.textAccentClass}`}>
              {currentAnalysis.mood}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {currentAnalysis.secondaryMood || 'Primary tone'}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Energy Score</p>
            <p className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
              {currentAnalysis.energyScore}/100
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {getEnergyDescriptor(currentAnalysis.energyScore)}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Tempo</p>
            <p className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
              {currentAnalysis.tempo} BPM
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {currentAnalysis.tempoLabel} pacing
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Genre &amp; Subgenre</p>
            <p className="font-display text-xl font-bold text-slate-900 dark:text-white mt-1 truncate">
              {currentAnalysis.genre}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              {currentAnalysis.subgenre}
            </p>
          </div>
        </div>
      </section>

      {/* Interactive Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-6">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Sonic Characteristic Radar
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
            Multidimensional balance across energy, danceability, acoustic texture, vocals, and tempo
          </p>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="rgba(148, 163, 184, 0.25)" />
                <PolarAngleAxis
                  dataKey="metric"
                  tick={{ fill: '#94A3B8', fontSize: 12 }}
                />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                <Radar
                  name={currentTrack.title}
                  dataKey="value"
                  stroke={visual.primary}
                  fill={visual.primary}
                  fillOpacity={0.35}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#110F1D',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    color: '#F4F3FA',
                    fontSize: '12px',
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-6">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Feature Intensity Breakdown
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
            Percentage scale (0–100) for rhythmic and acoustic attributes
          </p>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} layout="vertical" margin={{ left: 20, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.15)" />
                <XAxis type="number" domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={100}
                  tick={{ fill: '#94A3B8', fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#110F1D',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    color: '#F4F3FA',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="score" fill="#8B5CF6" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Detailed Characteristics */}
      <section className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-6">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white mb-4">
          Detailed Musical Traits
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Rhythm &amp; Groove</p>
            <p className="font-medium text-slate-900 dark:text-slate-100 mt-1">
              {currentAnalysis.rhythm}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Instrumental / Vocal</p>
            <p className="font-medium text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
              {currentAnalysis.instrumentalOrVocal} · Vocal intensity {currentAnalysis.vocalIntensity}%
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Musical Atmosphere</p>
            <p className="font-medium text-slate-900 dark:text-slate-100 mt-1">
              {currentAnalysis.atmosphere}
            </p>
          </div>
        </div>
        <div className="mt-6 pt-5 border-t border-slate-200 dark:border-white/[0.08]">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">AI Acoustic Summary</p>
          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            {currentAnalysis.analysisSummary}
          </p>
        </div>
      </section>

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Songs That Match Your Mood
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {recommendations.map((rec, i) =>
              rec.track ? (
                <TrackCard
                  key={`${rec.track.externalId}-${i}`}
                  track={rec.track}
                  isActive={currentTrack.externalId === rec.track.externalId}
                  isPlaying={isPlaying}
                  isFavorite={favoriteIds.has(rec.track.externalId)}
                  moodLabel={rec.mood}
                  energyScore={rec.energyScore}
                  subtitleNote={rec.reason}
                  onPlay={onPlayTrack}
                  onAnalyze={(t) => onAnalyze(t)}
                  onToggleFavorite={isAuthenticated ? onToggleFavorite : undefined}
                />
              ) : null
            )}
          </div>
        </section>
      )}
    </div>
  );
};
