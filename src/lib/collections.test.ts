import { describe, expect, it } from 'vitest'
import { range, shuffle, uniqueById } from './collections'

describe('shuffle', () => {
  it('returns a permutation and leaves the input untouched', () => {
    const input = range(50)
    const result = shuffle(input)

    expect(input).toEqual(range(50))
    expect(result).toHaveLength(50)
    expect([...result].sort((a, b) => a - b)).toEqual(input)
  })

  it('uses the random source it is given', () => {
    // Always picking j = 0 rotates the array left by one.
    expect(shuffle([1, 2, 3, 4], () => 0)).toEqual([2, 3, 4, 1])
  })
})

describe('uniqueById', () => {
  it('keeps the first occurrence of each id, in order', () => {
    const items = [
      { id: 'a', n: 1 },
      { id: 'b', n: 2 },
      { id: 'a', n: 3 },
    ]
    expect(uniqueById(items)).toEqual([
      { id: 'a', n: 1 },
      { id: 'b', n: 2 },
    ])
  })
})
