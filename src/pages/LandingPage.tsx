import React, { useState } from 'react';
import { ArrowRight, AudioWaveform, BarChart3, Disc3, Headphones, Sparkles } from 'lucide-react';
import { MoodVisualizer } from '../components/MoodVisualizer';
import { ALLOWED_MOODS } from '../utils/moodConstants';

interface LandingPageProps {
  onOpenAuth: (tab?: 'signin' | 'signup') => void;
  onEnterDemoPreview: () => void;
  isAuthenticated: boolean;
  onGoToDashboard: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onOpenAuth,
  onEnterDemoPreview,
  isAuthenticated,
  onGoToDashboard,
}) => {
  const [previewMood, setPreviewMood] = useState<string>('Motivational');
  const [previewPlaying, setPreviewPlaying] = useState(true);

  return (
    <div className="min-h-screen bg-[#F8F8FA] text-[#111018] dark:bg-[#08070F] dark:text-[#F4F3FA]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-white/[0.08] bg-[#F8F8FA]/85 dark:bg-[#08070F]/85 backdrop-blur-md">
        <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight whitespace-nowrap shrink-0 text-slate-900 dark:text-white"
          >
            MOODIFY AI
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#features" className="hover:text-violet-500 transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#visualizer" className="hover:text-violet-500 transition-colors whitespace-nowrap shrink-0">
              Visualizer
            </a>
            <a href="#insights" className="hover:text-violet-500 transition-colors whitespace-nowrap shrink-0">
              Daily Mood
            </a>
            <button
              type="button"
              onClick={onEnterDemoPreview}
              className="hover:text-violet-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Browse Music
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={onGoToDashboard}
                className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Studio
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onOpenAuth('signin')}
                className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="max-w-[1280px] mx-auto px-6 pt-12 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-violet-600 dark:text-violet-400 mb-4">
                Intelligent Music Analysis &amp; Listening Companion
              </p>
              <h1
                className="font-display font-bold tracking-tight text-slate-900 dark:text-white leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.75rem)', textWrap: 'balance' }}
              >
                Hear the mood, energy, and texture inside every song.
              </h1>
              <p className="mt-5 text-base lg:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                Search official music catalogs, listen to previews, and let multimodal AI
                inspect tempo, vocal intensity, genre, and emotional tone in real time while
                reactive visuals transform around each track.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={onGoToDashboard}
                    className="px-6 py-3 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-medium text-sm flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Launch Dashboard</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onOpenAuth('signup')}
                      className="px-6 py-3 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-medium text-sm flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Create Account</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={onEnterDemoPreview}
                      className="px-6 py-3 rounded-lg border border-slate-300 dark:border-white/15 hover:border-violet-500/50 text-slate-800 dark:text-slate-200 font-medium text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Explore Trending Music
                    </button>
                  </>
                )}
              </div>

              <div className="mt-10 pt-8 border-t border-slate-200 dark:border-white/[0.08] grid grid-cols-3 gap-6">
                <div>
                  <p className="font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
                    9 Moods
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Classified from real audio
                  </p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
                    0–100
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Energy &amp; danceability index
                  </p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
                    Daily
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Automated listening reports
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[340px] lg:min-h-[480px] rounded-2xl overflow-hidden border border-slate-200 dark:border-white/[0.08] bg-[#0D0B18]">
                <img
                  src="/src/assets/images/hero_moodify_studio_1796586732478.jpg"
                  alt="MOODIFY AI acoustic mastering and music analysis studio"
                  fetchPriority="high"
                  decoding="async"
                  className="w-full h-full lg:h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                <div className="absolute bottom-6 left-6 right-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <p className="text-xs text-cyan-300 font-medium">
                      Multimodal Acoustic Inspection
                    </p>
                    <p className="font-display text-xl font-semibold text-white mt-1">
                      Real-time frequency &amp; mood synthesis
                    </p>
                    <p className="text-xs text-slate-300 mt-1">
                      Powered by official catalog previews · BPM · Energy · Atmosphere
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Mood Visualizer Showcase */}
        <section
          id="visualizer"
          className="border-y border-slate-200 dark:border-white/[0.08] bg-white/60 dark:bg-[#0D0B17]/80"
        >
          <div className="max-w-[1280px] mx-auto px-6 py-16">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
              <div>
                <h2 className="font-display text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white">
                  Visual atmospheres tailored to every track
                </h2>
                <p className="text-slate-600 dark:text-slate-400 mt-2 max-w-2xl">
                  Select a musical mood below to preview how MOODIFY AI shifts particle
                  dynamics, color fields, and harmonic waveforms in response to song telemetry.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewPlaying((p) => !p)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-white/15 text-xs font-medium text-slate-800 dark:text-slate-200 hover:border-violet-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start lg:self-auto"
              >
                {previewPlaying ? 'Pause Canvas Motion' : 'Resume Canvas Motion'}
              </button>
            </div>

            <div className="flex flex-wrap gap-2 mb-6">
              {ALLOWED_MOODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPreviewMood(m)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    previewMood === m
                      ? 'bg-violet-600 text-white'
                      : 'bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-300 hover:bg-violet-500/15'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <div className="relative h-[300px] sm:h-[360px] rounded-2xl overflow-hidden border border-slate-200 dark:border-white/[0.08] bg-[#08070F]">
              <MoodVisualizer
                mood={previewMood}
                energyScore={
                  previewMood === 'Sad' || previewMood === 'Peaceful'
                    ? 32
                    : previewMood === 'Motivational' || previewMood === 'Angry'
                    ? 88
                    : 64
                }
                tempo={previewMood === 'Sad' ? 76 : 124}
                isPlaying={previewPlaying}
                analyserNode={null}
              />
              <div className="absolute top-5 left-6 pointer-events-none">
                <p className="text-xs text-slate-400">Active Mood Canvas</p>
                <p className="font-display text-2xl font-semibold text-white mt-0.5">
                  {previewMood} Atmosphere
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities & Semantic Platform Overview */}
        <section id="features" aria-labelledby="platform-overview-heading" className="max-w-[1280px] mx-auto px-6 py-16 lg:py-20 space-y-14">
          <div className="max-w-3xl">
            <h2 id="platform-overview-heading" className="font-display text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white">
              What is MOODIFY AI?
            </h2>
            <p className="text-slate-600 dark:text-slate-300 mt-3 leading-relaxed">
              MOODIFY AI is an AI-powered music discovery, audio analysis, reactive visualization,
              and daily mood-tracking platform. Instead of treating music solely as static audio files,
              MOODIFY AI inspects each song&apos;s sonic characteristics, classifies its musical mood
              and energy level, pairs playback with dynamic audio-reactive visuals, recommends matching
              tracks, and summarizes your daily listening preferences.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <article className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-6">
              <div className="w-10 h-10 rounded-lg bg-violet-500/10 text-violet-500 flex items-center justify-center mb-4">
                <Sparkles className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                01. AI Music Analysis
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                Server-side multimodal AI inspects tempo (BPM), rhythm, danceability, acousticness,
                vocal intensity, genre, and subgenre directly from authorized audio streams.
              </p>
            </article>

            <article className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-6">
              <div className="w-10 h-10 rounded-lg bg-cyan-500/10 text-cyan-500 flex items-center justify-center mb-4">
                <Headphones className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                02. Music Mood Detection
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                Every analyzed song is classified across nine musical mood profiles—including Happy,
                Sad, Romantic, Relaxed, Melancholic, Nostalgic, Motivational, and Peaceful—with a
                0–100 energy score.
              </p>
            </article>

            <article className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-6">
              <div className="w-10 h-10 rounded-lg bg-pink-500/10 text-pink-500 flex items-center justify-center mb-4">
                <AudioWaveform className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                03. Music Visualization
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                An interactive HTML5 Canvas and Web Audio FFT visualizer adapts gradients, particle
                physics, equalizers, and waveforms in real time to match each track&apos;s mood and tempo.
              </p>
            </article>

            <article className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-6">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center mb-4">
                <Disc3 className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                04. AI Music Recommendations
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                Discover songs that match your mood based on emotional tone, energy score, genre, and
                pacing—complete with clear reasoning and instant one-click playlist saving.
              </p>
            </article>

            <article id="insights" className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-6 md:col-span-2 lg:col-span-2">
              <div className="w-10 h-10 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center mb-4">
                <BarChart3 className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                05. Daily Music Mood Reports &amp; Listening Insights
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                Track your daily musical mood distribution, total listening time, average track energy,
                hourly activity timeline, and top genres. Scheduled end-of-day AI reports summarize
                your musical listening patterns with optional browser and in-app notifications.
              </p>
            </article>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 dark:border-white/[0.08] py-8">
        <div className="max-w-[1280px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <Disc3 className="w-4 h-4 text-violet-500" />
            <span className="font-display font-semibold text-slate-800 dark:text-slate-200">
              MOODIFY AI
            </span>
            <span aria-hidden="true">·</span>
            <span>Official 30-second previews via iTunes Search Catalog</span>
          </div>
          <p>Daily reports summarize listening preferences only.</p>
        </div>
      </footer>
    </div>
  );
};
