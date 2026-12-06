import dotenv from 'dotenv';
dotenv.config();

import { and, desc, eq } from 'drizzle-orm';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { Readable } from 'stream';
import { fileURLToPath } from 'url';
import { db } from './src/db/index.ts';
import {
  dailyMoodReports,
  favorites,
  listeningHistory,
  musicAnalysis,
  notifications,
  playlistSongs,
  playlists,
  songs,
  users,
} from './src/db/schema.ts';
import { optionalAuth, requireAuth } from './src/middleware/auth.ts';
import type { AuthRequest } from './src/middleware/auth.ts';
import {
  analyzeSongWithGemini,
  buildDemoModeAnalysis,
  isAiConfigured,
} from './src/services/aiAnalysis.ts';
import {
  computeDailyMoodStats,
  generateDailyMoodReport,
  getTodayDateString,
  startDailyReportScheduler,
} from './src/services/dailyReports.ts';
import {
  fetchTrendingMusic,
  isAllowedAudioPreviewUrl,
  searchCatalogMusic,
} from './src/services/musicProvider.ts';
import type { NormalizedTrack } from './src/services/musicProvider.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function upsertSongRecord(track: NormalizedTrack) {
  const [saved] = await db
    .insert(songs)
    .values({
      externalId: track.externalId,
      title: track.title,
      artist: track.artist,
      album: track.album || 'Single Release',
      artworkUrl: track.artworkUrl,
      previewUrl: track.previewUrl || null,
      externalUrl: track.externalUrl || null,
      duration: Math.max(1, Math.round(track.duration || 180)),
      genre: track.genre || 'Pop',
      source: track.source || 'itunes',
    })
    .onConflictDoUpdate({
      target: songs.externalId,
      set: {
        title: track.title,
        artist: track.artist,
        album: track.album || 'Single Release',
        artworkUrl: track.artworkUrl,
        previewUrl: track.previewUrl || null,
        externalUrl: track.externalUrl || null,
        duration: Math.max(1, Math.round(track.duration || 180)),
        genre: track.genre || 'Pop',
      },
    })
    .returning();
  return saved;
}

