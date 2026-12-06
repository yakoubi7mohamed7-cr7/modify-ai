import { GoogleGenAI } from '@google/genai';
import { and, desc, eq, gte, lt } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  dailyMoodReports,
  listeningHistory,
  musicAnalysis,
  notifications,
  songs,
  users,
} from '../db/schema.ts';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

export interface DailyStatsSummary {
  date: string;
  totalListeningTime: number;
  songsListenedCount: number;
  songsAnalyzedCount: number;
  averageEnergy: number;
  dominantMood: string;
  topGenre: string;
  moodDistribution: Record<string, number>;
  genreDistribution: Record<string, number>;
  timeline: Array<{ hour: string; minutes: number; avgEnergy: number; plays: number }>;
}

export async function computeDailyMoodStats(
  userId: number,
  dateStr = getTodayDateString()
): Promise<DailyStatsSummary> {
  const start = new Date(`${dateStr}T00:00:00.000Z`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);

  const [historyRows, analysisRows] = await Promise.all([
    db
      .select({
        id: listeningHistory.id,
        listeningDuration: listeningHistory.listeningDuration,
        mood: listeningHistory.mood,
        energyScore: listeningHistory.energyScore,
        genre: listeningHistory.genre,
        listenedAt: listeningHistory.listenedAt,
        songGenre: songs.genre,
      })
      .from(listeningHistory)
      .innerJoin(songs, eq(listeningHistory.songId, songs.id))
      .where(
        and(
          eq(listeningHistory.userId, userId),
          gte(listeningHistory.listenedAt, start),
          lt(listeningHistory.listenedAt, end)
        )
      )
      .orderBy(desc(listeningHistory.listenedAt)),
    db
      .select({
        id: musicAnalysis.id,
        mood: musicAnalysis.mood,
        energyScore: musicAnalysis.energyScore,
        genre: musicAnalysis.genre,
        analyzedAt: musicAnalysis.analyzedAt,
      })
      .from(musicAnalysis)
      .where(
        and(
          eq(musicAnalysis.userId, userId),
          gte(musicAnalysis.analyzedAt, start),
          lt(musicAnalysis.analyzedAt, end)
        )
      ),
  ]);

  let totalListeningTime = 0;
  let energySum = 0;
  let energyCount = 0;
  const moodCounts: Record<string, number> = {};
  const genreCounts: Record<string, number> = {};
  const hourlyBuckets: Record<
    string,
    { seconds: number; energySum: number; energyCount: number; plays: number }
  > = {};

  for (const row of historyRows) {
    const dur = Math.max(1, row.listeningDuration || 0);
    totalListeningTime += dur;
    const m = row.mood || 'Peaceful';
    moodCounts[m] = (moodCounts[m] || 0) + 1;
    const g = row.genre || row.songGenre || 'Pop';
    genreCounts[g] = (genreCounts[g] || 0) + 1;

    if (typeof row.energyScore === 'number') {
      energySum += row.energyScore;
      energyCount += 1;
    }

    const hourKey = `${String(new Date(row.listenedAt).getUTCHours()).padStart(2, '0')}:00`;
    if (!hourlyBuckets[hourKey]) {
      hourlyBuckets[hourKey] = { seconds: 0, energySum: 0, energyCount: 0, plays: 0 };
    }
    hourlyBuckets[hourKey].seconds += dur;
    hourlyBuckets[hourKey].plays += 1;
    if (typeof row.energyScore === 'number') {
      hourlyBuckets[hourKey].energySum += row.energyScore;
      hourlyBuckets[hourKey].energyCount += 1;
    }
  }

  // Include analyzed songs if history has none yet for a mood count
  if (historyRows.length === 0 && analysisRows.length > 0) {
    for (const a of analysisRows) {
      moodCounts[a.mood] = (moodCounts[a.mood] || 0) + 1;
      genreCounts[a.genre] = (genreCounts[a.genre] || 0) + 1;
      energySum += a.energyScore;
      energyCount += 1;
    }
  }

  const totalMoodEntries = Object.values(moodCounts).reduce((a, b) => a + b, 0);
  const moodDistribution: Record<string, number> = {};
  if (totalMoodEntries > 0) {
    let assigned = 0;
    const entries = Object.entries(moodCounts).sort((a, b) => b[1] - a[1]);
    entries.forEach(([mood, count], idx) => {
      if (idx === entries.length - 1) {
        moodDistribution[mood] = Math.max(0, 100 - assigned);
      } else {
        const pct = Math.round((count / totalMoodEntries) * 100);
        moodDistribution[mood] = pct;
        assigned += pct;
      }
    });
  }

  const dominantMood =
    Object.entries(moodDistribution).sort((a, b) => b[1] - a[1])[0]?.[0] ||
    'No listening data yet';
  const topGenre =
    Object.entries(genreCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '—';

  const averageEnergy = energyCount > 0 ? Math.round(energySum / energyCount) : 0;

  const timeline = Object.entries(hourlyBuckets)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([hour, b]) => ({
      hour,
      minutes: Math.max(1, Math.round(b.seconds / 60)),
      avgEnergy: b.energyCount > 0 ? Math.round(b.energySum / b.energyCount) : 0,
      plays: b.plays,
    }));

  return {
    date: dateStr,
    totalListeningTime,
    songsListenedCount: historyRows.length,
    songsAnalyzedCount: analysisRows.length,
    averageEnergy,
    dominantMood,
    topGenre,
    moodDistribution,
    genreDistribution: genreCounts,
    timeline,
  };
}

