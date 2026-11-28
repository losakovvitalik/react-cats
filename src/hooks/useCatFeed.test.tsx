import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { stubCataas } from '../test/fakeCataas'
import { PAGE_SIZE, TAG_PAGE_SIZE, useCatFeed } from './useCatFeed'

function renderFeed(tag: string | null = null) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return renderHook(() => useCatFeed(tag), { wrapper })
}

/** Every third cat is fluffy; the rest are just cute. */
const fluffyEveryThird = (i: number) => (i % 3 === 0 ? ['cute', 'Fluffy'] : ['cute'])

describe('useCatFeed for one tag', () => {
  it('shows only cats with the tag, each once, in one request when they fit', async () => {
    const { catalogue, fetchMock } = stubCataas(90, fluffyEveryThird)
    const fluffyIds = catalogue.filter((_, i) => i % 3 === 0).map((cat) => cat.id)
    const { result } = renderFeed('fluffy')

    await waitFor(() => expect(result.current.cats.length).toBeGreaterThan(0))

    expect(result.current.hasNextPage).toBe(false)
    expect([...result.current.cats.map((cat) => cat.id)].sort()).toEqual(fluffyIds)
    expect(result.current.total).toBe(30)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(String(fetchMock.mock.calls[0][0])).toBe(
      `https://cataas.com/api/cats?skip=0&limit=${TAG_PAGE_SIZE}&tags=fluffy`,
    )
  })

  it('pages through a big tag 100 cats at a time until it runs out', async () => {
    const { fetchMock } = stubCataas(250, () => ['cute'])
    const { result } = renderFeed('cute')

    await waitFor(() => expect(result.current.cats).toHaveLength(100))
    expect(result.current.total).toBeUndefined() // unknown until the last page

    while (result.current.hasNextPage) {
      const before = result.current.cats.length
      act(() => result.current.loadMore())
      await waitFor(() => expect(result.current.cats.length).toBeGreaterThan(before))
    }

    expect(new Set(result.current.cats.map((cat) => cat.id)).size).toBe(250)
    expect(result.current.total).toBe(250)
    expect(fetchMock).toHaveBeenCalledTimes(3) // 100 + 100 + 50, no count request
  })

  it('reports an empty tag as finished, not as loading', async () => {
    stubCataas(10)
    const { result } = renderFeed('nonexistent')

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.cats).toEqual([])
    expect(result.current.hasNextPage).toBe(false)
    expect(result.current.isError).toBe(false)
  })
})

describe('useCatFeed', () => {
  it('shows every cat exactly once, then reports the end', async () => {
    const total = 47 // 5 pages, the last one partial
    const { catalogue, fetchMock } = stubCataas(total)
    const { result } = renderFeed()

    // The first page is random, so it may be the short last one.
    await waitFor(() => expect(result.current.cats.length).toBeGreaterThan(0))
    expect(result.current.cats.length).toBeLessThanOrEqual(PAGE_SIZE)

    while (result.current.hasNextPage) {
      const before = result.current.cats.length
      act(() => result.current.loadMore())
      await waitFor(() => expect(result.current.cats.length).toBeGreaterThan(before))
    }

    const ids = result.current.cats.map((cat) => cat.id)
    expect(new Set(ids).size).toBe(total)
    expect([...ids].sort()).toEqual(catalogue.map((cat) => cat.id))
    expect(result.current.total).toBe(total)
    // 1 count request + 5 page requests: one request per batch, not per cat.
    expect(fetchMock).toHaveBeenCalledTimes(6)
  })

  it('cleans up tags coming from the API', async () => {
    stubCataas(3)
    const { result } = renderFeed()

    await waitFor(() => expect(result.current.cats).toHaveLength(3))
    expect(result.current.cats[0].tags).toEqual(['cute'])
  })
})
