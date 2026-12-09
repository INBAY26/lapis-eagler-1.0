import type { LibraryMod } from '../types';

const API = 'https://api.modrinth.com/v2/search';

export type ModSort = 'relevance' | 'downloads' | 'follows' | 'newest' | 'updated';

export interface ModrinthHit {
  project_id: string;
  slug: string;
  title: string;
  description: string;
  author: string;
  categories: string[];
  downloads: number;
  icon_url: string | null;
  color?: number;
  client_side?: string;
  date_modified?: string;
}

export interface ModrinthSearchResponse {
  hits: ModrinthHit[];
  total_hits: number;
}

export interface ModrinthSearchOptions {
  query: string;
  gameVersion: string;
  loader: string;
  sort: ModSort;
  limit: number;
  offset?: number;
  signal?: AbortSignal;
}

export async function searchModrinth({
  query,
  gameVersion,
  loader,
  sort,
  limit,
  offset = 0,
  signal,
}: ModrinthSearchOptions): Promise<ModrinthSearchResponse> {
  const facets: string[][] = [['project_type:mod']];
  if (gameVersion !== 'any') facets.push([`versions:${gameVersion}`]);
  if (loader !== 'any') facets.push([`categories:${loader}`]);

  const params = new URLSearchParams({
    query,
    index: sort,
    limit: String(limit),
    offset: String(offset),
    facets: JSON.stringify(facets),
  });

  const response = await fetch(`${API}?${params.toString()}`, {
    signal,
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`Modrinth request failed (${response.status})`);
  }

  return (await response.json()) as ModrinthSearchResponse;
}

export function hitToLibrary(hit: ModrinthHit): LibraryMod {
  return {
    projectId: hit.project_id,
    slug: hit.slug,
    title: hit.title,
    author: hit.author,
    description: hit.description,
    iconUrl: hit.icon_url,
    downloads: hit.downloads,
    categories: hit.categories,
    enabled: true,
    addedAt: Date.now(),
  };
}
