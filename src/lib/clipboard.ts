/**
 * Copies text, preferring the async Clipboard API. Some embedded browsers
 * (in-app webviews) block it, so fall back to the legacy `execCommand('copy')`.
 * Unlike the old react-copy-to-clipboard, never falls back to `window.prompt`.
 */
export async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text)
    return
  } catch {
    // Blocked or unavailable: try the legacy way below.
  }

  const previousFocus = document.activeElement
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  // Pinned to the corner so focusing it never scrolls the page.
  textarea.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none'
  document.body.append(textarea)
  textarea.focus({ preventScroll: true })
  textarea.select()
  const copied = typeof document.execCommand === 'function' && document.execCommand('copy')
  textarea.remove()
  if (previousFocus instanceof HTMLElement) {
    previousFocus.focus({ preventScroll: true })
  }

  if (!copied) {
    throw new Error('Copying to the clipboard is not allowed here')
  }
}
