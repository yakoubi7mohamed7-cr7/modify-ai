import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, User as FirebaseUser } from 'firebase/auth';
import {
  Activity,
  BarChart3,
  Bell,
  Disc3,
  Home,
  Library,
  Menu,
  Moon,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Settings,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { ArtworkImage } from './components/ArtworkImage';
import { auth } from './lib/firebase';
import { AnalysisPage } from './pages/AnalysisPage';
import { AuthPage } from './pages/AuthPage';
import { DailyMoodPage } from './pages/DailyMoodPage';
import { HomeDashboard } from './pages/HomeDashboard';
import { LandingPage } from './pages/LandingPage';
import { LibraryPage } from './pages/LibraryPage';
import { PlayerPage } from './pages/PlayerPage';
import { SettingsPage } from './pages/SettingsPage';
import { apiClient } from './services/apiClient';
import {
  AppNotification,
  AppPage,
  DailyMoodReport,
  DailyMoodStats,
  PlaylistItem,
  RecommendationEntry,
  SongAnalysis,
  Track,
  UserProfile,
} from './types';

function getTodayIso() {
  return new Date().toISOString().slice(0, 10);
}

const PRIVATE_APP_PAGES = new Set<AppPage>(['auth', 'library', 'daily-mood', 'settings']);

const PAGE_TITLES: Record<AppPage, string> = {
  landing: 'MOODIFY AI – AI Powered Music Analysis & Discovery',
  home: 'Discover Music & Trending Moods | MOODIFY AI',
  player: 'Reactive Music Player & Visualizer | MOODIFY AI',
  analysis: 'AI Music Mood & Energy Analysis | MOODIFY AI',
  auth: 'Account Access | MOODIFY AI',
  library: 'Personal Music Library | MOODIFY AI',
  'daily-mood': 'Daily Mood Reports | MOODIFY AI',
  settings: 'Account Settings | MOODIFY AI',
};

function getInitialPageFromPath(): AppPage {
  if (typeof window === 'undefined') return 'landing';
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  switch (pathname) {
    case '/discover':
      return 'home';
    case '/player':
      return 'player';
    case '/analysis':
      return 'analysis';
    case '/auth':
      return 'auth';
    case '/library':
      return 'library';
    case '/daily-mood':
      return 'daily-mood';
    case '/settings':
      return 'settings';
    default:
      return 'landing';
  }
}

function getPathForPage(p: AppPage): string {
  switch (p) {
    case 'home':
      return '/discover';
    case 'player':
      return '/player';
    case 'analysis':
      return '/analysis';
    case 'auth':
      return '/auth';
    case 'library':
      return '/library';
    case 'daily-mood':
      return '/daily-mood';
    case 'settings':
      return '/settings';
    case 'landing':
    default:
      return '/';
  }
}

export default function App() {
  const [page, setPage] = useState<AppPage>(getInitialPageFromPath);
  const [authTab, setAuthTab] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // Auth & User State
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  // Catalog & Discovery State
  const [trendingTracks, setTrendingTracks] = useState<Track[]>([]);
  const [trendingLoading, setTrendingLoading] = useState(true);
  const [trendingError, setTrendingError] = useState<string | null>(null);

  // Player & Web Audio State
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);

  const PLAYBACK_CAP_SECONDS = 180;
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(180);
  const [limitReached, setLimitReached] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const listenAccumulatorRef = useRef<{
    track: Track | null;
    seconds: number;
    mood?: string;
    energyScore?: number;
  }>({ track: null, seconds: 0 });

  // AI Analysis State
  const [currentAnalysis, setCurrentAnalysis] = useState<SongAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [demoModeAvailable, setDemoModeAvailable] = useState(false);
  const [recommendations, setRecommendations] = useState<RecommendationEntry[]>([]);

  // Library State
  const [favorites, setFavorites] = useState<Track[]>([]);
  const [playlists, setPlaylists] = useState<PlaylistItem[]>([]);
  const [history, setHistory] = useState<
    Array<{
      history: {
        id: number;
        listeningDuration: number;
        mood: string | null;
        energyScore: number | null;
        listenedAt: string;
      };
      song: Track;
    }>
  >([]);
  const [analysisHistory, setAnalysisHistory] = useState<
    Array<{ analysis: SongAnalysis; song: Track }>
  >([]);

  // Daily Mood & Notifications State
  const [selectedDate, setSelectedDate] = useState<string>(getTodayIso());
  const [dailyStats, setDailyStats] = useState<DailyMoodStats | null>(null);
  const [dailyReports, setDailyReports] = useState<DailyMoodReport[]>([]);
  const [dailyLoading, setDailyLoading] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [notifPopoverOpen, setNotifPopoverOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3500);
  }, []);

  // Apply theme class to document root
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Keep document title, robots meta, canonical URL, and pathname in sync with current view
  useEffect(() => {
    const targetPath = getPathForPage(page);
    const isPrivate = PRIVATE_APP_PAGES.has(page);
    document.title = PAGE_TITLES[page] || 'MOODIFY AI – AI Powered Music Analysis & Discovery';

    const robotsMeta = document.querySelector('meta[name="robots"]');
    if (robotsMeta) {
      robotsMeta.setAttribute('content', isPrivate ? 'noindex, nofollow' : 'index, follow');
    }

    const canonicalUrl = `${window.location.origin}${targetPath}`;
    let canonicalLink = document.querySelector('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', canonicalUrl);
    const ogUrlMeta = document.querySelector('meta[property="og:url"]');
    if (ogUrlMeta) {
      ogUrlMeta.setAttribute('content', canonicalUrl);
    }

    const currentNormalized = window.location.pathname.replace(/\/+$/, '') || '/';
    if (currentNormalized !== targetPath) {
      window.history.replaceState(null, '', targetPath);
    }
  }, [page]);

  // Load Trending Music on Mount
  useEffect(() => {
    let active = true;
    (async () => {
      setTrendingLoading(true);
      setTrendingError(null);
      try {
        const res = await apiClient.getTrendingMusic();
        if (active) setTrendingTracks(res.tracks || []);
      } catch (err: any) {
        if (active) setTrendingError(err?.message || 'Unable to load trending songs.');
      } finally {
        if (active) setTrendingLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const refreshLibrary = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      const lib = await apiClient.getLibrary();
      setFavorites(lib.favorites || []);
      setPlaylists(lib.playlists || []);
      setHistory(lib.history || []);
      setAnalysisHistory(lib.analyses || []);
    } catch (err) {
      console.error('Failed to refresh library:', err);
    }
  }, []);

  const refreshDailyMood = useCallback(async (dateStr: string) => {
    if (!auth.currentUser) return;
    setDailyLoading(true);
    try {
      const res = await apiClient.getDailyMood(dateStr);
      setDailyStats(res.stats);
      setDailyReports(res.reports || []);
    } catch (err) {
      console.error('Failed to load daily mood stats:', err);
    } finally {
      setDailyLoading(false);
    }
  }, []);

  const refreshNotifications = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      const res = await apiClient.getNotifications();
      setNotifications(res.notifications || []);
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    }
  }, []);

  // Firebase Auth Subscription
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);

      if (user) {
        try {
          const me = await apiClient.getMe();
          setProfile(me.user);
          if (me.user.theme === 'light' || me.user.theme === 'dark') {
            setTheme(me.user.theme);
          }
          await Promise.all([
            refreshLibrary(),
            refreshDailyMood(selectedDate),
            refreshNotifications(),
          ]);
        } catch (err) {
          console.error('Failed to sync authenticated profile:', err);
        }
      } else {
        setProfile(null);
        setFavorites([]);
        setPlaylists([]);
        setHistory([]);
        setAnalysisHistory([]);
        setDailyStats(null);
        setDailyReports([]);
        setNotifications([]);
      }
    });
    return () => unsub();
  }, [refreshDailyMood, refreshLibrary, refreshNotifications, selectedDate]);

  // Flush listening accumulator helper
  const flushListeningSession = useCallback(async () => {
    const acc = listenAccumulatorRef.current;
    if (!acc.track || acc.seconds < 3 || !auth.currentUser) {
      listenAccumulatorRef.current = { track: null, seconds: 0 };
      return;
    }
    const payload = {
      track: acc.track,
      listeningDuration: Math.round(acc.seconds),
      mood: acc.mood,
      energyScore: acc.energyScore,
      genre: acc.track.genre,
    };
    listenAccumulatorRef.current = { track: null, seconds: 0 };
    try {
      await apiClient.logListening(payload);
      await Promise.all([refreshLibrary(), refreshDailyMood(selectedDate)]);
    } catch (err) {
      console.error('Failed to log listening session:', err);
    }
  }, [refreshDailyMood, refreshLibrary, selectedDate]);

  // Initialize Web Audio AnalyserNode on first user playback
  const ensureAudioAnalyser = useCallback(() => {
    const audioEl = audioRef.current;
    if (!audioEl) return;

    if (!audioCtxRef.current) {
      const AudioContextClass =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      audioCtxRef.current = ctx;

      try {
        if (!sourceNodeRef.current) {
          sourceNodeRef.current = ctx.createMediaElementSource(audioEl);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          analyser.smoothingTimeConstant = 0.82;
          sourceNodeRef.current.connect(analyser);
          analyser.connect(ctx.destination);
          setAnalyserNode(analyser);
        }
      } catch (err) {
        console.warn('AudioContext source setup note:', err);
      }
    }

    if (audioCtxRef.current?.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
  }, []);

  // Track Playback Timer for Listening Duration
  useEffect(() => {
    if (!isPlaying || !currentTrack) return;
    const interval = setInterval(() => {
      if (listenAccumulatorRef.current.track?.externalId === currentTrack.externalId) {
        listenAccumulatorRef.current.seconds += 1;
        listenAccumulatorRef.current.mood = currentAnalysis?.mood;
        listenAccumulatorRef.current.energyScore = currentAnalysis?.energyScore;
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [isPlaying, currentTrack, currentAnalysis]);

  const handleAnalyzeTrack = useCallback(
    async (
      track: Track,
      opts?: { allowDemoMode?: boolean; forceRefresh?: boolean }
    ) => {
      if (!auth.currentUser) {
        setAuthTab('signin');
        setPage('auth');
        showToast('Sign in to run AI acoustic analysis and save results.');
        return;
      }

      setCurrentTrack((prev) => prev || track);
      setAnalyzing(true);
      setAnalysisError(null);
      setDemoModeAvailable(false);

      try {
        const res = await apiClient.analyzeSong(track, opts);
        setCurrentAnalysis(res.analysis);
        setRecommendations(res.resolvedRecommendations || []);
        if (listenAccumulatorRef.current.track?.externalId === track.externalId) {
          listenAccumulatorRef.current.mood = res.analysis.mood;
          listenAccumulatorRef.current.energyScore = res.analysis.energyScore;
        }
        await Promise.all([refreshLibrary(), refreshDailyMood(selectedDate)]);
      } catch (err: any) {
        setAnalysisError(err?.message || 'AI analysis could not be completed.');
        setDemoModeAvailable(Boolean(err?.demoModeAvailable));
      } finally {
        setAnalyzing(false);
      }
    },
    [refreshDailyMood, refreshLibrary, selectedDate, showToast]
  );

  const isPreviewOnly = useMemo(() => {
    if (!currentTrack) return false;
    return (
      currentTrack.streamType === 'preview_30s' ||
      currentTrack.source === 'itunes'
    );
  }, [currentTrack]);

  const actualAudioDuration = useMemo(() => {
    if (!currentTrack) return PLAYBACK_CAP_SECONDS;
    if (isPreviewOnly) return Math.min(duration > 0 ? duration : 30, 30);
    return duration > 0 ? duration : currentTrack.duration || PLAYBACK_CAP_SECONDS;
  }, [currentTrack, duration, isPreviewOnly]);

  const maxPlayableSeconds = useMemo(
    () => Math.min(actualAudioDuration, PLAYBACK_CAP_SECONDS),
    [actualAudioDuration]
  );

  const remainingSeconds = useMemo(
    () => Math.max(0, maxPlayableSeconds - currentTime),
    [currentTime, maxPlayableSeconds]
  );

  const handlePlayTrack = useCallback(
    async (track: Track, openPlayerPage = true) => {
      const audio = audioRef.current;
      if (!audio) return;

      // Toggle if clicking same track
      if (currentTrack?.externalId === track.externalId) {
        if (isPlaying) {
          audio.pause();
          setIsPlaying(false);
        } else {
          ensureAudioAnalyser();
          if (limitReached || audio.currentTime >= maxPlayableSeconds - 0.25) {
            audio.currentTime = 0;
            setCurrentTime(0);
            setLimitReached(false);
          }
          audio.play().catch(() => {});
          setIsPlaying(true);
        }
        if (openPlayerPage && page !== 'player') setPage('player');
        return;
      }

      // Immediately stop previous song before switching
      audio.pause();
      audio.currentTime = 0;
      setIsPlaying(false);
      setLimitReached(false);

      // Log previous session before switching
      await flushListeningSession();

      const trackIsPreviewOnly =
        track.streamType === 'preview_30s' || track.source === 'itunes';
      setCurrentTrack(track);
      setCurrentTime(0);
      setDuration(trackIsPreviewOnly ? 30 : track.duration || PLAYBACK_CAP_SECONDS);
      setAnalysisError(null);
      setDemoModeAvailable(false);

      // Check if we already have a cached analysis in analysisHistory
      const existing = analysisHistory.find(
        (item) => item.song.externalId === track.externalId
      );
      if (existing) {
        setCurrentAnalysis(existing.analysis);
        setRecommendations([]);
      } else {
        setCurrentAnalysis(null);
        setRecommendations([]);
      }

      listenAccumulatorRef.current = {
        track,
        seconds: 0,
        mood: existing?.analysis.mood,
        energyScore: existing?.analysis.energyScore,
      };

      if (track.previewUrl) {
        ensureAudioAnalyser();
        audio.src = `/api/music/stream?url=${encodeURIComponent(track.previewUrl)}`;
        audio.volume = volume;
        audio
          .play()
          .then(() => {
            setIsPlaying(true);
          })
          .catch((err) => {
            console.warn('Audio playback prevented or failed:', err);
            setIsPlaying(false);
          });
      } else {
        audio.pause();
        audio.removeAttribute('src');
        setIsPlaying(false);
        showToast('Official audio stream is not available for this track.');
      }

      if (openPlayerPage) {
        setPage('player');
      }

      // Trigger AI analysis (server returns cached analysis + resolved recommendations if already analyzed)
      if (auth.currentUser) {
        handleAnalyzeTrack(track);
      }
    },
    [
      analysisHistory,
      currentTrack?.externalId,
      ensureAudioAnalyser,
      flushListeningSession,
      handleAnalyzeTrack,
      isPlaying,
      limitReached,
      maxPlayableSeconds,
      page,
      showToast,
      volume,
    ]
  );

  const handleTogglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack?.previewUrl) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      ensureAudioAnalyser();
      if (limitReached || audio.currentTime >= maxPlayableSeconds - 0.25) {
        audio.currentTime = 0;
        setCurrentTime(0);
        setLimitReached(false);
      }
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
    }
  }, [currentTrack?.previewUrl, ensureAudioAnalyser, isPlaying, limitReached, maxPlayableSeconds]);

  const handleRestart = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack?.previewUrl) return;
    ensureAudioAnalyser();
    audio.currentTime = 0;
    setCurrentTime(0);
    setLimitReached(false);
    audio
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => setIsPlaying(false));
  }, [currentTrack?.previewUrl, ensureAudioAnalyser]);

  const handleSeek = useCallback(
    (time: number) => {
      const audio = audioRef.current;
      if (!audio) return;
      const clamped = Math.max(0, Math.min(time, maxPlayableSeconds));
      if (clamped < maxPlayableSeconds) {
        setLimitReached(false);
      }
      audio.currentTime = clamped;
      setCurrentTime(clamped);
    },
    [maxPlayableSeconds]
  );

  const handleVolumeChange = useCallback((val: number) => {
    setVolume(val);
    if (audioRef.current) {
      audioRef.current.volume = val;
    }
  }, []);

  const handleToggleFavorite = useCallback(
    async (track: Track) => {
      if (!auth.currentUser) {
        setPage('auth');
        return;
      }
      try {
        const res = await apiClient.toggleFavorite(track);
        showToast(res.favorited ? `Saved "${track.title}" to favorites` : 'Removed from favorites');
        await refreshLibrary();
      } catch (err: any) {
        showToast(err?.message || 'Unable to update favorites.');
      }
    },
    [refreshLibrary, showToast]
  );

  const handleCreatePlaylist = async (name: string, description?: string) => {
    await apiClient.createPlaylist(name, description);
    showToast(`Created playlist "${name}"`);
    await refreshLibrary();
  };

  const handleDeletePlaylist = async (playlistId: number) => {
    await apiClient.deletePlaylist(playlistId);
    showToast('Playlist deleted');
    await refreshLibrary();
  };

  const handleAddToPlaylist = async (playlistId: number, track: Track) => {
    await apiClient.addSongToPlaylist(playlistId, track);
    showToast(`Added "${track.title}" to playlist`);
    await refreshLibrary();
  };

  const handleRemoveFromPlaylist = async (playlistId: number, songId: number) => {
    await apiClient.removeSongFromPlaylist(playlistId, songId);
    await refreshLibrary();
  };

  const handleGenerateDailyReport = async (dateStr: string) => {
    await flushListeningSession();
    const res = await apiClient.generateDailyReport(dateStr);
    await Promise.all([refreshDailyMood(dateStr), refreshNotifications()]);
    showToast('Daily Mood Report generated!');
    if (
      typeof Notification !== 'undefined' &&
      Notification.permission === 'granted' &&
      profile?.notificationsEnabled !== false
    ) {
      new Notification('Your MOODIFY AI Daily Report is ready!', {
        body: `Dominant musical mood on ${res.report.reportDate}: ${res.report.dominantMood}`,
      });
    }
  };

  const handleSaveProfile = async (updates: Partial<UserProfile>) => {
    const res = await apiClient.updateProfile(updates);
    setProfile(res.user);
    if (updates.theme === 'dark' || updates.theme === 'light') {
      setTheme(updates.theme);
    }
  };

  const handleToggleTheme = async (next: 'dark' | 'light') => {
    setTheme(next);
    if (auth.currentUser) {
      try {
        const res = await apiClient.updateProfile({ theme: next });
        setProfile(res.user);
      } catch {
        // Keep local theme applied
      }
    }
  };

  const handleSignOut = async () => {
    await flushListeningSession();
    await signOut(auth);
    setPage('landing');
  };

  const favoriteIds = useMemo(
    () => new Set(favorites.map((f) => f.externalId)),
    [favorites]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const recentHistoryFormatted = useMemo(
    () =>
      history.map((h) => ({
        song: h.song,
        mood: h.history.mood,
        energyScore: h.history.energyScore,
      })),
    [history]
  );

  // Hidden Global Audio Element with 180s Playback Cap Enforcement
  const audioElement = (
    <audio
      ref={audioRef}
      crossOrigin="anonymous"
      onTimeUpdate={() => {
        const audio = audioRef.current;
        if (!audio) return;
        const t = audio.currentTime || 0;
        if (t >= maxPlayableSeconds && maxPlayableSeconds > 0) {
          audio.pause();
          audio.currentTime = maxPlayableSeconds;
          setCurrentTime(maxPlayableSeconds);
          setIsPlaying(false);
          if (!isPreviewOnly && actualAudioDuration > PLAYBACK_CAP_SECONDS && !limitReached) {
            setLimitReached(true);
            showToast('3-minute playback limit reached. Click Restart to listen again.');
          }
          flushListeningSession();
          return;
        }
        setCurrentTime(t);
      }}
      onSeeking={() => {
        const audio = audioRef.current;
        if (!audio) return;
        if (audio.currentTime > maxPlayableSeconds) {
          audio.currentTime = maxPlayableSeconds;
          setCurrentTime(maxPlayableSeconds);
        }
      }}
      onLoadedMetadata={() => {
        const metaDuration = audioRef.current?.duration;
        if (metaDuration && Number.isFinite(metaDuration)) {
          setDuration(metaDuration);
        }
      }}
      onEnded={() => {
        setIsPlaying(false);
        flushListeningSession();
      }}
      onError={() => {
        setIsPlaying(false);
      }}
    />
  );

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#08070F] text-white flex items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-slate-300">
          <Disc3 className="w-5 h-5 text-violet-500 animate-spin" />
          <span>Loading MOODIFY AI...</span>
        </div>
      </div>
    );
  }

  if (page === 'landing') {
    return (
      <>
        {audioElement}
        <LandingPage
          isAuthenticated={Boolean(firebaseUser)}
          onOpenAuth={(tab = 'signin') => {
            setAuthTab(tab);
            setPage('auth');
          }}
          onEnterDemoPreview={() => setPage('home')}
          onGoToDashboard={() => setPage('home')}
        />
      </>
    );
  }

  if (page === 'auth') {
    return (
      <>
        {audioElement}
        <AuthPage
          initialTab={authTab}
          onBackToLanding={() => setPage('landing')}
          onSuccess={() => setPage('home')}
        />
      </>
    );
  }

  const navItems: Array<{
    id: AppPage;
    label: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'player', label: 'Music Player', icon: Radio },
    { id: 'analysis', label: 'AI Analysis', icon: Sparkles },
    { id: 'library', label: 'Music Library', icon: Library },
    { id: 'daily-mood', label: 'Daily Mood', icon: BarChart3 },
    { id: 'settings', label: 'Profile & Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#F8F8FA] text-[#111018] dark:bg-[#08070F] dark:text-[#F4F3FA] flex">
      {audioElement}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B0914] p-5 justify-between sticky top-0 h-screen">
        <div className="space-y-8">
          <button
            type="button"
            onClick={() => setPage('landing')}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <Disc3 className="w-6 h-6 text-violet-500" />
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              MOODIFY AI
            </span>
          </button>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = page === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPage(item.id)}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors cursor-pointer ${
                    active
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.05]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-white/[0.08]">
          {firebaseUser && profile ? (
            <button
              type="button"
              onClick={() => setPage('settings')}
              className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/[0.05] text-left transition-colors cursor-pointer"
            >
              <img
                src={
                  profile.avatarUrl ||
                  '/src/assets/images/avatar_listener_default_1796586733925.jpg'
                }
                alt={profile.username}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                  {profile.username}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {profile.email}
                </p>
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setPage('auth')}
              className="w-full py-2.5 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium transition-colors cursor-pointer"
            >
              Sign In / Create Account
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        {/* Top Workspace Header */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-8 border-b border-slate-200 dark:border-white/[0.08] bg-[#F8F8FA]/85 dark:bg-[#08070F]/85 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="font-display text-sm font-semibold text-slate-800 dark:text-slate-200 capitalize">
              {navItems.find((n) => n.id === page)?.label || 'Studio'}
            </span>
          </div>

          <div className="flex items-center gap-3 relative">
            <button
              type="button"
              onClick={() => handleToggleTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label="Toggle color theme"
              className="p-2 rounded-lg border border-slate-200 dark:border-white/[0.1] text-slate-600 dark:text-slate-300 hover:text-violet-500 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {firebaseUser && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifPopoverOpen((o) => !o)}
                  aria-label="Notifications"
                  className="p-2 rounded-lg border border-slate-200 dark:border-white/[0.1] text-slate-600 dark:text-slate-300 hover:text-violet-500 transition-colors relative cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-violet-600 text-[10px] font-mono font-bold text-white flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifPopoverOpen && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#141124] shadow-2xl p-4 z-50 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                        Notifications
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={async () => {
                            await apiClient.markAllNotificationsRead();
                            await refreshNotifications();
                          }}
                          className="text-xs text-violet-500 hover:underline cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>

                    {notifications.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                        No notifications yet. Generate a Daily Mood Report to see alerts here.
                      </p>
                    ) : (
                      <div className="max-h-80 overflow-y-auto divide-y divide-slate-200 dark:divide-white/[0.06]">
                        {notifications.map((n) => (
                          <div key={n.id} className="py-3 space-y-1.5">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                                {n.title}
                              </p>
                              {!n.isRead && (
                                <span className="text-[10px] font-medium text-violet-400 shrink-0">
                                  New
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                              {n.message}
                            </p>
                            <div className="flex items-center gap-3 pt-1">
                              <button
                                type="button"
                                onClick={async () => {
                                  if (!n.isRead) {
                                    await apiClient.markNotificationRead(n.id);
                                    await refreshNotifications();
                                  }
                                  if (n.reportDate) {
                                    setSelectedDate(n.reportDate);
                                    refreshDailyMood(n.reportDate);
                                  }
                                  setNotifPopoverOpen(false);
                                  setPage('daily-mood');
                                }}
                                className="text-xs font-medium text-violet-500 hover:underline cursor-pointer"
                              >
                                Open Daily Report
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {!firebaseUser && (
              <button
                type="button"
                onClick={() => setPage('auth')}
                className="px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign In
              </button>
            )}
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/60"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative w-72 max-w-[85vw] bg-white dark:bg-[#0B0914] h-full p-5 flex flex-col justify-between border-r border-slate-200 dark:border-white/[0.08]">
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <span className="font-display text-lg font-bold">MOODIFY AI</span>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close menu"
                    className="p-1.5 rounded-lg text-slate-400"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <nav className="space-y-1">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setPage(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className={`w-full px-3.5 py-2.5 rounded-xl text-sm font-medium flex items-center gap-3 ${
                          page === item.id
                            ? 'bg-violet-600 text-white'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>
            </div>
          </div>
        )}

        {/* Active Page Viewport */}
        <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-8 pt-6 pb-24">
          {page === 'home' && (
            <HomeDashboard
              username={profile?.username || firebaseUser?.displayName || 'Listener'}
              isAuthenticated={Boolean(firebaseUser)}
              trendingTracks={trendingTracks}
              trendingLoading={trendingLoading}
              trendingError={trendingError}
              recentHistory={recentHistoryFormatted}
              currentTrack={currentTrack}
              currentAnalysis={currentAnalysis}
              recommendations={recommendations}
              isPlaying={isPlaying}
              favoriteIds={favoriteIds}
              onPlayTrack={(t) => handlePlayTrack(t, true)}
              onAnalyzeTrack={(t) => {
                setCurrentTrack(t);
                setPage('player');
                handleAnalyzeTrack(t);
              }}
              onToggleFavorite={handleToggleFavorite}
              onNavigate={(target) => setPage(target)}
            />
          )}

          {page === 'player' && (
            <PlayerPage
              track={currentTrack}
              analysis={currentAnalysis}
              analyzing={analyzing}
              analysisError={analysisError}
              demoModeAvailable={demoModeAvailable}
              recommendations={recommendations}
              isPlaying={isPlaying}
              currentTime={currentTime}
              maxPlayableSeconds={maxPlayableSeconds}
              remainingSeconds={remainingSeconds}
              actualDuration={actualAudioDuration}
              limitReached={limitReached}
              isPreviewOnly={isPreviewOnly}
              volume={volume}
              isFavorite={
                currentTrack ? favoriteIds.has(currentTrack.externalId) : false
              }
              isAuthenticated={Boolean(firebaseUser)}
              playlists={playlists}
              analyserNode={analyserNode}
              favoriteIds={favoriteIds}
              onTogglePlay={handleTogglePlay}
              onRestart={handleRestart}
              onSeek={handleSeek}
              onVolumeChange={handleVolumeChange}
              onAnalyze={handleAnalyzeTrack}
              onToggleFavorite={handleToggleFavorite}
              onAddToPlaylist={handleAddToPlaylist}
              onPlayTrack={(t) => handlePlayTrack(t, true)}
              onOpenFullAnalysis={() => setPage('analysis')}
              onGoToBrowse={() => setPage('home')}
            />
          )}

          {page === 'analysis' && (
            <AnalysisPage
              currentTrack={currentTrack}
              currentAnalysis={currentAnalysis}
              analyzing={analyzing}
              analysisHistory={analysisHistory}
              recommendations={recommendations}
              isPlaying={isPlaying}
              isAuthenticated={Boolean(firebaseUser)}
              favoriteIds={favoriteIds}
              onSelectAnalyzedItem={(song, analysis) => {
                setCurrentTrack(song);
                setCurrentAnalysis(analysis);
                setRecommendations([]);
              }}
              onAnalyze={handleAnalyzeTrack}
              onPlayTrack={(t) => handlePlayTrack(t, true)}
              onToggleFavorite={handleToggleFavorite}
              onGoToBrowse={() => setPage('home')}
            />
          )}

          {page === 'library' && (
            <LibraryPage
              isAuthenticated={Boolean(firebaseUser)}
              favorites={favorites}
              playlists={playlists}
              history={history}
              analyses={analysisHistory}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              favoriteIds={favoriteIds}
              onPlayTrack={(t) => handlePlayTrack(t, true)}
              onAnalyzeTrack={(t) => {
                setCurrentTrack(t);
                setPage('player');
                handleAnalyzeTrack(t);
              }}
              onToggleFavorite={handleToggleFavorite}
              onCreatePlaylist={handleCreatePlaylist}
              onDeletePlaylist={handleDeletePlaylist}
              onRemoveFromPlaylist={handleRemoveFromPlaylist}
              onSelectAnalysis={(song, analysis) => {
                setCurrentTrack(song);
                setCurrentAnalysis(analysis);
                setPage('analysis');
              }}
              onRequireAuth={() => setPage('auth')}
            />
          )}

          {page === 'daily-mood' && (
            <DailyMoodPage
              isAuthenticated={Boolean(firebaseUser)}
              stats={dailyStats}
              reports={dailyReports}
              loading={dailyLoading}
              selectedDate={selectedDate}
              onDateChange={(d) => {
                setSelectedDate(d);
                refreshDailyMood(d);
              }}
              onGenerateReport={handleGenerateDailyReport}
              onRequireAuth={() => setPage('auth')}
            />
          )}

          {page === 'settings' && (
            <SettingsPage
              profile={profile}
              isAuthenticated={Boolean(firebaseUser)}
              theme={theme}
              onToggleTheme={handleToggleTheme}
              onSaveProfile={handleSaveProfile}
              onSignOut={handleSignOut}
              onRequireAuth={() => setPage('auth')}
            />
          )}
        </main>

        {/* Persistent Mini-Player Bar (when not on Player page) */}
        {currentTrack && page !== 'player' && (
          <div className="fixed bottom-0 left-0 right-0 lg:left-64 z-30 border-t border-slate-200 dark:border-white/[0.08] bg-white/95 dark:bg-[#0E0C1A]/95 backdrop-blur-md px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setPage('player')}
              className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
            >
              <ArtworkImage
                src={currentTrack.artworkUrl}
                alt={currentTrack.title}
                mood={currentAnalysis?.mood}
                className="w-10 h-10 rounded-lg shrink-0"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {currentTrack.title}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {currentTrack.artist}
                  {currentAnalysis ? ` · ${currentAnalysis.mood} (${currentAnalysis.energyScore}/100)` : ''}
                </p>
              </div>
            </button>

            <div className="flex items-center gap-2.5 shrink-0">
              <span className="hidden md:inline-block font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                -{Math.floor(remainingSeconds / 60)}:
                {String(Math.floor(remainingSeconds % 60)).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={handleRestart}
                disabled={!currentTrack.previewUrl}
                aria-label="Restart song"
                title="Restart"
                className="h-9 w-9 rounded-lg border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-violet-500 flex items-center justify-center transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleTogglePlay}
                disabled={!currentTrack.previewUrl}
                aria-label={isPlaying ? 'Pause' : 'Resume'}
                className="h-10 w-10 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setPage('player')}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-violet-500 cursor-pointer"
              >
                <Activity className="w-3.5 h-3.5 text-violet-500" />
                <span>Visualizer</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Transient Toast */}
      {toastMessage && (
        <div className="fixed bottom-20 right-6 z-50 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-violet-600 text-white text-xs font-medium shadow-xl">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
