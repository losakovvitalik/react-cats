import { vi } from 'vitest'

/**
 * Stubs `fetch` with an in-memory cataas.com that has `total` cats,
 * named cat-000, cat-001, … and answering /api/count and /api/cats.
 */
export function stubCataas(total: number) {
  const catalogue = Array.from({ length: total }, (_, i) => ({
    id: `cat-${String(i).padStart(3, '0')}`,
    tags: ['cute', ' Cute ', ''],
  }))

  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = new URL(String(input))
    if (url.pathname === '/api/count') {
      return Response.json({ count: total })
    }
    if (url.pathname === '/api/cats') {
      const skip = Number(url.searchParams.get('skip'))
      const limit = Number(url.searchParams.get('limit'))
      return Response.json(catalogue.slice(skip, skip + limit))
    }
    return new Response('not found', { status: 404 })
  })

  vi.stubGlobal('fetch', fetchMock)
  return { catalogue, fetchMock }
}
