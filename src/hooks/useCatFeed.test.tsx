import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { stubCataas } from '../test/fakeCataas'
import { PAGE_SIZE, useCatFeed } from './useCatFeed'

function renderFeed() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return renderHook(() => useCatFeed(), { wrapper })
}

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
