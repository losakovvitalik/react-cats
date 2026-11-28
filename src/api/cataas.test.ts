import { describe, expect, it, vi } from 'vitest'
import { stubCataas } from '../test/fakeCataas'
import { catImageUrl, fetchCatCount, fetchCatsPage, normalizeCat } from './cataas'

describe('normalizeCat', () => {
  it('drops empty tags and case-insensitive duplicates', () => {
    expect(normalizeCat({ id: 'x', tags: ['Cute', '', '  ', 'cute', ' sleepy '] })).toEqual({
      id: 'x',
      tags: ['Cute', 'sleepy'],
    })
  })

  it('copes with a missing tags field', () => {
    expect(normalizeCat({ id: 'x' })).toEqual({ id: 'x', tags: [] })
  })
})

describe('cataas client', () => {
  it('reads the catalogue size', async () => {
    stubCataas(42)
    await expect(fetchCatCount()).resolves.toBe(42)
  })

  it('requests a page with skip and limit', async () => {
    const { fetchMock } = stubCataas(30)
    const cats = await fetchCatsPage({ skip: 10, limit: 5 })

    expect(cats.map((cat) => cat.id)).toEqual(['cat-010', 'cat-011', 'cat-012', 'cat-013', 'cat-014'])
    expect(String(fetchMock.mock.calls[0][0])).toBe('https://cataas.com/api/cats?skip=10&limit=5')
  })

  it('throws on an HTTP error instead of returning garbage', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 503 })))
    await expect(fetchCatCount()).rejects.toThrow('503')
  })

  it('builds image URLs', () => {
    expect(catImageUrl('abc')).toBe('https://cataas.com/cat/abc')
  })
})
