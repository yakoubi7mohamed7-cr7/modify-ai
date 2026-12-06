import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Calendar, FileText, RefreshCw } from 'lucide-react';
import { DailyMoodReport, DailyMoodStats } from '../types';
import { getMoodVisual } from '../utils/moodTheme';

interface DailyMoodPageProps {
  isAuthenticated: boolean;
  stats: DailyMoodStats | null;
  reports: DailyMoodReport[];
  loading: boolean;
  selectedDate: string;
  onDateChange: (date: string) => void;
  onGenerateReport: (date: string) => Promise<void>;
  onRequireAuth: () => void;
}

export const DailyMoodPage: React.FC<DailyMoodPageProps> = ({
  isAuthenticated,
  stats,
  reports,
  loading,
  selectedDate,
  onDateChange,
  onGenerateReport,
  onRequireAuth,
}) => {
  const [generating, setGenerating] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  if (!isAuthenticated) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-12 text-center max-w-xl mx-auto my-12">
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Your Daily Music Mood Dashboard
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
          Sign in to track daily musical mood distributions, average energy levels, genre
          shares, and receive personalized end-of-day listening reports.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="mt-6 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors cursor-pointer"
        >
          Sign In to Track Moods
        </button>
      </div>
    );
  }

  const moodEntries = stats
    ? Object.entries(stats.moodDistribution).map(([mood, pct]) => ({
        name: mood,
        value: pct,
        color: getMoodVisual(mood).primary,
      }))
    : [];

  const genreEntries = stats
    ? Object.entries(stats.genreDistribution)
        .map(([genre, count]) => ({ genre, plays: count }))
        .sort((a, b) => b.plays - a.plays)
        .slice(0, 6)
    : [];

  const activeReport = reports.find((r) => r.reportDate === selectedDate) || reports[0] || null;

  const handleGenerate = async () => {
    setGenerating(true);
    setReportError(null);
    try {
      await onGenerateReport(selectedDate);
    } catch (err: any) {
      setReportError(err?.message || 'Unable to generate report.');
    } finally {
      setGenerating(false);
    }
  };

  const formatListeningMinutes = (sec: number) => {
    const mins = Math.floor(sec / 60);
    if (mins < 1) return `${sec}s`;
    return `${mins} min`;
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Your Daily Music Mood
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Listening distribution and musical energy patterns calculated from your played tracks
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => onDateChange(e.target.value)}
              className="pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#110F1D] text-xs font-mono text-slate-900 dark:text-white"
            />
          </div>

          <button
            type="button"
            disabled={generating}
            onClick={handleGenerate}
            className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {generating ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <FileText className="w-3.5 h-3.5" />
            )}
            <span>{generating ? 'Generating...' : 'Generate Daily Report'}</span>
          </button>
        </div>
      </div>

      {reportError && (
        <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-700 dark:text-amber-300">
          {reportError}
        </div>
      )}

      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Most Listened Mood</p>
          <p className="font-display text-xl font-bold text-violet-500 mt-1 truncate">
            {loading ? '...' : stats?.dominantMood || '—'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Listening Time</p>
          <p className="font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
            {loading ? '...' : formatListeningMinutes(stats?.totalListeningTime || 0)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Songs Analyzed</p>
          <p className="font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
            {loading ? '...' : stats?.songsAnalyzedCount ?? 0}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Average Energy</p>
          <p className="font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
            {loading ? '...' : `${stats?.averageEnergy ?? 0}/100`}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-4 col-span-2 lg:col-span-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Most Listened Genre</p>
          <p className="font-display text-xl font-bold text-slate-900 dark:text-white mt-1 truncate">
            {loading ? '...' : stats?.topGenre || '—'}
          </p>
        </div>
      </section>

      {/* Mood Distribution + Activity Timeline */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-6">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Mood Distribution
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
            Percentage share of musical moods played on {selectedDate}
          </p>

          {moodEntries.length === 0 ? (
            <div className="h-[250px] flex items-center justify-center text-sm text-slate-500 dark:text-slate-400 text-center px-4">
              Play and analyze songs today to populate your mood distribution chart.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={moodEntries}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={55}
                      outerRadius={88}
                      paddingAngle={3}
                    >
                      {moodEntries.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: any) => `${val}%`}
                      contentStyle={{
                        backgroundColor: '#110F1D',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '8px',
                        color: '#F4F3FA',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2">
                {moodEntries.map((item) => (
                  <div key={item.name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                      <span
                        className="w-2.5 h-2.5 rounded-sm inline-block"
                        style={{ backgroundColor: item.color }}
                      />
                      <span>{item.name}</span>
                    </span>
                    <span className="font-mono font-medium text-slate-900 dark:text-white tabular-nums">
                      {item.value}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-6">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Listening Activity &amp; Energy Timeline
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
            Average track energy by hour across your listening sessions
          </p>

          {!stats || stats.timeline.length === 0 ? (
            <div className="h-[260px] flex items-center justify-center text-sm text-slate-500 dark:text-slate-400 text-center px-4">
              Your hourly listening activity curve will appear once tracks are played.
            </div>
          ) : (
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.timeline}>
                  <defs>
                    <linearGradient id="energyFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.15)" />
                  <XAxis dataKey="hour" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#110F1D',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '8px',
                      color: '#F4F3FA',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="avgEnergy"
                    name="Average Energy"
                    stroke="#8B5CF6"
                    fill="url(#energyFill)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* Genre Distribution & AI Daily Report */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-6">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Genre Breakdown
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
            Tracks played per genre
          </p>
          {genreEntries.length === 0 ? (
            <div className="h-[220px] flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
              No genre counts recorded yet for {selectedDate}.
            </div>
          ) : (
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={genreEntries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.15)" />
                  <XAxis dataKey="genre" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#110F1D',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '8px',
                      color: '#F4F3FA',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="plays" fill="#06B6D4" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                AI Daily Listening Summary
              </h2>
              {activeReport && (
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  {activeReport.reportDate}
                </span>
              )}
            </div>

            {activeReport ? (
              <div className="space-y-4">
                <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {activeReport.aiSummary}
                </p>
                <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-200 dark:border-white/[0.08] text-xs">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Dominant Mood</span>
                    <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                      {activeReport.dominantMood}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Average Energy</span>
                    <p className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                      {activeReport.averageEnergy}/100
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Top Genre</span>
                    <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                      {activeReport.topGenre || '—'}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                No daily report has been generated for {selectedDate} yet. Listen to a few
                songs and click &ldquo;Generate Daily Report&rdquo; above to create your
                personalized summary and trigger a notification.
              </p>
            )}
          </div>

          <p className="mt-6 pt-4 border-t border-slate-200 dark:border-white/[0.08] text-xs text-slate-500 dark:text-slate-400">
            Note: Reports reflect your musical listening preferences and catalog mood
            classifications only.
          </p>
        </div>
      </section>
    </div>
  );
};
