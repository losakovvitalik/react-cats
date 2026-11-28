import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'
import { favoritesStore } from '../lib/favorites'

// jsdom has no layout engine and no ResizeObserver; the virtualizer needs one.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal('ResizeObserver', ResizeObserverStub)

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.stubGlobal('ResizeObserver', ResizeObserverStub)
  vi.useRealTimers()
  localStorage.clear()
  favoritesStore.reload()
  window.history.replaceState(null, '', '/')
})
