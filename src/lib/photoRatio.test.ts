import { describe, expect, it } from 'vitest'
import { MAX_RATIO, MIN_RATIO, clampRatio, fillsBox } from './photoRatio'

describe('clampRatio', () => {
  it('keeps ordinary photos as they are', () => {
    expect(clampRatio(4 / 3)).toBe(4 / 3)
    expect(clampRatio(1)).toBe(1)
  })

  it('limits very tall and very wide photos', () => {
    expect(clampRatio(9 / 16)).toBe(MIN_RATIO)
    expect(clampRatio(3)).toBe(MAX_RATIO)
  })
})

describe('fillsBox', () => {
  it('fills the box when little or nothing is cropped', () => {
    expect(fillsBox(4 / 3)).toBe(true)
    expect(fillsBox(3 / 4)).toBe(true) // a usual phone portrait loses ~6%
  })

  it('shows the whole photo when cropping would cut too much', () => {
    expect(fillsBox(9 / 16)).toBe(false) // a phone screenshot, ~30% would be lost
    expect(fillsBox(3)).toBe(false) // a panorama
  })
})
