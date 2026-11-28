import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from './App'
import { ToastProvider } from './components/Toast/ToastProvider'
import { stubCataas } from './test/fakeCataas'

function renderApp() {
  stubCataas(15)
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const user = userEvent.setup()
  render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <App />
      </ToastProvider>
    </QueryClientProvider>,
  )
  return user
}

describe('favorites', () => {
  it('collects liked cats in the Favorites panel', async () => {
    const user = renderApp()

    const [firstLike] = await screen.findAllByRole('button', { name: 'Like' })
    await user.click(firstLike)
    expect(screen.getByRole('button', { name: /Favorites/ })).toHaveTextContent('Favorites1')

    await user.click(screen.getByRole('button', { name: /Favorites/ }))
    const panel = await screen.findByRole('dialog', { name: /Favorites/ })
    expect(window.location.hash).toBe('#favorites')
    expect(within(panel).getAllByRole('article')).toHaveLength(1)
    expect(panel).toHaveFocus() // no focus ring on a button for pointer users

    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(window.location.hash).toBe('')
  })

  it('moves focus in and back out for keyboard users', async () => {
    const user = renderApp()
    const favoritesButton = screen.getByRole('button', { name: /Favorites/ })

    favoritesButton.focus()
    await user.keyboard('{Enter}')
    await screen.findByRole('dialog')
    expect(screen.getByRole('button', { name: 'Close favorites' })).toHaveFocus()

    await user.keyboard('{Enter}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(favoritesButton).toHaveFocus()
  })

  it('keeps an un-liked cat in the open panel until it closes', async () => {
    const user = renderApp()

    const [firstLike] = await screen.findAllByRole('button', { name: 'Like' })
    await user.click(firstLike)
    await user.click(screen.getByRole('button', { name: /Favorites/ }))
    const panel = await screen.findByRole('dialog')

    await user.click(within(panel).getByRole('button', { name: 'Like' }))
    expect(within(panel).getAllByRole('article')).toHaveLength(1)
    expect(within(panel).getByRole('heading')).toHaveTextContent('Favorites 0')

    await user.click(within(panel).getByRole('button', { name: 'Close favorites' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('shows a hint when there are no favorites yet', async () => {
    const user = renderApp()

    await user.click(screen.getByRole('button', { name: /Favorites/ }))
    expect(await screen.findByText('No favorites yet')).toBeInTheDocument()
  })
})
