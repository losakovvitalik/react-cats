const API_ORIGIN = 'https://cataas.com'

export interface Cat {
  id: string
  tags: string[]
}

interface RawCat {
  id: string
  tags?: string[]
}

// Plain `fetch`, never XHR: iOS WebKit (Safari, the Telegram in-app browser)
// merges simultaneous identical XHR GETs into one response, which used to fill
// the whole feed with the same cat.
async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${API_ORIGIN}${path}`, { signal })
  if (!response.ok) {
    throw new Error(`cataas.com ${path} responded with ${response.status}`)
  }
  return (await response.json()) as T
}

export async function fetchCatCount(signal?: AbortSignal): Promise<number> {
  const { count } = await getJson<{ count: number }>('/api/count', signal)
  return count
}

interface PageRequest {
  skip: number
  /** At most 100: the API rejects bigger pages. */
  limit: number
  /** Only cats with this tag (case-insensitive). */
  tag?: string
  signal?: AbortSignal
}

/** One page of the catalogue. The order is stable, so pages never overlap. */
export async function fetchCatsPage({ skip, limit, tag, signal }: PageRequest): Promise<Cat[]> {
  const params = new URLSearchParams({ skip: String(skip), limit: String(limit) })
  if (tag) params.set('tags', tag)
  const cats = await getJson<RawCat[]>(`/api/cats?${params}`, signal)
  return cats.map(normalizeCat)
}

/** Drops empty tags and case-insensitive duplicates ("Cute" and "cute"). */
export function normalizeCat(raw: RawCat): Cat {
  const seen = new Set<string>()
  const tags: string[] = []
  for (const tag of raw.tags ?? []) {
    const trimmed = tag.trim()
    const key = trimmed.toLowerCase()
    if (trimmed && !seen.has(key)) {
      seen.add(key)
      tags.push(trimmed)
    }
  }
  return { id: raw.id, tags }
}

export const catImageUrl = (id: string) => `${API_ORIGIN}/cat/${encodeURIComponent(id)}`
