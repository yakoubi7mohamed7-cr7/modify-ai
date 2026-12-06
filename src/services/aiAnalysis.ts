import { GoogleGenAI, Type } from '@google/genai';
import type { AiRecommendationItem } from '../db/schema.ts';
import { isAllowedAudioPreviewUrl } from './musicProvider.ts';

export const ALLOWED_MOODS = [
  'Happy',
  'Sad',
  'Romantic',
  'Relaxed',
  'Melancholic',
  'Angry',
  'Nostalgic',
  'Motivational',
  'Peaceful',
] as const;

export type MoodCategory = (typeof ALLOWED_MOODS)[number];

export interface SongAnalysisPayload {
  mood: MoodCategory;
  secondaryMood: string;
  energyScore: number;
  tempo: number;
  tempoLabel: 'Low' | 'Moderate' | 'High' | 'Very High';
  genre: string;
  subgenre: string;
  rhythm: string;
  danceability: number;
  acousticness: number;
  instrumentalOrVocal: 'Vocal' | 'Instrumental' | 'Hybrid';
  vocalIntensity: number;
  atmosphere: string;
  analysisSummary: string;
  analysisMode: 'ai_audio_preview' | 'ai_metadata' | 'demo_mode';
  recommendations: AiRecommendationItem[];
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function fetchAudioPreviewAsBase64(previewUrl: string): Promise<{
  data: string;
  mimeType: string;
} | null> {
  if (!isAllowedAudioPreviewUrl(previewUrl)) {
    return null;
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14000);
    const res = await fetch(previewUrl, {
      signal: controller.signal,
      headers: { Range: 'bytes=0-1800000' },
    });
    clearTimeout(timer);

    if (!res.ok && res.status !== 206) return null;
    const contentType = res.headers.get('content-type') || 'audio/mp4';
    const arrayBuffer = await res.arrayBuffer();
    if (arrayBuffer.byteLength === 0) {
      return null;
    }
    const cappedBuffer =
      arrayBuffer.byteLength > 3 * 1024 * 1024
        ? arrayBuffer.slice(0, 3 * 1024 * 1024)
        : arrayBuffer;
    const base64 = Buffer.from(cappedBuffer).toString('base64');
    const normalizedMime =
      contentType.includes('mpeg') || previewUrl.includes('audius')
        ? 'audio/mp3'
        : contentType.includes('wav')
        ? 'audio/wav'
        : 'audio/mp4';
    return { data: base64, mimeType: normalizedMime };
  } catch (err) {
    console.warn('Could not download audio preview for multimodal analysis:', err);
    return null;
  }
}

export function isAiConfigured(): boolean {
  return getGeminiClient() !== null;
}

