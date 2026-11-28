import { useCallback, useRef, useSyncExternalStore } from 'react'
import { navigate, subscribeToLocation } from '../lib/location'

/**
 * A boolean kept in the URL hash (`#favorites`). Opening adds a history entry,
 * so the phone's back gesture closes the view instead of leaving the site.
 */
export function useHashFlag(name: string) {
  const hash = `#${name}`
  const isOn = useSyncExternalStore(
    subscribeToLocation,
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
      navigate(pathname + search, { replace: true })
    }
  }, [hash])

  return [isOn, open, close] as const
}
