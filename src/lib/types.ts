export type Era = "90s" | "2000s" | "2010s" | "latest";

export type SongDTO = {
  id: number;
  title: string;
  movieName: string | null;
  albumTitle: string | null;
  albumId: number | null;
  singers: string | null;
  composer: string | null;
  musicDirectorId: number | null;
  year: number | null;
  era: string;
  youtubeId: string | null;
  durationSec: number | null;
  artworkUrl: string | null;
  licence: string;
  downloadAllowed: boolean;
  audioUrl: string | null;
  plays: number;
  isTrending: boolean;
  isLatest: boolean;
  isIndependent: boolean;
  source: string;
  previewUrl: string | null;
  genre: string;
  language: string;
  mood: string;
  hasLyrics: boolean;
};

export type ArtistDTO = {
  id: number;
  slug: string;
  name: string;
  kind: string;
  bio: string;
  imageUrl: string | null;
  eras: string[];
  isFeatured: boolean;
};

export type AlbumDTO = {
  id: number;
  slug: string;
  title: string;
  year: number | null;
  era: string;
  artworkUrl: string | null;
  musicDirectorId: number | null;
  musicDirectorName: string | null;
  musicDirectorSlug: string | null;
  description: string;
};

export type PlaylistDTO = {
  id: number;
  name: string;
  description: string;
  isPublic: boolean;
  songCount: number;
  covers: string[];
  ownerName?: string;
};

export type SessionUser = {
  id: number;
  email: string;
  name: string;
  role: string;
  avatarUrl: string | null;
  provider: string;
  emailVerified: boolean;
  personalize: boolean;
};

export type CollectionCard = {
  slug: string;
  title: string;
  subtitle: string;
  emoji: string;
  gradient: string;
  songCount: number;
};