export async function analyzeSongWithGemini(input: {
  title: string;
  artist: string;
  album: string;
  genre: string;
  duration: number;
  previewUrl?: string | null;
}): Promise<SongAnalysisPayload> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('AI_NOT_CONFIGURED');
  }

  const audioPartData = input.previewUrl
    ? await fetchAudioPreviewAsBase64(input.previewUrl)
    : null;

  const analysisMode: 'ai_audio_preview' | 'ai_metadata' = audioPartData
    ? 'ai_audio_preview'
    : 'ai_metadata';

  const promptText = `Analyze the musical and emotional characteristics of this track:
Title: "${input.title}"
Artist: "${input.artist}"
Album: "${input.album}"
Catalog Genre: "${input.genre}"
Full Duration: ${input.duration} seconds
${
  audioPartData
    ? 'An official 30-second audio preview is attached. Listen carefully to its instrumentation, percussion, vocal timbre, harmonic progression, dynamics, and tempo.'
    : 'No audio stream was attached; analyze based on verified musical knowledge of this recording and clearly stay accurate to its musical arrangement.'
}

Requirements:
1. Choose "mood" strictly from: Happy, Sad, Romantic, Relaxed, Melancholic, Angry, Nostalgic, Motivational, Peaceful.
2. Choose "secondaryMood" as a short descriptive mood qualifier (e.g., "Energetic", "Dreamy", "Bittersweet", "Euphoric", "Introspective").
3. Provide accurate "energyScore" (0-100), "tempo" (BPM integer 45-210), "tempoLabel" ("Low", "Moderate", "High", or "Very High"), "danceability" (0-100), "acousticness" (0-100), "instrumentalOrVocal" ("Vocal", "Instrumental", or "Hybrid"), and "vocalIntensity" (0-100, 0 if pure instrumental).
4. Provide "genre", "subgenre", "rhythm", "atmosphere" (3-6 evocative words), and "analysisSummary" (2 concise sentences explaining the sonic texture and emotional tone).
5. Provide exactly 4 "recommendations" of real, well-known songs that match this song's mood, energy level, genre, and tempo. Each recommendation must include title, artist, mood, energyScore (0-100), reason (1 concise sentence explaining the musical match), and searchQuery ("Title Artist").`;

  const contents = audioPartData
    ? {
        parts: [
          {
            inlineData: {
              mimeType: audioPartData.mimeType,
              data: audioPartData.data,
            },
          },
          { text: promptText },
        ],
      }
    : promptText;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents,
    config: {
      systemInstruction:
        'You are an expert musicologist and acoustic audio analyst. Return strictly valid JSON matching the requested schema. Keep descriptions grounded, accurate, and free of hype.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          mood: {
            type: Type.STRING,
            enum: [...ALLOWED_MOODS],
          },
          secondaryMood: { type: Type.STRING },
          energyScore: { type: Type.INTEGER },
          tempo: { type: Type.INTEGER },
          tempoLabel: {
            type: Type.STRING,
            enum: ['Low', 'Moderate', 'High', 'Very High'],
          },
          genre: { type: Type.STRING },
          subgenre: { type: Type.STRING },
          rhythm: { type: Type.STRING },
          danceability: { type: Type.INTEGER },
          acousticness: { type: Type.INTEGER },
          instrumentalOrVocal: {
            type: Type.STRING,
            enum: ['Vocal', 'Instrumental', 'Hybrid'],
          },
          vocalIntensity: { type: Type.INTEGER },
          atmosphere: { type: Type.STRING },
          analysisSummary: { type: Type.STRING },
          recommendations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                artist: { type: Type.STRING },
                mood: { type: Type.STRING },
                energyScore: { type: Type.INTEGER },
                reason: { type: Type.STRING },
                searchQuery: { type: Type.STRING },
              },
              required: ['title', 'artist', 'mood', 'energyScore', 'reason', 'searchQuery'],
            },
          },
        },
        required: [
          'mood',
          'secondaryMood',
          'energyScore',
          'tempo',
          'tempoLabel',
          'genre',
          'subgenre',
          'rhythm',
          'danceability',
          'acousticness',
          'instrumentalOrVocal',
          'vocalIntensity',
          'atmosphere',
          'analysisSummary',
          'recommendations',
        ],
      },
    },
  });

  const rawText = (response.text || '{}').trim();
  const parsed = JSON.parse(rawText) as Omit<SongAnalysisPayload, 'analysisMode'>;

  const clamp = (n: number, min: number, max: number) =>
    Math.min(max, Math.max(min, Math.round(Number(n) || 0)));

  return {
    mood: ALLOWED_MOODS.includes(parsed.mood as MoodCategory)
      ? (parsed.mood as MoodCategory)
      : 'Peaceful',
    secondaryMood: parsed.secondaryMood || 'Balanced',
    energyScore: clamp(parsed.energyScore, 0, 100),
    tempo: clamp(parsed.tempo, 40, 220),
    tempoLabel: ['Low', 'Moderate', 'High', 'Very High'].includes(parsed.tempoLabel)
      ? parsed.tempoLabel
      : 'Moderate',
    genre: parsed.genre || input.genre || 'Electronic',
    subgenre: parsed.subgenre || input.genre || 'Contemporary',
    rhythm: parsed.rhythm || 'Steady 4/4 groove',
    danceability: clamp(parsed.danceability, 0, 100),
    acousticness: clamp(parsed.acousticness, 0, 100),
    instrumentalOrVocal: ['Vocal', 'Instrumental', 'Hybrid'].includes(
      parsed.instrumentalOrVocal
    )
      ? parsed.instrumentalOrVocal
      : 'Vocal',
    vocalIntensity: clamp(parsed.vocalIntensity, 0, 100),
    atmosphere: parsed.atmosphere || 'Expressive and atmospheric',
    analysisSummary: parsed.analysisSummary || 'Musical analysis completed.',
    analysisMode,
    recommendations: Array.isArray(parsed.recommendations)
      ? parsed.recommendations.slice(0, 4).map((r) => ({
          title: r.title,
          artist: r.artist,
          mood: r.mood,
          energyScore: clamp(r.energyScore, 0, 100),
          reason: r.reason,
          searchQuery: r.searchQuery || `${r.title} ${r.artist}`,
        }))
      : [],
  };
}