export async function generateDailyMoodReport(
  userId: number,
  dateStr = getTodayDateString(),
  createNotification = true
) {
  const stats = await computeDailyMoodStats(userId, dateStr);
  if (stats.songsListenedCount === 0 && stats.songsAnalyzedCount === 0) {
    throw new Error('Listen to or analyze at least one song today before generating a daily report.');
  }

  const breakdownLines = Object.entries(stats.moodDistribution)
    .sort((a, b) => b[1] - a[1])
    .map(([m, pct]) => `${pct}% ${m}`)
    .join(', ');

  let aiSummary = `Today's listening sessions featured ${breakdownLines} music, with ${stats.dominantMood} tracks appearing most frequently and an average track energy score of ${stats.averageEnergy}/100 across ${stats.topGenre}.`;

  const ai = getGeminiClient();
  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Summarize these daily music listening preferences in 3 clear, insightful sentences:
Date: ${dateStr}
Dominant musical mood: ${stats.dominantMood}
Mood distribution: ${breakdownLines}
Average track energy score: ${stats.averageEnergy}/100
Top genre: ${stats.topGenre}
Total listening time: ${Math.round(stats.totalListeningTime / 60)} minutes across ${stats.songsListenedCount} plays and ${stats.songsAnalyzedCount} AI analyses.`,
        config: {
          systemInstruction:
            'You are a music curation analyst. Describe ONLY listening preferences, genre patterns, tempo/energy tendencies, and musical mood distributions. NEVER claim to detect, diagnose, or infer the listener’s real psychological or emotional state.',
        },
      });
      if (response.text?.trim()) {
        aiSummary = response.text.trim();
      }
    } catch (err) {
      console.warn('Gemini daily report summary failed, using structured summary:', err);
    }
  }

  const [savedReport] = await db
    .insert(dailyMoodReports)
    .values({
      userId,
      reportDate: dateStr,
      moodDistribution: stats.moodDistribution,
      averageEnergy: stats.averageEnergy,
      totalListeningTime: stats.totalListeningTime,
      songsAnalyzedCount: stats.songsAnalyzedCount,
      dominantMood: stats.dominantMood,
      topGenre: stats.topGenre,
      aiSummary,
    })
    .onConflictDoUpdate({
      target: [dailyMoodReports.userId, dailyMoodReports.reportDate],
      set: {
        moodDistribution: stats.moodDistribution,
        averageEnergy: stats.averageEnergy,
        totalListeningTime: stats.totalListeningTime,
        songsAnalyzedCount: stats.songsAnalyzedCount,
        dominantMood: stats.dominantMood,
        topGenre: stats.topGenre,
        aiSummary,
      },
    })
    .returning();

  if (createNotification) {
    const userRow = await db
      .select({ notificationsEnabled: users.notificationsEnabled })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (userRow[0]?.notificationsEnabled !== false) {
      await db.insert(notifications).values({
        userId,
        title: 'Your MOODIFY AI Daily Report is ready!',
        message: `Today, your musical mood selection was mainly ${stats.dominantMood.toLowerCase()} (${breakdownLines}). Open your daily report to explore your listening breakdown.`,
        type: 'daily_report',
        reportDate: dateStr,
        isRead: false,
      });
    }
  }

  return savedReport;
}

let schedulerInterval: ReturnType<typeof setInterval> | null = null;

export function startDailyReportScheduler() {
  if (schedulerInterval) return;

  schedulerInterval = setInterval(async () => {
    try {
      const now = new Date();
      const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;
      const today = getTodayDateString();

      const subscribedUsers = await db
        .select()
        .from(users)
        .where(eq(users.notificationsEnabled, true));

      for (const u of subscribedUsers) {
        if (currentHHMM < u.dailyReportTime) continue;

        const existing = await db
          .select({ id: dailyMoodReports.id })
          .from(dailyMoodReports)
          .where(
            and(
              eq(dailyMoodReports.userId, u.id),
              eq(dailyMoodReports.reportDate, today)
            )
          )
          .limit(1);

        if (existing.length > 0) continue;

        const stats = await computeDailyMoodStats(u.id, today);
        if (stats.songsListenedCount > 0 || stats.songsAnalyzedCount > 0) {
          await generateDailyMoodReport(u.id, today, true);
        }
      }
    } catch (err) {
      console.error('Daily report scheduler error:', err);
    }
  }, 60 * 1000);
}
