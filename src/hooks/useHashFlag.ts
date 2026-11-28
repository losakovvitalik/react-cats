import { useCallback, useRef, useSyncExternalStore } from 'react'

const subscribe = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

/**
 * A boolean kept in the URL hash (`#favorites`). Opening adds a history entry,
 * so the phone's back gesture closes the view instead of leaving the site.
 */
export function useHashFlag(name: string) {
  const hash = `#${name}`
  const isOn = useSyncExternalStore(
    subscribe,
    () => window.location.hash === hash,
    () => false,
  )
  const openedHere = useRef(false)

  const open = useCallback(() => {
    if (window.location.hash === hash) return
    openedHere.current = true
    window.location.hash = name
  }, [hash, name])

  const close = useCallback(() => {
    if (window.location.hash !== hash) return
    if (openedHere.current) {
      // Step back over the entry `open` added.
      openedHere.current = false
      window.history.back()
    } else {
      // The page was opened with the hash already in the URL: just drop it.
      const { pathname, search } = window.location
      window.history.replaceState(window.history.state, '', pathname + search)
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    }
  }, [hash])

  return [isOn, open, close] as const
}
