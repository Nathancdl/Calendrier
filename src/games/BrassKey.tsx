/** Une clé en laiton avec son nombre gravé, dans un cadre de 160 × 64. */
export function KeyShape({ code }: { code: string }) {
  return (
    <>
      <defs>
        <linearGradient id="brass-key" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe6a8" />
          <stop offset="0.5" stopColor="#e0a640" />
          <stop offset="1" stopColor="#96601b" />
        </linearGradient>
      </defs>
      <g fill="url(#brass-key)" stroke="#5e3a10" strokeWidth="1.5" strokeLinejoin="round">
        <path d="M56 26H146a6 6 0 0 1 6 6v20h-9v-8h-7v12h-10V38H56Z" />
        <path d="M62 22h7v20h-7Z" />
        <circle cx="32" cy="32" r="29" />
      </g>
      <circle cx="32" cy="32" r="21" fill="#2c1a12" stroke="#5e3a10" strokeWidth="1.5" />
      <text x="32" y="40.5" textAnchor="middle" fill="#ffdf94" fontFamily="'Fraunces Variable', Georgia, serif" fontWeight="700" fontSize="24">
        {code}
      </text>
    </>
  )
}

export function BrassKey({ code, className }: { code: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 160 64" role="img" aria-label={`Clé numéro ${code}`}>
      <KeyShape code={code} />
    </svg>
  )
}
