export const LICENCES: Record<string, { label: string; blurb: string; downloadable: boolean }> = {
  youtube_standard: {
    label: "Official YouTube embed",
    blurb: "Streamed through the official YouTube IFrame player. Download is not available.",
    downloadable: false,
  },
  itunes_preview: {
    label: "Official 30-second preview",
    blurb:
      "Licensed 30-second preview supplied by the Apple iTunes catalogue. Full track is not hosted and download is not available.",
    downloadable: false,
  },
  cc0: {
    label: "CC0 / Original release",
    blurb: "Released by NANDHA LISTERN Studio under CC0. Free to download and share.",
    downloadable: true,
  },
  public_domain: {
    label: "Public domain",
    blurb: "Public domain recording. Free to download.",
    downloadable: true,
  },
  artist_permitted: {
    label: "Artist permitted",
    blurb: "Uploaded by the artist with explicit download permission.",
    downloadable: true,
  },
};

export function licenceInfo(licence: string | null | undefined) {
  return LICENCES[licence ?? "youtube_standard"] ?? LICENCES.youtube_standard;
}

/** A track can only be downloaded when its licence allows it AND a permitted file exists. */
export function canDownload(song: {
  licence: string | null;
  downloadAllowed: boolean | null;
  audioUrl: string | null;
}): boolean {
  return Boolean(song.downloadAllowed) && Boolean(song.audioUrl) && licenceInfo(song.licence).downloadable;
}

/**
 * Honest quality label for a track. We never call a 30 second preview or a
 * YouTube stream "HD" or "lossless".
 */
export function qualityInfo(song: {
  youtubeId?: string | null;
  audioUrl?: string | null;
  previewUrl?: string | null;
  licence?: string | null;
}): { label: string; detail: string; tier: "full" | "preview" } {
  if (song.audioUrl) {
    const lossless = /\.(wav|flac|aiff?)$/i.test(song.audioUrl);
    return {
      label: lossless ? "Lossless file" : "Licensed file",
      detail: lossless ? "Uncompressed WAV hosted for this release" : "Hosted licensed audio",
      tier: "full",
    };
  }
  if (song.youtubeId) {
    return {
      label: "Full song · YouTube",
      detail: "Bitrate is managed by the official YouTube player",
      tier: "full",
    };
  }
  if (song.previewUrl) {
    return {
      label: "30s preview",
      detail: "Official licensed preview clip from the iTunes catalogue",
      tier: "preview",
    };
  }
  return { label: "No source", detail: "No authorised playback source is registered for this track", tier: "preview" };
}
