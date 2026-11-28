import { siTelegram, siVk } from 'simple-icons'
import { copyText } from '../../lib/clipboard'
import { useToast } from '../Toast/toastContext'
import styles from './ShareButtons.module.css'

const SHARE_TEXT = 'Look at this cat 🐈'

const LINK_ICON_PATH =
  'M6.188 8.719c.439-.439.926-.801 1.444-1.087 2.887-1.591 6.589-.745 8.445 2.069l-2.246 2.245c-.644-1.469-2.243-2.305-3.834-1.949-.599.134-1.168.433-1.633.898l-4.304 4.306c-1.307 1.307-1.307 3.433 0 4.74 1.307 1.307 3.433 1.307 4.74 0l1.327-1.327c1.207.479 2.501.67 3.779.575l-2.929 2.929c-2.511 2.511-6.582 2.511-9.093 0s-2.511-6.582 0-9.093l4.304-4.306zm6.836-6.836l-2.929 2.929c1.277-.096 2.572.096 3.779.574l1.326-1.326c1.307-1.307 3.433-1.307 4.74 0 1.307 1.307 1.307 3.433 0 4.74l-4.305 4.305c-1.311 1.311-3.44 1.3-4.74 0-.303-.303-.564-.68-.727-1.051l-2.246 2.245c.236.358.481.667.796.982.812.812 1.846 1.417 3.036 1.704 1.542.371 3.194.166 4.613-.617.518-.286 1.005-.648 1.444-1.087l4.304-4.305c2.512-2.511 2.512-6.582.001-9.093-2.511-2.51-6.581-2.51-9.092 0z'

const canShareNatively = () => typeof navigator !== 'undefined' && typeof navigator.share === 'function'

function Icon({ path }: { path: string }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
      <path d={path} fill="currentColor" />
    </svg>
  )
}

export function ShareButtons({ url }: { url: string }) {
  const showToast = useToast()
  const encodedUrl = encodeURIComponent(url)
  const encodedText = encodeURIComponent(SHARE_TEXT)

  const copyLink = async () => {
    try {
      await copyText(url)
      showToast('Link copied to clipboard!')
    } catch {
      showToast('Could not copy the link', 'error')
    }
  }

  const shareNatively = async () => {
    try {
      await navigator.share({ title: SHARE_TEXT, url })
    } catch (error) {
      // Closing the share sheet rejects with AbortError: not a failure.
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        showToast('Could not open the share sheet', 'error')
      }
    }
  }

  return (
    <div className={styles.buttons}>
      <a
        className={`${styles.button} ${styles.vk}`}
        href={`https://vk.com/share.php?url=${encodedUrl}&title=${encodedText}&image=${encodedUrl}&noparse=true`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on VK"
        title="Share on VK"
      >
        <Icon path={siVk.path} />
      </a>
      <a
        className={`${styles.button} ${styles.telegram}`}
        href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on Telegram"
        title="Share on Telegram"
      >
        <Icon path={siTelegram.path} />
      </a>
      <button
        type="button"
        className={`${styles.button} ${styles.neutral}`}
        onClick={copyLink}
        aria-label="Copy link"
        title="Copy link"
      >
        <Icon path={LINK_ICON_PATH} />
      </button>
      {canShareNatively() && (
        <button
          type="button"
          className={`${styles.button} ${styles.neutral}`}
          onClick={shareNatively}
          aria-label="Share…"
          title="Share…"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
            <path
              d="M12 15V3m0 0L7.5 7.5M12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      )}
    </div>
  )
}
