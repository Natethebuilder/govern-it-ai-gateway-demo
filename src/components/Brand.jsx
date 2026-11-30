/** Contoso mark: a ring around a hub, open on one side. */
export function Mark({ size = 16, className = '' }) {
  return (
    <svg
      className={`cx-mark ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M19.2 6.6A9 9 0 1 0 19.2 17.4" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="12" cy="12" r="3.3" fill="currentColor" />
    </svg>
  )
}

/** Mark plus the Contoso name. */
export function Wordmark({ size = 22, className = '' }) {
  return (
    <span className={`cx-wordmark ${className}`.trim()}>
      <Mark size={size} />
      Contoso
    </span>
  )
}
