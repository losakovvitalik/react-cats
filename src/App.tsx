import { useEffect, useRef, useState } from 'react'
import { CatFeed } from './components/CatFeed/CatFeed'
import { FavoritesPanel } from './components/FavoritesPanel/FavoritesPanel'
import { HeartIcon } from './components/HeartIcon'
import { useHashFlag } from './hooks/useHashFlag'
import { useFavorites } from './lib/favorites'
import { showTag, useActiveTag } from './lib/location'
import styles from './App.module.css'

/** Gradient name → its middle colour, used where the gradient can't reach. */
const BACKGROUNDS = {
  warm: '#c850c0',
  blue: '#40b2d8',
  light: '#b8c4dd',
  green: '#c2fd9d',
  orange: '#f9bc73',
} as const

type Background = keyof typeof BACKGROUNDS

const pickBackground = (): Background => {
  const names = Object.keys(BACKGROUNDS) as Background[]
  return names[Math.floor(Math.random() * names.length)]
}

export default function App() {
  const [background] = useState(pickBackground)
  const [favoritesOpen, openFavorites, closeFavorites] = useHashFlag('favorites')
  const favoritesCount = useFavorites().length
  const activeTag = useActiveTag()
  const favoritesButton = useRef<HTMLButtonElement>(null)
  const favoritesWasOpen = useRef(false)
  // Focus is moved around only for keyboard users: on phones Safari would draw
  // focus rings on buttons nobody pressed with a keyboard.
  const [openedWithKeyboard, setOpenedWithKeyboard] = useState(false)

  // Back to the button that opened the panel. (The panel can't do it itself:
  // making the page `inert` already took focus away from the button.)
  useEffect(() => {
    if (favoritesWasOpen.current && !favoritesOpen && openedWithKeyboard) {
      favoritesButton.current?.focus({ preventScroll: true })
    }
    favoritesWasOpen.current = favoritesOpen
  }, [favoritesOpen, openedWithKeyboard])

  // Mobile Safari paints the area under its status bar and toolbar with the
  // page colour, not with fixed layers. Match it to the gradient.
  useEffect(() => {
    document.documentElement.style.backgroundColor = BACKGROUNDS[background]
  }, [background])

  return (
    <>
      {/* A fixed layer instead of `background-attachment: fixed`, which iOS ignores. */}
      <div className={`${styles.backdrop} ${styles[background]}`} aria-hidden="true" />

      {/* `inert` keeps focus and screen readers inside the open favorites panel. */}
      <div className={styles.column} inert={favoritesOpen}>
        <header className={styles.header}>
          <div className={styles.headerRow}>
            <div className={styles.heading}>
              <h1 className={styles.title}>React Cats</h1>
              <p className={styles.subtitle}>
                An endless feed of cats from{' '}
                <a href="https://cataas.com" target="_blank" rel="noopener noreferrer">
                  cataas.com
                </a>
              </p>
            </div>
            <button
              ref={favoritesButton}
              type="button"
              className={styles.favoritesButton}
              onClick={(event) => {
                // `detail` counts mouse/touch clicks; it is 0 for Enter or Space.
                setOpenedWithKeyboard(event.detail === 0)
                openFavorites()
              }}
              aria-haspopup="dialog"
            >
              <HeartIcon filled size={18} className={styles.favoritesIcon} />
              <span className={styles.favoritesLabel}>Favorites</span>
              <span className={styles.badge}>{favoritesCount}</span>
            </button>
          </div>

          {activeTag && (
            <div className={styles.filter}>
              <p className={styles.filterText}>
                Cats tagged <span className={styles.filterTag}>{activeTag}</span>
              </p>
              <button
                type="button"
                className={styles.clearFilter}
                onClick={() => showTag(null)}
              >
                Show all
                <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">
                  <path
                    d="M6 6l12 12M18 6L6 18"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>
          )}
        </header>
        <main>
          {/* A fresh feed per tag: its own list, scroll and loading state. */}
          <CatFeed key={activeTag ?? 'all'} tag={activeTag} />
        </main>
      </div>

      {favoritesOpen && (
        <FavoritesPanel onClose={closeFavorites} focusCloseButton={openedWithKeyboard} />
      )}
    </>
  )
}