async function resolveRecommendationsWithCatalog(
  recs: Array<{
    title: string;
    artist: string;
    mood: string;
    energyScore: number;
    reason: string;
    searchQuery: string;
  }>
) {
  const settled = await Promise.allSettled(
    recs.map(async (rec) => {
      const results = await searchCatalogMusic(rec.searchQuery || `${rec.title} ${rec.artist}`, 'songTerm', 2);
      const match = results[0];
      return {
        ...rec,
        track: match || null,
      };
    })
  );

  return settled.map((item, idx) =>
    item.status === 'fulfilled' ? item.value : { ...recs[idx], track: null }
  );
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function resolveBaseUrl(req: express.Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured && configured !== 'MY_APP_URL' && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  const host = req.get('host');
  if (host) {
    return `${req.protocol}://${host}`;
  }
  return '';
}

const PRIVATE_PAGE_PATHS = ['/auth', '/library', '/daily-mood', '/settings'];

function isPrivateAppPath(pathname: string): boolean {
  return PRIVATE_PAGE_PATHS.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function injectSeoMeta(html: string, baseUrl: string, pathname: string): string {
  const isPrivate = isPrivateAppPath(pathname);
  const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  const canonicalUrl = baseUrl ? `${baseUrl}${cleanPath}` : cleanPath;
  const heroImageUrl = baseUrl ? `${baseUrl}/og-image.jpg` : '/og-image.jpg';

  let output = html
    .replace(
      '<meta name="robots" content="index, follow" />',
      `<meta name="robots" content="${isPrivate ? 'noindex, nofollow' : 'index, follow'}" />`
    )
    .replace(
      '<!-- CANONICAL_URL -->',
      `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />`
    )
    .replace(
      '<meta property="og:url" content="/" />',
      `<meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}" />`
    )
    .replace(
      '<meta property="og:image" content="/og-image.jpg" />',
      `<meta property="og:image" content="${escapeHtmlAttr(heroImageUrl)}" />`
    )
    .replace(
      '<meta name="twitter:image" content="/og-image.jpg" />',
      `<meta name="twitter:image" content="${escapeHtmlAttr(heroImageUrl)}" />`
    );

  const gscToken = process.env.GOOGLE_SITE_VERIFICATION?.trim();
  if (gscToken) {
    output = output.replace(
      '<!-- GOOGLE_SITE_VERIFICATION -->',
      `<meta name="google-site-verification" content="${escapeHtmlAttr(gscToken)}" />`
    );
  }
  return output;
}

async function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Keep all API endpoints strictly unindexed
  app.use('/api', (_req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    next();
  });

  app.get('/robots.txt', (req, res) => {
    const baseUrl = resolveBaseUrl(req);
    const lines = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /api/',
      'Disallow: /auth',
      'Disallow: /library',
      'Disallow: /daily-mood',
      'Disallow: /settings',
      '',
      ...(baseUrl ? [`Sitemap: ${baseUrl}/sitemap.xml`] : []),
    ];
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.send(lines.join('\n'));
  });

  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = resolveBaseUrl(req);
    const lastMod = new Date().toISOString().slice(0, 10);
    const publicUrls = [
      { loc: `${baseUrl}/`, priority: '1.0', changefreq: 'weekly' },
      { loc: `${baseUrl}/discover`, priority: '0.8', changefreq: 'daily' },
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${publicUrls
  .map(
    (entry) => `  <url>
    <loc>${escapeHtmlAttr(entry.loc)}</loc>
    <lastmod>${lastMod}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.send(xml);
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      aiConfigured: isAiConfigured(),
      musicProvider: 'itunes_search_api',
    });
  });

  // Legal Music Search & Discovery
  app.get('/api/music/search', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const q = String(req.query.q || '').trim();
      const type = String(req.query.type || 'all');
      if (!q) {
        return res.json({ tracks: [] });
      }

      const attrMap: Record<string, 'songTerm' | 'artistTerm' | 'albumTerm' | undefined> = {
        all: undefined,
        song: 'songTerm',
        artist: 'artistTerm',
        album: 'albumTerm',
      };
      const tracks = await searchCatalogMusic(q, attrMap[type], 24);
      res.json({ tracks });
    } catch (error) {
      console.error('Music search error:', error);
      res.status(502).json({ error: 'Unable to reach music catalog right now.' });
    }
  });

  app.get('/api/music/trending', optionalAuth, async (_req: AuthRequest, res) => {
    try {
      const tracks = await fetchTrendingMusic();
      res.json({ tracks });
    } catch (error) {
      console.error('Trending fetch error:', error);
      res.status(502).json({ error: 'Unable to load trending tracks.' });
    }
  });

  // SSRF-safe allowlisted audio stream proxy for Web Audio FFT analysis
  app.get('/api/music/stream', async (req, res) => {
    const rawUrl = String(req.query.url || '');
    if (!rawUrl || !isAllowedAudioPreviewUrl(rawUrl)) {
      return res.status(400).json({ error: 'Invalid or disallowed audio stream URL.' });
    }

    try {
      const headers: Record<string, string> = {};
      if (req.headers.range) {
        headers.Range = String(req.headers.range);
      }
      const upstream = await fetch(rawUrl, { headers, redirect: 'follow' });
      if (!upstream.ok && upstream.status !== 206) {
        return res.status(upstream.status).end();
      }

      const contentType = upstream.headers.get('content-type') || 'audio/mpeg';
      const contentLength = upstream.headers.get('content-length');
      const contentRange = upstream.headers.get('content-range');

      res.status(upstream.status);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      if (contentLength) res.setHeader('Content-Length', contentLength);
      if (contentRange) res.setHeader('Content-Range', contentRange);

      if (upstream.body) {
        const nodeStream = Readable.fromWeb(upstream.body as any);
        nodeStream.on('error', () => {
          if (!res.headersSent) res.status(502).end();
          else res.end();
        });
        nodeStream.pipe(res);
      } else {
        const arrayBuffer = await upstream.arrayBuffer();
        res.send(Buffer.from(arrayBuffer));
      }
    } catch (error) {
      console.error('Audio stream proxy error:', error);
      if (!res.headersSent) {
        res.status(502).json({ error: 'Audio stream unavailable.' });
      }
    }
  });

  // Authenticated User Profile & Preferences
  app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
    res.json({ user: req.dbUser, aiConfigured: isAiConfigured() });
  });

  app.patch('/api/auth/profile', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = req.dbUser!;
      const body = req.body || {};

      const updates: Partial<typeof users.$inferInsert> = {};
      if (typeof body.username === 'string' && body.username.trim().length >= 2) {
        updates.username = body.username.trim().slice(0, 60);
      }
      if (body.theme === 'dark' || body.theme === 'light') {
        updates.theme = body.theme;
      }
      if (typeof body.notificationsEnabled === 'boolean') {
        updates.notificationsEnabled = body.notificationsEnabled;
      }
      if (
        typeof body.dailyReportTime === 'string' &&
        /^\d{2}:\d{2}$/.test(body.dailyReportTime)
      ) {
        updates.dailyReportTime = body.dailyReportTime;
      }
      if (typeof body.privacySaveHistory === 'boolean') {
        updates.privacySaveHistory = body.privacySaveHistory;
      }
      if (typeof body.privacyAllowPersonalization === 'boolean') {
        updates.privacyAllowPersonalization = body.privacyAllowPersonalization;
      }

      const [updated] = await db
        .update(users)
        .set(updates)
        .where(eq(users.id, dbUser.id))
        .returning();

      res.json({ user: updated });
    } catch (error) {
      console.error('Profile update failed:', error);
      res.status(500).json({ error: 'Could not update profile settings.' });
    }
  });

  // AI Audio Analysis & Recommendations
  app.post('/api/analysis/analyze', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = req.dbUser!;
      const { track, allowDemoMode = false, forceRefresh = false } = req.body || {};

      if (!track || !track.externalId || !track.title || !track.artist) {
        return res.status(400).json({ error: 'Valid track metadata is required.' });
      }

      const savedSong = await upsertSongRecord(track as NormalizedTrack);

      if (!forceRefresh) {
        const existing = await db
          .select()
          .from(musicAnalysis)
          .where(
            and(
              eq(musicAnalysis.userId, dbUser.id),
              eq(musicAnalysis.songId, savedSong.id)
            )
          )
          .orderBy(desc(musicAnalysis.analyzedAt))
          .limit(1);

        if (existing[0] && existing[0].analysisMode !== 'demo_mode') {
          const resolvedRecs = await resolveRecommendationsWithCatalog(
            existing[0].recommendationsJson || []
          );
          return res.json({
            song: savedSong,
            analysis: existing[0],
            resolvedRecommendations: resolvedRecs,
            cached: true,
          });
        }
      }

      let payload;
      if (isAiConfigured()) {
        payload = await analyzeSongWithGemini({
          title: savedSong.title,
          artist: savedSong.artist,
          album: savedSong.album,
          genre: savedSong.genre,
          duration: savedSong.duration,
          previewUrl: savedSong.previewUrl,
        });
      } else if (allowDemoMode) {
        payload = buildDemoModeAnalysis({
          title: savedSong.title,
          artist: savedSong.artist,
          genre: savedSong.genre,
        });
      } else {
        return res.status(503).json({
          error:
            'Real AI audio analysis requires GEMINI_API_KEY in server configuration.',
          demoModeAvailable: true,
        });
      }

      const [savedAnalysis] = await db
        .insert(musicAnalysis)
        .values({
          userId: dbUser.id,
          songId: savedSong.id,
          mood: payload.mood,
          secondaryMood: payload.secondaryMood,
          energyScore: payload.energyScore,
          tempo: payload.tempo,
          tempoLabel: payload.tempoLabel,
          genre: payload.genre,
          subgenre: payload.subgenre,
          rhythm: payload.rhythm,
          danceability: payload.danceability,
          acousticness: payload.acousticness,
          instrumentalOrVocal: payload.instrumentalOrVocal,
          vocalIntensity: payload.vocalIntensity,
          atmosphere: payload.atmosphere,
          analysisSummary: payload.analysisSummary,
          analysisMode: payload.analysisMode,
          recommendationsJson: payload.recommendations,
        })
        .returning();

      const resolvedRecs = await resolveRecommendationsWithCatalog(
        payload.recommendations
      );

      res.json({
        song: savedSong,
        analysis: savedAnalysis,
        resolvedRecommendations: resolvedRecs,
        cached: false,
      });
    } catch (error: any) {
      console.error('AI analysis route error:', error);
      res.status(500).json({
        error: error?.message || 'AI audio analysis failed. Please try again.',
      });
    }
  });

  app.get('/api/analysis/history', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = req.dbUser!;
      const rows = await db
        .select({
          analysis: musicAnalysis,
          song: songs,
        })
        .from(musicAnalysis)
        .innerJoin(songs, eq(musicAnalysis.songId, songs.id))
        .where(eq(musicAnalysis.userId, dbUser.id))
        .orderBy(desc(musicAnalysis.analyzedAt))
        .limit(60);

      res.json({ items: rows });
    } catch (error) {
      console.error('Fetch analysis history error:', error);
      res.status(500).json({ error: 'Could not load analyzed songs.' });
    }
  });

  // Listening History
  app.post('/api/history/log', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = req.dbUser!;
      if (!dbUser.privacySaveHistory) {
        return res.json({ saved: false, reason: 'History logging disabled in privacy settings.' });
      }

      const { track, listeningDuration = 30, mood, energyScore, genre } = req.body || {};
      if (!track || !track.externalId) {
        return res.status(400).json({ error: 'Valid track required.' });
      }

      const savedSong = await upsertSongRecord(track as NormalizedTrack);
      const [entry] = await db
        .insert(listeningHistory)
        .values({
          userId: dbUser.id,
          songId: savedSong.id,
          listeningDuration: Math.max(1, Math.round(Number(listeningDuration) || 30)),
          mood: mood || null,
          energyScore: typeof energyScore === 'number' ? Math.round(energyScore) : null,
          genre: genre || savedSong.genre,
        })
        .returning();

      res.json({ saved: true, entry, song: savedSong });
    } catch (error) {
      console.error('Listening history log error:', error);
      res.status(500).json({ error: 'Failed to record listening session.' });
    }
  });

  // Personal Library: Favorites, Playlists, History, Analyzed
  app.get('/api/library', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = req.dbUser!;
      const [favRows, userPlaylists, historyRows, analysisRows] = await Promise.all([
        db
          .select({ favorite: favorites, song: songs })
          .from(favorites)
          .innerJoin(songs, eq(favorites.songId, songs.id))
          .where(eq(favorites.userId, dbUser.id))
          .orderBy(desc(favorites.createdAt)),
        db
          .select()
          .from(playlists)
          .where(eq(playlists.userId, dbUser.id))
          .orderBy(desc(playlists.createdAt)),
        db
          .select({ history: listeningHistory, song: songs })
          .from(listeningHistory)
          .innerJoin(songs, eq(listeningHistory.songId, songs.id))
          .where(eq(listeningHistory.userId, dbUser.id))
          .orderBy(desc(listeningHistory.listenedAt))
          .limit(50),
        db
          .select({ analysis: musicAnalysis, song: songs })
          .from(musicAnalysis)
          .innerJoin(songs, eq(musicAnalysis.songId, songs.id))
          .where(eq(musicAnalysis.userId, dbUser.id))
          .orderBy(desc(musicAnalysis.analyzedAt))
          .limit(50),
      ]);

      // Fetch songs for each playlist
      const playlistsWithSongs = await Promise.all(
        userPlaylists.map(async (pl) => {
          const items = await db
            .select({ entry: playlistSongs, song: songs })
            .from(playlistSongs)
            .innerJoin(songs, eq(playlistSongs.songId, songs.id))
            .where(eq(playlistSongs.playlistId, pl.id))
            .orderBy(desc(playlistSongs.addedAt));
          return {
            ...pl,
            songs: items.map((i) => i.song),
          };
        })
      );

      res.json({
        favorites: favRows.map((f) => f.song),
        playlists: playlistsWithSongs,
        history: historyRows,
        analyses: analysisRows,
      });
    } catch (error) {
      console.error('Library fetch error:', error);
      res.status(500).json({ error: 'Failed to load music library.' });
    }
  });

  app.post('/api/favorites/toggle', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = req.dbUser!;
      const { track } = req.body || {};
      if (!track || !track.externalId) {
        return res.status(400).json({ error: 'Track metadata required.' });
      }
      const savedSong = await upsertSongRecord(track as NormalizedTrack);
      const existing = await db
        .select()
        .from(favorites)
        .where(and(eq(favorites.userId, dbUser.id), eq(favorites.songId, savedSong.id)))
        .limit(1);

      if (existing.length > 0) {
        await db.delete(favorites).where(eq(favorites.id, existing[0].id));
        return res.json({ favorited: false, song: savedSong });
      }

      await db.insert(favorites).values({ userId: dbUser.id, songId: savedSong.id });
      res.json({ favorited: true, song: savedSong });
    } catch (error) {
      console.error('Toggle favorite error:', error);
      res.status(500).json({ error: 'Failed to update favorites.' });
    }
  });

  app.post('/api/playlists', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = req.dbUser!;
      const name = String(req.body?.name || '').trim();
      const description = String(req.body?.description || '').trim();
      if (!name) {
        return res.status(400).json({ error: 'Playlist name is required.' });
      }
      const [created] = await db
        .insert(playlists)
        .values({ userId: dbUser.id, name: name.slice(0, 80), description: description || null })
        .returning();
      res.json({ playlist: { ...created, songs: [] } });
    } catch (error) {
      console.error('Create playlist error:', error);
      res.status(500).json({ error: 'Failed to create playlist.' });
    }
  });

  app.delete('/api/playlists/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = req.dbUser!;
      const playlistId = Number(req.params.id);
      const deleted = await db
        .delete(playlists)
        .where(and(eq(playlists.id, playlistId), eq(playlists.userId, dbUser.id)))
        .returning();
      if (!deleted.length) {
        return res.status(404).json({ error: 'Playlist not found.' });
      }
      res.json({ deleted: true });
    } catch (error) {
      console.error('Delete playlist error:', error);
      res.status(500).json({ error: 'Failed to delete playlist.' });
    }
  });

  app.post('/api/playlists/:id/songs', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = req.dbUser!;
      const playlistId = Number(req.params.id);
      const { track } = req.body || {};
      if (!track || !track.externalId) {
        return res.status(400).json({ error: 'Track metadata required.' });
      }
      const owned = await db
        .select()
        .from(playlists)
        .where(and(eq(playlists.id, playlistId), eq(playlists.userId, dbUser.id)))
        .limit(1);
      if (!owned.length) {
        return res.status(404).json({ error: 'Playlist not found.' });
      }

      const savedSong = await upsertSongRecord(track as NormalizedTrack);
      await db
        .insert(playlistSongs)
        .values({ playlistId, songId: savedSong.id })
        .onConflictDoNothing();

      res.json({ added: true, song: savedSong });
    } catch (error) {
      console.error('Add song to playlist error:', error);
      res.status(500).json({ error: 'Failed to add song to playlist.' });
    }
  });

  app.delete('/api/playlists/:id/songs/:songId', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = req.dbUser!;
      const playlistId = Number(req.params.id);
      const songId = Number(req.params.songId);
      const owned = await db
        .select()
        .from(playlists)
        .where(and(eq(playlists.id, playlistId), eq(playlists.userId, dbUser.id)))
        .limit(1);
      if (!owned.length) {
        return res.status(404).json({ error: 'Playlist not found.' });
      }
      await db
        .delete(playlistSongs)
        .where(and(eq(playlistSongs.playlistId, playlistId), eq(playlistSongs.songId, songId)));
      res.json({ removed: true });
    } catch (error) {
      console.error('Remove song from playlist error:', error);
      res.status(500).json({ error: 'Failed to remove song from playlist.' });
    }
  });

  // Daily Mood Tracker & Reports
  app.get('/api/mood/daily', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = req.dbUser!;
      const dateStr = String(req.query.date || getTodayDateString());
      const [stats, reports] = await Promise.all([
        computeDailyMoodStats(dbUser.id, dateStr),
        db
          .select()
          .from(dailyMoodReports)
          .where(eq(dailyMoodReports.userId, dbUser.id))
          .orderBy(desc(dailyMoodReports.reportDate))
          .limit(14),
      ]);
      res.json({ stats, reports });
    } catch (error) {
      console.error('Daily mood stats error:', error);
      res.status(500).json({ error: 'Failed to calculate daily mood statistics.' });
    }
  });

  app.post('/api/reports/generate', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = req.dbUser!;
      const dateStr = String(req.body?.date || getTodayDateString());
      const report = await generateDailyMoodReport(dbUser.id, dateStr, true);
      res.json({ report });
    } catch (error: any) {
      console.error('Generate daily report error:', error);
      res.status(400).json({
        error: error?.message || 'Unable to generate daily report yet.',
      });
    }
  });

  // Notifications
  app.get('/api/notifications', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = req.dbUser!;
      const rows = await db
        .select()
        .from(notifications)
        .where(eq(notifications.userId, dbUser.id))
        .orderBy(desc(notifications.createdAt))
        .limit(30);
      res.json({ notifications: rows });
    } catch (error) {
      console.error('Fetch notifications error:', error);
      res.status(500).json({ error: 'Failed to load notifications.' });
    }
  });

  app.patch('/api/notifications/read-all', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = req.dbUser!;
      await db
        .update(notifications)
        .set({ isRead: true })
        .where(eq(notifications.userId, dbUser.id));
      res.json({ ok: true });
    } catch (error) {
      console.error('Mark all notifications read error:', error);
      res.status(500).json({ error: 'Failed to update notifications.' });
    }
  });

  app.patch('/api/notifications/:id/read', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = req.dbUser!;
      const id = Number(req.params.id);
      await db
        .update(notifications)
        .set({ isRead: true })
        .where(and(eq(notifications.id, id), eq(notifications.userId, dbUser.id)));
      res.json({ ok: true });
    } catch (error) {
      console.error('Mark notification read error:', error);
      res.status(500).json({ error: 'Failed to mark notification read.' });
    }
  });

  // Vite middleware in dev, static serving in production
  const isProd = process.env.NODE_ENV === 'production';
  const seoRoutes = ['/', '/discover', '/player', '/analysis', '/auth', '/library', '/daily-mood', '/settings'];

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });

    app.get(seoRoutes, async (req, res, next) => {
      try {
        const templatePath = path.resolve(__dirname, 'index.html');
        const rawHtml = fs.readFileSync(templatePath, 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        const baseUrl = resolveBaseUrl(req);
        const finalHtml = injectSeoMeta(transformed, baseUrl, req.path);
        res.setHeader(
          'X-Robots-Tag',
          isPrivateAppPath(req.path) ? 'noindex, nofollow' : 'index, follow'
        );
        res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').end(finalHtml);
      } catch (e) {
        next(e);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexHtml)) {
        return res.status(404).send('Build output not found.');
      }
      const rawHtml = fs.readFileSync(indexHtml, 'utf-8');
      const baseUrl = resolveBaseUrl(req);
      const finalHtml = injectSeoMeta(rawHtml, baseUrl, req.path);
      res.setHeader(
        'X-Robots-Tag',
        isPrivateAppPath(req.path) ? 'noindex, nofollow' : 'index, follow'
      );
      res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').send(finalHtml);
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`MOODIFY AI server listening on http://0.0.0.0:${port}`);
    startDailyReportScheduler();
  });
}

createApp().catch((err) => {
  console.error('Failed to start MOODIFY AI server:', err);
  process.exit(1);
});
