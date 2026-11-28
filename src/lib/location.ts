import { useSyncExternalStore } from 'react'

// pushState/replaceState fire no event of their own; `navigate` sends this one.
const NAVIGATE_EVENT = 'react-cats:navigate'

/** Subscribes to every way the URL can change: links, back/forward, `navigate`. */
export function subscribeToLocation(onChange: () => void) {
  window.addEventListener('popstate', onChange)
  window.addEventListener('hashchange', onChange)
  window.addEventListener(NAVIGATE_EVENT, onChange)
  return () => {
    window.removeEventListener('popstate', onChange)
    window.removeEventListener('hashchange', onChange)
    window.removeEventListener(NAVIGATE_EVENT, onChange)
  }
}

export function navigate(url: string, { replace = false } = {}) {
  if (replace) window.history.replaceState(window.history.state, '', url)
  else window.history.pushState(null, '', url)
  window.dispatchEvent(new Event(NAVIGATE_EVENT))
}

const readTag = () => new URLSearchParams(window.location.search).get('tag')?.toLowerCase() || null

/** The tag the feed is filtered by (`?tag=fluffy`), or null for all cats. */
export function useActiveTag(): string | null {
  return useSyncExternalStore(subscribeToLocation, readTag, () => null)
}

/**
 * Shows the feed for one tag, or all cats for `null`. Adds a history entry,
 * so the back button returns to the previous feed. Closes the favorites panel
 * (its `#favorites` is dropped) and starts from the top.
 */
export function showTag(tag: string | null) {
  const url = new URL(window.location.href)
  if (tag) url.searchParams.set('tag', tag.toLowerCase())
  else url.searchParams.delete('tag')
  url.hash = ''
  navigate(url.pathname + url.search)
  window.scrollTo({ top: 0 })
}
