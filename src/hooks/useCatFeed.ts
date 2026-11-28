import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo } from 'react'
import { fetchCatCount, fetchCatsPage } from '../api/cataas'
import { range, shuffle, uniqueById } from '../lib/collections'

export const PAGE_SIZE = 10

const feedKeys = {
  all: ['cats'] as const,
  plan: ['cats', 'plan'] as const,
  pages: (pageOrder: readonly number[] | undefined) => ['cats', 'pages', pageOrder] as const,
}

/**
 * An endless, repeat-free cat feed.
 *
 * Instead of asking the random endpoint over and over (which repeats cats
 * sooner or later), we read the whole catalogue page by page, in an order
 * shuffled once per visit. Every cat shows up exactly once until the catalogue
 * runs out, and each batch costs a single request.
 */
export function useCatFeed() {
  const queryClient = useQueryClient()

  const plan = useQuery({
    queryKey: feedKeys.plan,
    queryFn: async ({ signal }) => {
      const count = await fetchCatCount(signal)
      return { count, pageOrder: shuffle(range(Math.ceil(count / PAGE_SIZE))) }
    },
    staleTime: Infinity,
  })
  const pageOrder = plan.data?.pageOrder

  const feed = useInfiniteQuery({
    queryKey: feedKeys.pages(pageOrder),
    queryFn: async ({ pageParam, signal }) => {
      const page = pageOrder![pageParam]
      const cats = await fetchCatsPage({ skip: page * PAGE_SIZE, limit: PAGE_SIZE, signal })
      // Neighbours in the catalogue are sorted by id; mix them up as well.
      return shuffle(cats)
    },
    initialPageParam: 0,
    getNextPageParam: (_lastPage, _allPages, lastPageParam) =>
      pageOrder && lastPageParam + 1 < pageOrder.length ? lastPageParam + 1 : undefined,
    enabled: pageOrder !== undefined,
    staleTime: Infinity,
  })

  // Safety net: if someone uploads a cat mid-session, pages shift by one and a
  // cat could appear on two pages. Never show it twice.
  const cats = useMemo(() => uniqueById(feed.data?.pages.flat() ?? []), [feed.data])

  const { refetch: refetchPlan } = plan
  const { refetch: refetchFeed, fetchNextPage } = feed
  const planFailed = plan.isError

  const retry = useCallback(() => {
    void (planFailed ? refetchPlan() : refetchFeed())
  }, [planFailed, refetchPlan, refetchFeed])

  const loadMore = useCallback(() => {
    void fetchNextPage()
  }, [fetchNextPage])

  const startOver = useCallback(() => {
    void queryClient.resetQueries({ queryKey: feedKeys.all })
  }, [queryClient])

  const hasData = cats.length > 0

  return {
    cats,
    total: plan.data?.count,
    isLoading: !hasData && (plan.isPending || feed.isPending) && !plan.isError,
    /** Nothing to show because the very first requests failed. */
    isError: !hasData && (plan.isError || feed.isError),
    /** Cats are on screen, but the next batch failed. */
    isLoadMoreError: hasData && feed.isFetchNextPageError,
    hasNextPage: feed.hasNextPage,
    isFetchingNextPage: feed.isFetchingNextPage,
    loadMore,
    retry,
    startOver,
  }
}