export function buildDemoModeAnalysis(input: {
  title: string;
  artist: string;
  genre: string;
}): SongAnalysisPayload {
  const g = (input.genre || '').toLowerCase();
  let mood: MoodCategory = 'Peaceful';
  let energy = 52;
  let tempo = 104;
  let tempoLabel: SongAnalysisPayload['tempoLabel'] = 'Moderate';
  let danceability = 58;
  let acousticness = 42;

  if (g.includes('dance') || g.includes('electronic') || g.includes('pop') || g.includes('hip-hop')) {
    mood = 'Motivational';
    energy = 78;
    tempo = 122;
    tempoLabel = 'High';
    danceability = 79;
    acousticness = 18;
  } else if (g.includes('classical') || g.includes('ambient') || g.includes('jazz')) {
    mood = 'Relaxed';
    energy = 28;
    tempo = 74;
    tempoLabel = 'Low';
    danceability = 32;
    acousticness = 84;
  } else if (g.includes('rock') || g.includes('metal')) {
    mood = 'Angry';
    energy = 86;
    tempo = 138;
    tempoLabel = 'Very High';
    danceability = 54;
    acousticness = 12;
  } else if (g.includes('r&b') || g.includes('soul')) {
    mood = 'Romantic';
    energy = 48;
    tempo = 90;
    tempoLabel = 'Moderate';
    danceability = 64;
    acousticness = 45;
  }

  return {
    mood,
    secondaryMood: 'Demo Estimate',
    energyScore: energy,
    tempo,
    tempoLabel,
    genre: input.genre || 'Contemporary',
    subgenre: `${input.genre || 'Modern'} Fusion`,
    rhythm: 'Catalog genre baseline estimate',
    danceability,
    acousticness,
    instrumentalOrVocal: g.includes('classical') ? 'Instrumental' : 'Vocal',
    vocalIntensity: g.includes('classical') ? 5 : 68,
    atmosphere: 'Estimated from catalog genre metadata (Demo Mode)',
    analysisSummary: `Demo mode is active because real AI audio analysis is unavailable. These values reflect ${input.genre || 'genre'} baseline heuristics for "${input.title}" by ${input.artist} rather than live audio inspection.`,
    analysisMode: 'demo_mode',
    recommendations: [
      {
        title: 'Midnight City',
        artist: 'M83',
        mood: 'Nostalgic',
        energyScore: 76,
        reason: 'Demo recommendation matching similar sonic energy.',
        searchQuery: 'Midnight City M83',
      },
      {
        title: 'Get Lucky',
        artist: 'Daft Punk',
        mood: 'Happy',
        energyScore: 81,
        reason: 'Demo recommendation with rhythmic alignment.',
        searchQuery: 'Get Lucky Daft Punk',
      },
    ],
  };
}
