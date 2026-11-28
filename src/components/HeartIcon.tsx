const HEART_PATH =
  'M12 20.6l-1.3-1.2C6 15.1 3 12.4 3 9c0-2.8 2.2-5 5-5 1.6 0 3.1.7 4 1.9C12.9 4.7 14.4 4 16 4c2.8 0 5 2.2 5 5 0 3.4-3 6.1-7.7 10.4L12 20.6z'

interface Props {
  filled?: boolean
  size?: number
  className?: string
}

export function HeartIcon({ filled = false, size = 20, className }: Props) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      <path
        d={HEART_PATH}
        fill={filled ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  )
}
