const YOUTUBE_ID_PATTERN = /^[a-zA-Z0-9_-]{6,20}$/;
const VIMEO_ID_PATTERN = /^\d+$/;

export const getVideoEmbedUrl = (rawUrl: string): string | null => {
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.toLowerCase();

    if (host === 'www.youtube.com' || host === 'youtube.com' || host === 'm.youtube.com') {
      const watchId = url.searchParams.get('v');
      if (watchId && YOUTUBE_ID_PATTERN.test(watchId)) {
        return `https://www.youtube.com/embed/${watchId}`;
      }

      const segments = url.pathname.split('/').filter(Boolean);
      if ((segments[0] === 'shorts' || segments[0] === 'embed') && segments[1] && YOUTUBE_ID_PATTERN.test(segments[1])) {
        return `https://www.youtube.com/embed/${segments[1]}`;
      }
    }

    if (host === 'youtu.be') {
      const shortId = url.pathname.replace(/^\/+/, '').split('/')[0];
      if (shortId && YOUTUBE_ID_PATTERN.test(shortId)) {
        return `https://www.youtube.com/embed/${shortId}`;
      }
    }

    if (host === 'vimeo.com' || host === 'www.vimeo.com') {
      const vimeoId = url.pathname.replace(/^\/+/, '').split('/')[0];
      if (vimeoId && VIMEO_ID_PATTERN.test(vimeoId)) {
        return `https://player.vimeo.com/video/${vimeoId}`;
      }
    }

    if (host === 'player.vimeo.com') {
      const segments = url.pathname.split('/').filter(Boolean);
      if (segments[0] === 'video' && segments[1] && VIMEO_ID_PATTERN.test(segments[1])) {
        return `https://player.vimeo.com/video/${segments[1]}`;
      }
    }

    return null;
  } catch {
    return null;
  }
};
