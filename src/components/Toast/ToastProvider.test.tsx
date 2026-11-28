import { act, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useToast } from './toastContext'
import { ToastProvider } from './ToastProvider'

function Trigger() {
  const showToast = useToast()
  return <button onClick={() => showToast('Copied!')}>copy</button>
}

describe('ToastProvider', () => {
  it('hides the toast after the duration', () => {
    vi.useFakeTimers()
    render(
      <ToastProvider duration={2500}>
        <Trigger />
      </ToastProvider>,
    )

    act(() => screen.getByRole('button').click())
    expect(screen.getByRole('status')).toHaveTextContent('Copied!')

    act(() => vi.advanceTimersByTime(2500))
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  // Regression: the old version let the first click's timer hide the toast
  // shown by the second click.
  it('restarts the timer when a new toast arrives', () => {
    vi.useFakeTimers()
    render(
      <ToastProvider duration={2500}>
        <Trigger />
      </ToastProvider>,
    )

    act(() => screen.getByRole('button').click())
    act(() => vi.advanceTimersByTime(1800))
    act(() => screen.getByRole('button').click())

    act(() => vi.advanceTimersByTime(1000)) // the first timer would have fired by now
    expect(screen.getByRole('status')).toHaveTextContent('Copied!')

    act(() => vi.advanceTimersByTime(1500))
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })
})
