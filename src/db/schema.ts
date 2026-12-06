import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  username: text('username').notNull(),
  email: text('email').notNull(),
  avatarUrl: text('avatar_url'),
  theme: text('theme').notNull().default('dark'),
  notificationsEnabled: boolean('notifications_enabled').notNull().default(true),
  dailyReportTime: text('daily_report_time').notNull().default('21:00'),
  privacySaveHistory: boolean('privacy_save_history').notNull().default(true),
  privacyAllowPersonalization: boolean('privacy_allow_personalization').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const songs = pgTable('songs', {
  id: serial('id').primaryKey(),
  externalId: text('external_id').notNull().unique(),
  title: text('title').notNull(),
  artist: text('artist').notNull(),
  album: text('album').notNull(),
  artworkUrl: text('artwork_url').notNull(),
  previewUrl: text('preview_url'),
  externalUrl: text('external_url'),
  duration: integer('duration').notNull(),
  genre: text('genre').notNull(),
  source: text('source').notNull().default('itunes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export interface AiRecommendationItem {
  title: string;
  artist: string;
  mood: string;
  energyScore: number;
  reason: string;
  searchQuery: string;
}

export const musicAnalysis = pgTable('music_analysis', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  songId: integer('song_id')
    .references(() => songs.id, { onDelete: 'cascade' })
    .notNull(),
  mood: text('mood').notNull(),
  secondaryMood: text('secondary_mood'),
  energyScore: integer('energy_score').notNull(),
  tempo: integer('tempo').notNull(),
  tempoLabel: text('tempo_label').notNull(),
  genre: text('genre').notNull(),
  subgenre: text('subgenre').notNull(),
  rhythm: text('rhythm').notNull(),
  danceability: integer('danceability').notNull(),
  acousticness: integer('acousticness').notNull(),
  instrumentalOrVocal: text('instrumental_or_vocal').notNull(),
  vocalIntensity: integer('vocal_intensity').notNull(),
  atmosphere: text('atmosphere').notNull(),
  analysisSummary: text('analysis_summary').notNull(),
  analysisMode: text('analysis_mode').notNull().default('ai_audio_preview'),
  recommendationsJson: jsonb('recommendations_json').$type<AiRecommendationItem[]>().default([]),
  analyzedAt: timestamp('analyzed_at').defaultNow().notNull(),
});

export const listeningHistory = pgTable('listening_history', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  songId: integer('song_id')
    .references(() => songs.id, { onDelete: 'cascade' })
    .notNull(),
  listeningDuration: integer('listening_duration').notNull(),
  mood: text('mood'),
  energyScore: integer('energy_score'),
  genre: text('genre'),
  listenedAt: timestamp('listened_at').defaultNow().notNull(),
});

export const playlists = pgTable('playlists', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  description: text('description'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const playlistSongs = pgTable(
  'playlist_songs',
  {
    id: serial('id').primaryKey(),
    playlistId: integer('playlist_id')
      .references(() => playlists.id, { onDelete: 'cascade' })
      .notNull(),
    songId: integer('song_id')
      .references(() => songs.id, { onDelete: 'cascade' })
      .notNull(),
    addedAt: timestamp('added_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('playlist_song_unique_idx').on(table.playlistId, table.songId)]
);

export const favorites = pgTable(
  'favorites',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    songId: integer('song_id')
      .references(() => songs.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('user_favorite_unique_idx').on(table.userId, table.songId)]
);

export const dailyMoodReports = pgTable(
  'daily_mood_reports',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    reportDate: text('report_date').notNull(),
    moodDistribution: jsonb('mood_distribution').$type<Record<string, number>>().notNull(),
    averageEnergy: integer('average_energy').notNull(),
    totalListeningTime: integer('total_listening_time').notNull(),
    songsAnalyzedCount: integer('songs_analyzed_count').notNull().default(0),
    dominantMood: text('dominant_mood').notNull(),
    topGenre: text('top_genre'),
    aiSummary: text('ai_summary').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('user_report_date_unique_idx').on(table.userId, table.reportDate)]
);

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  type: text('type').notNull().default('daily_report'),
  reportDate: text('report_date'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  isRead: boolean('is_read').notNull().default(false),
});

export const usersRelations = relations(users, ({ many }) => ({
  analyses: many(musicAnalysis),
  listeningHistory: many(listeningHistory),
  playlists: many(playlists),
  favorites: many(favorites),
  dailyReports: many(dailyMoodReports),
  notifications: many(notifications),
}));

export const songsRelations = relations(songs, ({ many }) => ({
  analyses: many(musicAnalysis),
  listeningHistory: many(listeningHistory),
  playlistSongs: many(playlistSongs),
  favorites: many(favorites),
}));

export const musicAnalysisRelations = relations(musicAnalysis, ({ one }) => ({
  user: one(users, {
    fields: [musicAnalysis.userId],
    references: [users.id],
  }),
  song: one(songs, {
    fields: [musicAnalysis.songId],
    references: [songs.id],
  }),
}));

export const listeningHistoryRelations = relations(listeningHistory, ({ one }) => ({
  user: one(users, {
    fields: [listeningHistory.userId],
    references: [users.id],
  }),
  song: one(songs, {
    fields: [listeningHistory.songId],
    references: [songs.id],
  }),
}));

export const playlistsRelations = relations(playlists, ({ one, many }) => ({
  user: one(users, {
    fields: [playlists.userId],
    references: [users.id],
  }),
  items: many(playlistSongs),
}));

export const playlistSongsRelations = relations(playlistSongs, ({ one }) => ({
  playlist: one(playlists, {
    fields: [playlistSongs.playlistId],
    references: [playlists.id],
  }),
  song: one(songs, {
    fields: [playlistSongs.songId],
    references: [songs.id],
  }),
}));

export const favoritesRelations = relations(favorites, ({ one }) => ({
  user: one(users, {
    fields: [favorites.userId],
    references: [users.id],
  }),
  song: one(songs, {
    fields: [favorites.songId],
    references: [songs.id],
  }),
}));

export const dailyMoodReportsRelations = relations(dailyMoodReports, ({ one }) => ({
  user: one(users, {
    fields: [dailyMoodReports.userId],
    references: [users.id],
  }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
}));
