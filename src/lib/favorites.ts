import { useSyncExternalStore } from 'react'
import type { Cat } from '../api/cataas'

export interface FavoriteCat extends Cat {
  likedAt: number
  /** Natural width / height of the photo, if it was known when liked. */
  ratio?: number
}

const STORAGE_KEY = 'react-cats:favorites'
const NONE: FavoriteCat[] = []

function isFavoriteCat(value: unknown): value is FavoriteCat {
  if (typeof value !== 'object' || value === null) return false
  const cat = value as Record<string, unknown>
  return (
    typeof cat.id === 'string' &&
    Array.isArray(cat.tags) &&
    cat.tags.every((tag) => typeof tag === 'string') &&
    typeof cat.likedAt === 'number' &&
    (cat.ratio === undefined || typeof cat.ratio === 'number')
  )
}

function load(): FavoriteCat[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter(isFavoriteCat) : []
  } catch {
    // Corrupted JSON, or storage is blocked (private mode, some in-app browsers).
    return []
  }
}

let favorites: FavoriteCat[] | null = null
const listeners = new Set<() => void>()

const getSnapshot = (): FavoriteCat[] => (favorites ??= load())

function save(next: FavoriteCat[]) {
  favorites = next
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Storage is full or blocked: keep the likes for this visit at least.
  }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  // Another tab changed the favorites.
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      favorites = load()
      listener()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

const has = (id: string) => getSnapshot().some((cat) => cat.id === id)

/** Liked cats, kept in localStorage: they live in this browser only. */
export const favoritesStore = {
  getAll: getSnapshot,
  has,

  add(cat: Cat, ratio?: number) {
    if (has(cat.id)) return
    const favorite: FavoriteCat = { id: cat.id, tags: cat.tags, likedAt: Date.now() }
    if (ratio) favorite.ratio = ratio
    save([favorite, ...getSnapshot()])
  },

  remove(id: string) {
    save(getSnapshot().filter((cat) => cat.id !== id))
  },

  toggle(cat: Cat, ratio?: number) {
    if (has(cat.id)) favoritesStore.remove(cat.id)
    else favoritesStore.add(cat, ratio)
  },

  /** Forgets the in-memory copy and reads storage again. */
  reload() {
    favorites = null
    listeners.forEach((listener) => listener())
  },
}

/** All liked cats, newest first. */
export function useFavorites(): FavoriteCat[] {
  return useSyncExternalStore(subscribe, getSnapshot, () => NONE)
}

export function useIsFavorite(id: string): boolean {
  return useSyncExternalStore(
    subscribe,
    () => has(id),
    () => false,
  )
}
