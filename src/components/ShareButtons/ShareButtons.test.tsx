import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '../Toast/ToastProvider'
import { ShareButtons } from './ShareButtons'

const URL_TO_SHARE = 'https://cataas.com/cat/abc'

function renderButtons() {
  const user = userEvent.setup()
  render(
    <ToastProvider>
      <ShareButtons url={URL_TO_SHARE} />
    </ToastProvider>,
  )
  return user
}

describe('ShareButtons', () => {
  it('builds VK and Telegram share links', () => {
    renderButtons()
    const encoded = encodeURIComponent(URL_TO_SHARE)

    expect(screen.getByRole('link', { name: 'Share on VK' })).toHaveAttribute(
      'href',
      expect.stringContaining(`vk.com/share.php?url=${encoded}`),
    )
    expect(screen.getByRole('link', { name: 'Share on Telegram' })).toHaveAttribute(
      'href',
      expect.stringContaining(`t.me/share/url?url=${encoded}`),
    )
  })

  it('copies the link and says so', async () => {
    const user = renderButtons()
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()

    await user.click(screen.getByRole('button', { name: 'Copy link' }))

    expect(writeText).toHaveBeenCalledWith(URL_TO_SHARE)
    expect(screen.getByRole('status')).toHaveTextContent('Link copied to clipboard!')
  })

  it('falls back to execCommand when the Clipboard API is blocked', async () => {
    const user = renderButtons()
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'))
    const execCommand = vi.fn(() => true)
    document.execCommand = execCommand

    await user.click(screen.getByRole('button', { name: 'Copy link' }))

    expect(execCommand).toHaveBeenCalledWith('copy')
    expect(screen.getByRole('status')).toHaveTextContent('Link copied to clipboard!')
  })

  it('admits when copying fails', async () => {
    const user = renderButtons()
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'))
    document.execCommand = vi.fn(() => false)

    await user.click(screen.getByRole('button', { name: 'Copy link' }))

    expect(screen.getByRole('status')).toHaveTextContent('Could not copy the link')
  })
})
