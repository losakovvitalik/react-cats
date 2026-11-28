import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo } from 'react'
import { fetchCatCount, fetchCatsPage } from '../api/cataas'
import { range, shuffle, uniqueById } from '../lib/collections'

export const PAGE_SIZE = 10
/** Tag feeds load in the biggest pages the API allows: most tags fit in one. */
export const TAG_PAGE_SIZE = 100

const feedKeys = {
  all: ['cats'] as const,
  plan: ['cats', 'plan'] as const,
  pages: (pageOrder: readonly number[] | undefined) => ['cats', 'pages', pageOrder] as const,
  tag: (tag: string) => ['cats', 'tag', tag] as const,
}

/**
 * An endless, repeat-free cat feed: all cats, or only those with `tag`.
 *
 * All cats: instead of asking the random endpoint over and over (which repeats
 * cats sooner or later), we read the whole catalogue page by page, in an order
 * shuffled once per visit. Every cat shows up exactly once until the catalogue
 * runs out, and each batch costs a single request.
 *
 * One tag: the API can't count a tag's cats in advance, so its pages are read
 * in order, 100 at a time, each shuffled. Most tags (fluffy, funny, sleepy…)
 * have under 100 cats and arrive fully shuffled in a single request.
 */
export function useCatFeed(tag: string | null = null) {
  const queryClient = useQueryClient()
  const allCats = tag === null

  const plan = useQuery({
    queryKey: feedKeys.plan,
    queryFn: async ({ signal }) => {
      const count = await fetchCatCount(signal)
      return { count, pageOrder: shuffle(range(Math.ceil(count / PAGE_SIZE))) }
    },
    staleTime: Infinity,
    enabled: allCats,
  })
  const pageOrder = plan.data?.pageOrder

  const feed = useInfiniteQuery({
    queryKey: allCats ? feedKeys.pages(pageOrder) : feedKeys.tag(tag),
    queryFn: async ({ pageParam, signal }) => {
      const cats = allCats
        ? await fetchCatsPage({ skip: pageOrder![pageParam] * PAGE_SIZE, limit: PAGE_SIZE, signal })
        : await fetchCatsPage({ skip: pageParam * TAG_PAGE_SIZE, limit: TAG_PAGE_SIZE, tag, signal })
      // Neighbours in the catalogue are sorted by id; mix them up as well.
      return shuffle(cats)
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage, _allPages, lastPageParam) => {
      if (!allCats) return lastPage.length < TAG_PAGE_SIZE ? undefined : lastPageParam + 1
      return pageOrder && lastPageParam + 1 < pageOrder.length ? lastPageParam + 1 : undefined
    },
    enabled: !allCats || pageOrder !== undefined,
    staleTime: Infinity,
  })

  // Safety net: if someone uploads a cat mid-session, pages shift by one and a
  // cat could appear on two pages. Never show it twice.
  const cats = useMemo(() => uniqueById(feed.data?.pages.flat() ?? []), [feed.data])

  const { refetch: refetchPlan } = plan
  const { refetch: refetchFeed, fetchNextPage } = feed
  const planFailed = allCats && plan.isError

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
  const waiting = allCats ? (plan.isPending || feed.isPending) && !plan.isError : feed.isPending

  return {
    cats,
    /** How many cats the feed has in all, once that is known. */
    total: allCats ? plan.data?.count : feed.hasNextPage || feed.isPending ? undefined : cats.length,
    isLoading: !hasData && waiting,
    /** Nothing to show because the very first requests failed. */
    isError: !hasData && (planFailed || feed.isError),
    /** Cats are on screen, but the next batch failed. */
    isLoadMoreError: hasData && feed.isFetchNextPageError,
    hasNextPage: feed.hasNextPage,
    isFetchingNextPage: feed.isFetchingNextPage,
    loadMore,
    retry,
    startOver,
  }
}
