import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ToastContext, type ToastTone } from './toastContext'
import styles from './Toast.module.css'

interface Toast {
  id: number
  message: string
  tone: ToastTone
}

interface Props {
  children: ReactNode
  /** How long a toast stays on screen, in ms. */
  duration?: number
}

export function ToastProvider({ children, duration = 2500 }: Props) {
  const [toast, setToast] = useState<Toast | null>(null)
  // One timer for the whole app: a new toast restarts it, so an older timer
  // can never hide a newer message.
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const nextId = useRef(0)

  const showToast = useCallback(
    (message: string, tone: ToastTone = 'success') => {
      clearTimeout(timer.current)
      nextId.current += 1
      setToast({ id: nextId.current, message, tone })
      timer.current = setTimeout(() => setToast(null), duration)
    },
    [duration],
  )

  useEffect(() => () => clearTimeout(timer.current), [])

  return (
    <ToastContext value={showToast}>
      {children}
      <div className={styles.region} role="status" aria-live="polite">
        {toast && (
          // `key` replays the entrance animation for every new toast.
          <div key={toast.id} className={`${styles.toast} ${styles[toast.tone]}`}>
            {toast.message}
          </div>
        )}
      </div>
    </ToastContext>
  )
}
