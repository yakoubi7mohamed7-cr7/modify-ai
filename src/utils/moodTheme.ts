export interface MoodVisualConfig {
  label: string;
  primary: string;
  secondary: string;
  accent: string;
  gradientClass: string;
  particleStyle: 'orbs' | 'rain' | 'neon' | 'hearts' | 'waves';
  textAccentClass: string;
  ringClass: string;
}

export const MOOD_VISUALS: Record<string, MoodVisualConfig> = {
  Happy: {
    label: 'Happy',
    primary: '#F59E0B',
    secondary: '#FB7185',
    accent: '#FDE047',
    gradientClass: 'from-amber-500/20 via-rose-500/15 to-violet-600/20',
    particleStyle: 'orbs',
    textAccentClass: 'text-amber-400',
    ringClass: 'ring-amber-400/40',
  },
  Sad: {
    label: 'Sad',
    primary: '#3B82F6',
    secondary: '#1E3A8A',
    accent: '#60A5FA',
    gradientClass: 'from-blue-600/25 via-slate-900/40 to-indigo-950/30',
    particleStyle: 'rain',
    textAccentClass: 'text-blue-400',
    ringClass: 'ring-blue-400/40',
  },
  Melancholic: {
    label: 'Melancholic',
    primary: '#6366F1',
    secondary: '#1E1B4B',
    accent: '#818CF8',
    gradientClass: 'from-indigo-600/25 via-slate-900/40 to-blue-950/30',
    particleStyle: 'rain',
    textAccentClass: 'text-indigo-400',
    ringClass: 'ring-indigo-400/40',
  },
  Romantic: {
    label: 'Romantic',
    primary: '#EC4899',
    secondary: '#9333EA',
    accent: '#F472B6',
    gradientClass: 'from-pink-500/20 via-purple-600/20 to-rose-500/15',
    particleStyle: 'hearts',
    textAccentClass: 'text-pink-400',
    ringClass: 'ring-pink-400/40',
  },
  Relaxed: {
    label: 'Relaxed',
    primary: '#10B981',
    secondary: '#0EA5E9',
    accent: '#34D399',
    gradientClass: 'from-emerald-500/20 via-cyan-600/15 to-slate-900/30',
    particleStyle: 'waves',
    textAccentClass: 'text-emerald-400',
    ringClass: 'ring-emerald-400/40',
  },
  Peaceful: {
    label: 'Peaceful',
    primary: '#06B6D4',
    secondary: '#10B981',
    accent: '#67E8F9',
    gradientClass: 'from-cyan-500/20 via-teal-600/15 to-indigo-950/25',
    particleStyle: 'waves',
    textAccentClass: 'text-cyan-400',
    ringClass: 'ring-cyan-400/40',
  },
  Nostalgic: {
    label: 'Nostalgic',
    primary: '#A855F7',
    secondary: '#F59E0B',
    accent: '#C084FC',
    gradientClass: 'from-purple-500/20 via-amber-500/10 to-slate-900/30',
    particleStyle: 'orbs',
    textAccentClass: 'text-purple-400',
    ringClass: 'ring-purple-400/40',
  },
  Motivational: {
    label: 'Motivational',
    primary: '#8B5CF6',
    secondary: '#06B6D4',
    accent: '#EC4899',
    gradientClass: 'from-violet-600/25 via-fuchsia-600/15 to-cyan-500/20',
    particleStyle: 'neon',
    textAccentClass: 'text-violet-400',
    ringClass: 'ring-violet-400/40',
  },
  Angry: {
    label: 'Angry',
    primary: '#EF4444',
    secondary: '#F97316',
    accent: '#9333EA',
    gradientClass: 'from-red-600/25 via-orange-600/20 to-purple-900/25',
    particleStyle: 'neon',
    textAccentClass: 'text-red-400',
    ringClass: 'ring-red-400/40',
  },
};

export function getMoodVisual(mood?: string | null): MoodVisualConfig {
  if (!mood) return MOOD_VISUALS.Motivational;
  const key = Object.keys(MOOD_VISUALS).find(
    (k) => k.toLowerCase() === mood.trim().toLowerCase()
  );
  return key ? MOOD_VISUALS[key] : MOOD_VISUALS.Motivational;
}

export function getEnergyDescriptor(score: number): string {
  if (score <= 20) return 'Very calm';
  if (score <= 40) return 'Low energy';
  if (score <= 60) return 'Moderate energy';
  if (score <= 80) return 'High energy';
  return 'Extremely energetic';
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds || 0));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${String(rem).padStart(2, '0')}`;
}

export function getMoodFallbackArtwork(mood?: string | null): string {
  const m = (mood || '').toLowerCase();
  if (m === 'sad' || m === 'melancholic' || m === 'peaceful' || m === 'relaxed') {
    return '/src/assets/images/album_rain_ambient_1796586732869.jpg';
  }
  if (m === 'happy' || m === 'romantic' || m === 'nostalgic') {
    return '/src/assets/images/album_sunset_soul_1796586733258.jpg';
  }
  return '/src/assets/images/album_synth_night_1796586732654.jpg';
}
