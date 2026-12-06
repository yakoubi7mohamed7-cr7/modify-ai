export interface NormalizedTrack {
  externalId: string;
  title: string;
  artist: string;
  album: string;
  artworkUrl: string;
  previewUrl: string | null;
  externalUrl: string | null;
  duration: number;
  genre: string;
  source: string;
  streamType: 'full_stream' | 'preview_30s';
  releaseDate?: string;
}

interface ItunesTrackRaw {
  trackId?: number;
  collectionId?: number;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  artworkUrl100?: string;
  artworkUrl60?: string;
  previewUrl?: string;
  trackViewUrl?: string;
  trackTimeMillis?: number;
  primaryGenreName?: string;
  releaseDate?: string;
}

interface AudiusTrackRaw {
  id?: string;
  title?: string;
  duration?: number;
  genre?: string;
  permalink?: string;
  release_date?: string;
  is_streamable?: boolean;
  artwork?: {
    '150x150'?: string;
    '480x480'?: string;
    '1000x1000'?: string;
  };
  user?: {
    name?: string;
    handle?: string;
  };
}

const AUDIUS_DISCOVERY_BASE = 'https://discoveryprovider.audius.co';
const AUDIUS_APP_NAME = 'moodify_ai';

const ALLOWED_AUDIO_HOSTS = [
  'audio-ssl.itunes.apple.com',
  'aod-ssl.itunes.apple.com',
  'mvod.itunes.apple.com',
  'discoveryprovider.audius.co',
  'api.audius.co',
];

export function isAllowedAudioPreviewUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      ALLOWED_AUDIO_HOSTS.includes(host) ||
      host.endsWith('.itunes.apple.com') ||
      host.endsWith('.mzstatic.com') ||
      host.endsWith('.audius.co')
    );
  } catch {
    return false;
  }
}

function upgradeArtworkUrl(url?: string): string {
  if (!url) return '/src/assets/images/album_synth_night_1796586732654.jpg';
  return url.replace(/\/\d+x\d+bb\.(jpg|png)$/i, '/600x600bb.$1');
}

function mapItunesTrack(item: ItunesTrackRaw): NormalizedTrack | null {
  if (!item.trackId || !item.trackName || !item.artistName) return null;
  return {
    externalId: `itunes:${item.trackId}`,
    title: item.trackName,
    artist: item.artistName,
    album: item.collectionName || 'Single Release',
    artworkUrl: upgradeArtworkUrl(item.artworkUrl100 || item.artworkUrl60),
    previewUrl:
      item.previewUrl && isAllowedAudioPreviewUrl(item.previewUrl)
        ? item.previewUrl
        : null,
    externalUrl: item.trackViewUrl || null,
    duration: Math.max(30, Math.round((item.trackTimeMillis || 180000) / 1000)),
    genre: item.primaryGenreName || 'Pop',
    source: 'itunes',
    streamType: 'preview_30s',
    releaseDate: item.releaseDate,
  };
}

function mapAudiusTrack(item: AudiusTrackRaw): NormalizedTrack | null {
  if (!item.id || !item.title || !item.user?.name || item.is_streamable === false) {
    return null;
  }
  const streamUrl = `${AUDIUS_DISCOVERY_BASE}/v1/tracks/${encodeURIComponent(
    item.id
  )}/stream?app_name=${AUDIUS_APP_NAME}`;
  const artwork =
    item.artwork?.['480x480'] ||
    item.artwork?.['1000x1000'] ||
    item.artwork?.['150x150'] ||
    '/src/assets/images/album_synth_night_1796586732654.jpg';

  return {
    externalId: `audius:${item.id}`,
    title: item.title,
    artist: item.user.name,
    album: 'Audius Release',
    artworkUrl: artwork,
    previewUrl: streamUrl,
    externalUrl: item.permalink ? `https://audius.co${item.permalink}` : 'https://audius.co',
    duration: Math.max(10, Math.round(item.duration || 180)),
    genre: item.genre || 'Electronic',
    source: 'audius',
    streamType: 'full_stream',
    releaseDate: item.release_date,
  };
}

