import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { favoritesStore } from '../../lib/favorites'
import { ToastProvider } from '../Toast/ToastProvider'
import { CatCard } from './CatCard'

function renderCard(id = 'cat-1') {
  const user = userEvent.setup()
  render(
    <ToastProvider>
      <CatCard cat={{ id, tags: ['sleepy'] }} />
    </ToastProvider>,
  )
  return user
}

/** jsdom doesn't decode images: pretend the photo arrived with this size. */
function loadPhoto(width: number, height: number) {
  const photo = screen.getByRole('img', { name: 'Cat: sleepy' })
  Object.defineProperty(photo, 'naturalWidth', { value: width })
  Object.defineProperty(photo, 'naturalHeight', { value: height })
  fireEvent.load(photo)
  return photo
}

describe('CatCard', () => {
  it('likes and un-likes a cat with the heart button', async () => {
    const user = renderCard()
    const like = screen.getByRole('button', { name: 'Like' })

    expect(like).toHaveAttribute('aria-pressed', 'false')

    await user.click(like)
    expect(like).toHaveAttribute('aria-pressed', 'true')
    expect(favoritesStore.has('cat-1')).toBe(true)

    await user.click(like)
    expect(like).toHaveAttribute('aria-pressed', 'false')
    expect(favoritesStore.has('cat-1')).toBe(false)
  })

  it('likes a cat on double-tap, and a second double-tap keeps the like', async () => {
    const user = renderCard()
    const photo = loadPhoto(800, 600)

    await user.dblClick(photo)
    await user.dblClick(photo)

    expect(screen.getByRole('button', { name: 'Like' })).toHaveAttribute('aria-pressed', 'true')
    expect(favoritesStore.getAll()).toEqual([expect.objectContaining({ id: 'cat-1', ratio: 800 / 600 })])
  })

  it('gives a portrait photo a portrait box', () => {
    renderCard('portrait')
    const photo = loadPhoto(600, 750) // 4:5

    expect(photo.parentElement).toHaveStyle({ aspectRatio: String(600 / 750) })
    expect(photo.parentElement?.querySelectorAll('img')).toHaveLength(1) // no blurred copy needed
  })

  it('shows a very tall photo whole, over a blurred copy', () => {
    renderCard('tall')
    const photo = loadPhoto(540, 1200) // phone screenshot

    expect(photo.parentElement).toHaveStyle({ aspectRatio: String(4 / 5) })
    expect(photo.parentElement?.querySelectorAll('img')).toHaveLength(2)
  })
})
