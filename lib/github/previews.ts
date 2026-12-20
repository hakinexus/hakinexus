export interface RepoPreviewImages {
  light?: string;
  dark?: string;
}

/**
 * Verified live deployment screenshots stored locally under /public/previews.
 * Only populated for public repositories whose live URL returned HTTP 200.
 */
const VERIFIED_REPO_PREVIEWS: Record<string, RepoPreviewImages> = {
  fokus: {
    light: '/previews/fokus-light.png',
    dark: '/previews/fokus-dark.png',
  },
};

export function getRepoPreviewImages(slug: string): RepoPreviewImages | undefined {
  return VERIFIED_REPO_PREVIEWS[slug.toLowerCase()];
}

export function formatLiveHostname(url: string | undefined): string {
  if (!url) return '';
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}
