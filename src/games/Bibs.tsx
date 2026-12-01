/*
 * Vous deux, en petits personnages : elle en chat (« mon chat ») avec ses bouclettes, lui en ours Winnie.
 * Ils servent dans le viseur de l'appareil photo (porte 9) et sur le plan de la journée (porte 12).
 */

type FaceProps = { blink?: boolean; tongue?: boolean }

/** Les yeux : ouverts, fermés (un trait), ou plissés pendant la grimace. */
function Eyes({ left, right, y, blink, tongue }: FaceProps & { left: number; right: number; y: number }) {
  const ink = '#2b1a22'
  if (tongue) {
    return (
      <g fill="none" stroke={ink} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d={`M${left - 3} ${y - 3.4}l5.4 3.4l-5.4 3.4`} />
        <path d={`M${right + 3} ${y - 3.4}l-5.4 3.4l5.4 3.4`} />
      </g>
    )
  }
  if (blink) {
    return (
      <g fill="none" stroke={ink} strokeWidth="2.6" strokeLinecap="round">
        <path d={`M${left - 4.4} ${y + 0.6}h8.8`} />
        <path d={`M${right - 4.4} ${y + 0.6}h8.8`} />
      </g>
    )
  }
  return (
    <g>
      <ellipse cx={left} cy={y} rx="3.1" ry="3.7" fill={ink} />
      <ellipse cx={right} cy={y} rx="3.1" ry="3.7" fill={ink} />
      <circle cx={left + 1} cy={y - 1.3} r="1" fill="#fff" />
      <circle cx={right + 1} cy={y - 1.3} r="1" fill="#fff" />
    </g>
  )
}

/** Elle : « mon chat », avec ses bouclettes entre les oreilles. */
export function Cat({ blink, tongue }: FaceProps) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M11 25L14 5L30 15Z" fill="#f3dfbf" stroke="#d6bb8e" strokeWidth="1" strokeLinejoin="round" />
      <path d="M53 25L50 5L34 15Z" fill="#f3dfbf" stroke="#d6bb8e" strokeWidth="1" strokeLinejoin="round" />
      <path d="M15.5 19L16.8 10L23.5 15Z" fill="#efa9a3" />
      <path d="M48.5 19L47.2 10L40.5 15Z" fill="#efa9a3" />
      <ellipse cx="32" cy="37" rx="24" ry="21.5" fill="#f6e5c9" stroke="#d6bb8e" strokeWidth="1" />
      <g fill="#ecd3a8" stroke="#cfae78" strokeWidth="1">
        <circle cx="26" cy="15.5" r="4.2" />
        <circle cx="38" cy="15.5" r="4.2" />
        <circle cx="32" cy="12.5" r="4.6" />
      </g>
      <circle cx="18.5" cy="42" r="4.2" fill="#f2a59c" opacity="0.5" />
      <circle cx="45.5" cy="42" r="4.2" fill="#f2a59c" opacity="0.5" />
      <Eyes left={23.5} right={40.5} y={34.5} blink={blink} tongue={tongue} />
      <path d="M30 40.5h4l-2 2.4Z" fill="#e58f8a" />
      {tongue ? (
        <>
          <path d="M26.5 45.5q5.5 3 11 0" fill="none" stroke="#7a5236" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M28.6 46.6q3.4 1.4 6.8 0v4.6a3.4 3.4 0 0 1-6.8 0Z" fill="#ec6f80" />
        </>
      ) : (
        <path d="M26.5 45q2.8 3.6 5.5 0q2.7 3.6 5.5 0" fill="none" stroke="#7a5236" strokeWidth="1.8" strokeLinecap="round" />
      )}
      <g stroke="#cfae78" strokeWidth="1" strokeLinecap="round">
        <path d="M10 39.5l-7-1.5M10 43.5l-7 1.5M54 39.5l7-1.5M54 43.5l7 1.5" />
      </g>
    </svg>
  )
}

/** Lui : Winnie, un ours avec son petit haut rouge. */
export function Bear({ blink, tongue }: FaceProps) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M13 53q19 12 38 0v11h-38Z" fill="#96303a" />
      <circle cx="13.5" cy="16.5" r="9" fill="#c98a3d" />
      <circle cx="50.5" cy="16.5" r="9" fill="#c98a3d" />
      <circle cx="13.5" cy="16.5" r="4.6" fill="#ecc079" />
      <circle cx="50.5" cy="16.5" r="4.6" fill="#ecc079" />
      <circle cx="32" cy="35" r="24" fill="#dba04e" />
      <ellipse cx="32" cy="43.5" rx="11.5" ry="9.5" fill="#f5dcae" />
      <Eyes left={22.5} right={41.5} y={31} blink={blink} tongue={tongue} />
      <ellipse cx="32" cy="38.8" rx="4.2" ry="3.1" fill="#4a2a12" />
      {tongue ? (
        <>
          <path d="M26.5 45.5q5.5 3 11 0" fill="none" stroke="#4a2a12" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M28.6 46.6q3.4 1.4 6.8 0v4.4a3.4 3.4 0 0 1-6.8 0Z" fill="#ec6f80" />
        </>
      ) : (
        <path d="M26.5 45q5.5 5 11 0" fill="none" stroke="#4a2a12" strokeWidth="1.8" strokeLinecap="round" />
      )}
    </svg>
  )
}
