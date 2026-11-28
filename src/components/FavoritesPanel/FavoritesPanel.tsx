import { useEffect, useId, useRef, useState } from 'react'
import { useFavorites } from '../../lib/favorites'
import { CatCard } from '../CatCard/CatCard'
import { HeartIcon } from '../HeartIcon'
import styles from './FavoritesPanel.module.css'

interface Props {
  onClose: () => void
  /** Keyboard users land on the close button; everyone else on the panel itself. */
  focusCloseButton?: boolean
}

export function FavoritesPanel({ onClose, focusCloseButton = false }: Props) {
  const favorites = useFavorites()
  // Cats un-liked here stay on screen until the panel closes, so a slip of the
  // finger can be undone with one more tap.
  const [shown] = useState(favorites)
  const titleId = useId()
  const panel = useRef<HTMLDivElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  // Read once: focus moves only when the panel opens.
  const [initialFocusOnClose] = useState(focusCloseButton)

  useEffect(() => {
    const target = initialFocusOnClose ? closeButton.current : panel.current
    target?.focus({ preventScroll: true })
  }, [initialFocusOnClose])

  useEffect(() => {
    // Freeze the feed underneath; its scroll position stays where it was.
    const root = document.documentElement
    const previousOverflow = root.style.overflow
    root.style.overflow = 'hidden'

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      root.style.overflow = previousOverflow
    }
  }, [onClose])

  return (
    <div
      ref={panel}
      tabIndex={-1}
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div className={styles.column}>
        <header className={styles.bar}>
          <h2 id={titleId} className={styles.title}>
            Favorites <span className={styles.count}>{favorites.length}</span>
          </h2>
          <button
            ref={closeButton}
            type="button"
            className={styles.close}
            onClick={onClose}
            aria-label="Close favorites"
          >
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
              <path
                d="M6 6l12 12M18 6L6 18"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </header>

        {shown.length === 0 ? (
          <div className={styles.empty}>
            <HeartIcon size={40} className={styles.emptyIcon} />
            <p className={styles.emptyTitle}>No favorites yet</p>
            <p>Tap the heart under a cat you like, or double-tap its photo.</p>
          </div>
        ) : (
          <ul className={styles.list}>
            {shown.map((cat) => (
              <li key={cat.id}>
                <CatCard cat={cat} />
              </li>
            ))}
          </ul>
        )}

        <p className={styles.note}>Favorites are saved in this browser only.</p>
      </div>
    </div>
  )
}
