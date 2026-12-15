import { useState, type MouseEvent } from 'react'
import { BEDTIME } from '../bedtime'
import { Bear, Cat } from '../games/Bibs'

/**
 * L'histoire du soir, comme un petit livre : une couverture, puis une page à la fois.
 * Elle touche la page pour tourner (le tiers gauche revient en arrière), ou se sert des deux flèches
 * et du clavier. Le texte se modifie dans src/bedtime.ts.
 */
export function Book() {
  /** 0 pour la couverture, puis le numéro de la page. */
  const [page, setPage] = useState(0)
  /** Le sens du dernier geste, pour que la page arrive du bon côté. */
  const [forward, setForward] = useState(true)
  const total = BEDTIME.pages.length
  const current = page > 0 ? BEDTIME.pages[page - 1] : null

  const turn = (step: 1 | -1) => {
    const next = Math.min(total, Math.max(0, page + step))
    if (next === page) return
    setForward(step > 0)
    setPage(next)
  }

  const onTap = (event: MouseEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    turn(page > 0 && event.clientX - box.left < box.width / 3 ? -1 : 1)
  }

  return (
    <div
      className="book"
      data-page={page}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
        event.preventDefault()
        turn(event.key === 'ArrowLeft' ? -1 : 1)
      }}
    >
      <div
        key={page}
        className="book__leaf"
        data-cover={page === 0}
        data-forward={forward}
        data-last={page === total}
        onClick={onTap}
      >
        {current ? (
          <>
            <div className="book__art" aria-hidden="true">
              {current.who !== 'bear' && (
                <span className="book__figure">
                  <Cat blink={current.asleep} />
                </span>
              )}
              <span className="book__props">{current.props}</span>
              {current.who !== 'cat' && (
                <span className="book__figure">
                  <Bear blink={current.asleep} />
                </span>
              )}
            </div>
            <p className="book__text" data-first={page === 1} aria-live="polite">
              {current.text}
            </p>
            {page === total && <p className="book__ending">{BEDTIME.ending}</p>}
            <span className="book__folio" aria-hidden="true">
              {page}
            </span>
          </>
        ) : (
          <>
            <span className="book__moon" aria-hidden="true">
              🌙
            </span>
            <p className="book__title">{BEDTIME.title}</p>
            <p className="book__subtitle">{BEDTIME.subtitle}</p>
            <p className="book__author">{BEDTIME.author}</p>
            <p className="book__open">Touche pour ouvrir</p>
          </>
        )}
      </div>

      <div className="book__nav">
        <button
          type="button"
          className="book__turn"
          aria-label="Page précédente"
          aria-disabled={page === 0}
          onClick={() => turn(-1)}
        >
          ‹
        </button>
        <span className="book__count">{page === 0 ? 'Couverture' : `Page ${page} sur ${total}`}</span>
        <button
          type="button"
          className="book__turn"
          aria-label="Page suivante"
          aria-disabled={page === total}
          onClick={() => turn(1)}
        >
          ›
        </button>
      </div>
    </div>
  )
}
