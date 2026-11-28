import { describe, expect, it } from 'vitest'
import { favoritesStore } from './favorites'

const KEY = 'react-cats:favorites'
const cat = (id: string) => ({ id, tags: ['cute'] })
const stored = () => JSON.parse(localStorage.getItem(KEY) ?? 'null')

describe('favoritesStore', () => {
  it('adds cats newest first and saves them to localStorage', () => {
    favoritesStore.add(cat('a'))
    favoritesStore.add(cat('b'), 0.75)

    expect(favoritesStore.getAll().map((c) => c.id)).toEqual(['b', 'a'])
    expect(stored()).toEqual([
      expect.objectContaining({ id: 'b', tags: ['cute'], ratio: 0.75 }),
      expect.objectContaining({ id: 'a', tags: ['cute'] }),
    ])
  })

  it('never stores the same cat twice', () => {
    favoritesStore.add(cat('a'))
    favoritesStore.add(cat('a'))
    expect(favoritesStore.getAll()).toHaveLength(1)
  })

  it('toggles a cat on and off', () => {
    favoritesStore.toggle(cat('a'))
    expect(favoritesStore.has('a')).toBe(true)

    favoritesStore.toggle(cat('a'))
    expect(favoritesStore.has('a')).toBe(false)
    expect(stored()).toEqual([])
  })

  it('survives a reload of the page', () => {
    favoritesStore.add(cat('a'))
    favoritesStore.reload() // as if the page had been opened again

    expect(favoritesStore.has('a')).toBe(true)
  })

  it('ignores corrupted or foreign data in storage', () => {
    localStorage.setItem(KEY, '{not json')
    favoritesStore.reload()
    expect(favoritesStore.getAll()).toEqual([])

    localStorage.setItem(KEY, JSON.stringify([{ id: 'ok', tags: [], likedAt: 1 }, { id: 42 }, 'junk']))
    favoritesStore.reload()
    expect(favoritesStore.getAll().map((c) => c.id)).toEqual(['ok'])
  })
})
