import { useState, type SyntheticEvent } from 'react'
import { catImageUrl, type Cat } from '../../api/cataas'
import catLoader from '../../assets/cat.gif'
import { favoritesStore, useIsFavorite } from '../../lib/favorites'
import { showTag, useActiveTag } from '../../lib/location'
import { DEFAULT_RATIO, clampRatio, fillsBox, getKnownRatio, rememberRatio } from '../../lib/photoRatio'
import { HeartIcon } from '../HeartIcon'
import { ShareButtons } from '../ShareButtons/ShareButtons'
import styles from './CatCard.module.css'

type ImageStatus = 'loading' | 'loaded' | 'error'

interface Props {
  /** `ratio` comes with favorites, so their cards have the right size at once. */
  cat: Cat & { ratio?: number }
}

export function CatCard({ cat }: Props) {
  const [status, setStatus] = useState<ImageStatus>('loading')
  const [ratio, setRatio] = useState(() => getKnownRatio(cat.id) ?? cat.ratio)
  // Bumped on every double-tap: replays the heart animation.
  const [burst, setBurst] = useState(0)
  const liked = useIsFavorite(cat.id)
  const activeTag = useActiveTag()

  const imageUrl = catImageUrl(cat.id)
  const alt = cat.tags.length > 0 ? `Cat: ${cat.tags.join(', ')}` : 'A random cat'
  const boxRatio = ratio ? clampRatio(ratio) : DEFAULT_RATIO
  const fills = ratio === undefined || fillsBox(ratio)
  const loaded = status === 'loaded'

  const handleLoad = (event: SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = event.currentTarget
    if (naturalWidth > 0 && naturalHeight > 0) {
      const natural = naturalWidth / naturalHeight
      rememberRatio(cat.id, natural)
      setRatio(natural)
    }
    setStatus('loaded')
  }

  const likeFromPhoto = () => {
    favoritesStore.add(cat, ratio)
    setBurst((n) => n + 1)
  }

  return (
    <article className={styles.card}>
      <div
        className={styles.media}
        style={{ aspectRatio: boxRatio }}
        onDoubleClick={status === 'error' ? undefined : likeFromPhoto}
      >
        {status === 'loading' && <Loader />}
        {status === 'error' ? (
          <p className={styles.mediaMessage}>This cat ran away 😿</p>
        ) : (
          <>
            {loaded && !fills && (
              // Very tall or wide photo: a blurred copy fills the empty sides.
              <img className={styles.backdrop} src={imageUrl} alt="" aria-hidden="true" />
            )}
            <img
              className={[styles.photo, fills ? styles.cover : styles.contain, loaded && styles.visible]
                .filter(Boolean)
                .join(' ')}
              src={imageUrl}
              alt={alt}
              loading="lazy"
              decoding="async"
              draggable={false}
              onLoad={handleLoad}
              onError={() => setStatus('error')}
            />
          </>
        )}
        {burst > 0 && <HeartIcon key={burst} filled size={96} className={styles.burst} />}
      </div>

      <div className={styles.footer}>
        {cat.tags.length > 0 && (
          <ul className={styles.tags} aria-label="Tags">
            {cat.tags.map((tag) => {
              const active = tag.toLowerCase() === activeTag
              return (
                <li key={tag}>
                  <button
                    type="button"
                    className={`${styles.tag} ${active ? styles.activeTag : ''}`}
                    onClick={() => showTag(tag)}
                    aria-current={active ? 'true' : undefined}
                    title={`Only cats tagged “${tag}”`}
                  >
                    {tag}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
        <div className={styles.actions}>
          <button
            type="button"
            className={`${styles.like} ${liked ? styles.liked : ''}`}
            onClick={() => favoritesStore.toggle(cat, ratio)}
            aria-label="Like"
            aria-pressed={liked}
            title={liked ? 'Remove from favorites' : 'Add to favorites'}
          >
            <HeartIcon filled={liked} />
          </button>
          <ShareButtons url={imageUrl} />
        </div>
      </div>
    </article>
  )
}

function Loader() {
  return (
    <div className={styles.loader}>
      <img src={catLoader} alt="" width="120" height="120" />
    </div>
  )
}

/** Same footprint as a card whose photo hasn't loaded yet. */
export function CatCardSkeleton() {
  return (
    <div className={styles.card} aria-hidden="true">
      <div className={styles.media} style={{ aspectRatio: DEFAULT_RATIO }}>
        <Loader />
      </div>
      <div className={styles.footer}>
        <div className={styles.skeletonLine} />
        <div className={styles.skeletonButtons} />
      </div>
    </div>
  )
}
