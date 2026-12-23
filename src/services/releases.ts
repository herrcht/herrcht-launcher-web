export interface GitHubRelease {
  id: number;
  tag_name: string;
  name: string | null;
  body: string | null;
  html_url: string;
  published_at: string;
  prerelease: boolean;
  draft: boolean;
}

const REPO_MAP = {
  server: 'herrcht/herrcht-server',
  client: 'herrcht/herrcht-client',
} as const;

export type ReleaseTarget = keyof typeof REPO_MAP;

export async function fetchReleases(
  target: ReleaseTarget,
  limit = 4,
  signal?: AbortSignal
): Promise<GitHubRelease[]> {
  const repo = REPO_MAP[target];
  const url = `https://api.github.com/repos/${repo}/releases?per_page=${limit}`;
  const response = await fetch(url, {
    signal,
    headers: {
      Accept: 'application/vnd.github+json',
    },
  });

  if (!response.ok) {
    throw new Error(`GitHub API error (${response.status})`);
  }

  const data = (await response.json()) as GitHubRelease[];
  return data.filter((release) => !release.draft).slice(0, limit);
}

export function summarizeRelease(markdown: string | null | undefined): string {
  if (!markdown) return '';

  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}(#{1,6}|[-*+] |\d+\. )/gm, '')
    .replace(/[>*_~]/g, '')
    .replace(/\r/g, '')
    .replace(/\n{2,}/g, '\n')
    .trim()
    .slice(0, 260);
}