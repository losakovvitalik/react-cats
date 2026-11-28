import { useWindowVirtualizer } from '@tanstack/react-virtual'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useCatFeed } from '../../hooks/useCatFeed'
import { showTag } from '../../lib/location'
import { CatCard, CatCardSkeleton } from '../CatCard/CatCard'
import styles from './CatFeed.module.css'

/** A first guess; every row is measured once it renders. */
const ESTIMATED_ROW_HEIGHT = 540
const GAP = 24
/** Start loading the next batch this many cards before the end. */
const PREFETCH_DISTANCE = 4

/** All cats, or only those with `tag`. Remount it (`key`) when the tag changes. */
export function CatFeed({ tag = null }: { tag?: string | null }) {
  const {
    cats,
    total,
    isLoading,
    isError,
    isLoadMoreError,
    hasNextPage,
    isFetchingNextPage,
    loadMore,
    retry,
    startOver,
  } = useCatFeed(tag)

  const listRef = useRef<HTMLDivElement>(null)
  const [scrollMargin, setScrollMargin] = useState(0)

  useLayoutEffect(() => {
    setScrollMargin(listRef.current?.offsetTop ?? 0)
  }, [isLoading])

  // While more cats exist, the last row is a skeleton (or a retry button).
  const rowCount = cats.length + (hasNextPage ? 1 : 0)

  // Only the cards near the viewport are in the DOM, however long the feed gets.
  // oxlint-disable-next-line react/incompatible-library -- the app doesn't use React Compiler
  const virtualizer = useWindowVirtualizer({
    count: rowCount,
    estimateSize: () => ESTIMATED_ROW_HEIGHT,
    getItemKey: (index) => cats[index]?.id ?? 'next-page',
    overscan: 3,
    gap: GAP,
    scrollMargin,
  })

  const rows = virtualizer.getVirtualItems()
  const lastRenderedIndex = rows.at(-1)?.index ?? -1

  useEffect(() => {
    if (
      hasNextPage &&
      !isFetchingNextPage &&
      !isLoadMoreError &&
      lastRenderedIndex >= cats.length - PREFETCH_DISTANCE
    ) {
      loadMore()
    }
  }, [hasNextPage, isFetchingNextPage, isLoadMoreError, lastRenderedIndex, cats.length, loadMore])

  if (isLoading) {
    return (
      <div className={styles.static} aria-busy="true" aria-label="Loading cats">
        <CatCardSkeleton />
        <CatCardSkeleton />
      </div>
    )
  }

  if (isError) {
    return (
      <div className={styles.notice} role="alert">
        <p>Couldn’t reach cataas.com. The cats are probably napping.</p>
        <button type="button" className={styles.action} onClick={retry}>
          Try again
        </button>
      </div>
    )
  }

  const handleStartOver = () => {
    window.scrollTo({ top: 0 })
    startOver()
  }

  return (
    <>
      <div ref={listRef} className={styles.list} style={{ height: virtualizer.getTotalSize() }}>
        {rows.map((row) => {
          const cat = cats[row.index]
          return (
            <div
              key={row.key}
              ref={virtualizer.measureElement}
              data-index={row.index}
              className={styles.row}
              style={{ transform: `translateY(${row.start - scrollMargin}px)` }}
            >
              {cat ? (
                <CatCard cat={cat} />
              ) : isLoadMoreError ? (
                <div className={styles.notice} role="alert">
                  <p>The next cats didn’t load.</p>
                  <button type="button" className={styles.action} onClick={loadMore}>
                    Try again
                  </button>
                </div>
              ) : (
                <CatCardSkeleton />
              )}
            </div>
          )
        })}
      </div>

      {!hasNextPage && tag === null && (
        <div className={styles.notice}>
          <p>That’s all {total ?? cats.length} cats. You’ve seen every single one 🐾</p>
          <button type="button" className={styles.action} onClick={handleStartOver}>
            Shuffle and start over
          </button>
        </div>
      )}

      {!hasNextPage && tag !== null && (
        <div className={styles.notice}>
          <p>
            {cats.length === 0
              ? `No cats are tagged “${tag}”.`
              : `That’s all ${cats.length} ${cats.length === 1 ? 'cat' : 'cats'} tagged “${tag}” 🐾`}
          </p>
          <button type="button" className={styles.action} onClick={() => showTag(null)}>
            Show all cats
          </button>
        </div>
      )}
    </>
  )
}