export async function searchAudiusMusic(
  query: string,
  limit = 14
): Promise<NormalizedTrack[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const params = new URLSearchParams({
    query: trimmed,
    limit: String(Math.min(Math.max(limit, 1), 24)),
    app_name: AUDIUS_APP_NAME,
  });

  const res = await fetch(
    `${AUDIUS_DISCOVERY_BASE}/v1/tracks/search?${params.toString()}`,
    { headers: { Accept: 'application/json' } }
  );
  if (!res.ok) {
    throw new Error(`Audius search returned status ${res.status}`);
  }
  const json = (await res.json()) as { data?: AudiusTrackRaw[] };
  return (json.data || [])
    .map(mapAudiusTrack)
    .filter((t): t is NormalizedTrack => t !== null);
}

export async function searchItunesMusic(
  query: string,
  attribute?: 'songTerm' | 'artistTerm' | 'albumTerm',
  limit = 16
): Promise<NormalizedTrack[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const params = new URLSearchParams({
    term: trimmed,
    media: 'music',
    entity: 'song',
    limit: String(Math.min(Math.max(limit, 1), 36)),
    country: 'US',
  });
  if (attribute) {
    params.set('attribute', attribute);
  }

  const response = await fetch(`https://itunes.apple.com/search?${params.toString()}`, {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`Music catalog search returned status ${response.status}`);
  }

  const data = (await response.json()) as { results?: ItunesTrackRaw[] };
  return (data.results || [])
    .map(mapItunesTrack)
    .filter((t): t is NormalizedTrack => t !== null);
}

export async function searchCatalogMusic(
  query: string,
  attribute?: 'songTerm' | 'artistTerm' | 'albumTerm',
  limit = 24
): Promise<NormalizedTrack[]> {
  const [audiusResult, itunesResult] = await Promise.allSettled([
    searchAudiusMusic(query, Math.ceil(limit / 2)),
    searchItunesMusic(query, attribute, Math.ceil(limit / 2)),
  ]);

  const audiusTracks = audiusResult.status === 'fulfilled' ? audiusResult.value : [];
  const itunesTracks = itunesResult.status === 'fulfilled' ? itunesResult.value : [];

  // Prioritize full-length legal Audius streams first so up to 3-minute playback works immediately,
  // while keeping official iTunes 30s catalog previews clearly labeled.
  if (audiusTracks.length === 0 && itunesTracks.length === 0) {
    if (audiusResult.status === 'rejected' && itunesResult.status === 'rejected') {
      throw new Error('Unable to reach music catalog providers.');
    }
    return [];
  }

  return [...audiusTracks, ...itunesTracks].slice(0, limit);
}

export async function fetchTrendingMusic(): Promise<NormalizedTrack[]> {
  const [audiusTrending, itunesTrending] = await Promise.allSettled([
    (async () => {
      const res = await fetch(
        `${AUDIUS_DISCOVERY_BASE}/v1/tracks/trending?limit=12&app_name=${AUDIUS_APP_NAME}`,
        { headers: { Accept: 'application/json' } }
      );
      if (!res.ok) throw new Error(`Audius trending status ${res.status}`);
      const json = (await res.json()) as { data?: AudiusTrackRaw[] };
      return (json.data || [])
        .map(mapAudiusTrack)
        .filter((t): t is NormalizedTrack => t !== null);
    })(),
    (async () => {
      const rssRes = await fetch(
        'https://itunes.apple.com/us/rss/topsongs/limit=8/json',
        { headers: { Accept: 'application/json' } }
      );
      if (!rssRes.ok) return [];
      const rssJson = (await rssRes.json()) as {
        feed?: {
          entry?: Array<{ id?: { attributes?: { 'im:id'?: string } } }>;
        };
      };
      const ids = (rssJson.feed?.entry || [])
        .map((e) => e.id?.attributes?.['im:id'])
        .filter((id): id is string => Boolean(id))
        .slice(0, 8);
      if (ids.length === 0) return [];
      const lookupRes = await fetch(
        `https://itunes.apple.com/lookup?id=${ids.join(',')}&entity=song`,
        { headers: { Accept: 'application/json' } }
      );
      if (!lookupRes.ok) return [];
      const lookupData = (await lookupRes.json()) as { results?: ItunesTrackRaw[] };
      return (lookupData.results || [])
        .map(mapItunesTrack)
        .filter((t): t is NormalizedTrack => t !== null);
    })(),
  ]);

  const fullStreamTracks =
    audiusTrending.status === 'fulfilled' ? audiusTrending.value : [];
  const previewTracks =
    itunesTrending.status === 'fulfilled' ? itunesTrending.value : [];

  return [...fullStreamTracks, ...previewTracks].slice(0, 16);
}
