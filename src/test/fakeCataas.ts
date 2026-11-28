import { vi } from 'vitest'

const defaultTags = () => ['cute', ' Cute ', '']

/**
 * Stubs `fetch` with an in-memory cataas.com that has `total` cats, named
 * cat-000, cat-001, …, tagged by `tagsFor(index)`. Answers /api/count and
 * /api/cats (with skip, limit up to 100, and a case-insensitive `tags` filter).
 */
export function stubCataas(total: number, tagsFor: (index: number) => string[] = defaultTags) {
  const catalogue = Array.from({ length: total }, (_, i) => ({
    id: `cat-${String(i).padStart(3, '0')}`,
    tags: tagsFor(i),
  }))

  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = new URL(String(input))
    if (url.pathname === '/api/count') {
      // Like the real API, this ignores any tag filter.
      return Response.json({ count: total })
    }
    if (url.pathname === '/api/cats') {
      const skip = Number(url.searchParams.get('skip'))
      const limit = Number(url.searchParams.get('limit'))
      if (limit > 100) return Response.json({ error: 'limit too big' }, { status: 400 })
      const tag = url.searchParams.get('tags')?.toLowerCase()
      const matching = tag
        ? catalogue.filter((cat) => cat.tags.some((t) => t.trim().toLowerCase() === tag))
        : catalogue
      return Response.json(matching.slice(skip, skip + limit))
    }
    return new Response('not found', { status: 404 })
  })

  vi.stubGlobal('fetch', fetchMock)
  return { catalogue, fetchMock }
}
