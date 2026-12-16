import { useCallback, useEffect, useRef, useState, type ComponentType } from 'react'
import { BrunchGame } from '../games/BrunchGame'
import { CatchGame } from '../games/CatchGame'
import { FlagsGame, QuizGame, WhoGame } from '../games/ChoiceGame'
import { CulpritGame } from '../games/CulpritGame'
import { DarkroomGame } from '../games/DarkroomGame'
import { DicoGame } from '../games/DicoGame'
import { DipGame } from '../games/DipGame'
import { FinaleGame } from '../games/FinaleGame'
import { FutureGame } from '../games/FutureGame'
import { GravelGame } from '../games/GravelGame'
import { MemoryGame } from '../games/MemoryGame'
import { MenuGame } from '../games/MenuGame'
import { OceanGame } from '../games/OceanGame'
import { PenaltyGame } from '../games/PenaltyGame'
import { PassportGame } from '../games/PassportGame'
import { PlansGame } from '../games/PlansGame'
import { PhotoGame } from '../games/PhotoGame'
import { PlayerGame } from '../games/PlayerGame'
import { RecipeGame } from '../games/RecipeGame'
import { RouteGame } from '../games/RouteGame'
import { ScratchGame } from '../games/ScratchGame'
import { ShellGame } from '../games/ShellGame'
import { SprayGame } from '../games/SprayGame'
import { StackGame } from '../games/StackGame'
import { StillGame } from '../games/StillGame'
import { StoryGame } from '../games/StoryGame'
import { SwipeGame } from '../games/SwipeGame'
import type { GameProps } from '../games/types'
import type { GameId, Gift } from '../gifts'
import { formatDay } from '../time'

type GameInfo = {
  title: string
  rule: string
  Component: ComponentType<GameProps>
  /** Texte affiché à la victoire (« Gagné ♥ » par défaut). */
  wonText?: string
  /** Temps laissé pour savourer avant d'afficher le mot, en millisecondes. */
  celebration?: number
  /** Libellé du lien « revenir au jeu » affiché sous le mot du cadeau (« Rejouer » par défaut). */
  replayLabel?: string
  /** Vrai pour ce qui se relit plutôt que de se rejouer : au retour, tout est affiché d'un coup. */
  reread?: boolean
}

const GAMES: Record<GameId, GameInfo> = {
  story: {
    title: 'Notre histoire, en messages',
    rule: 'Touche pour lire la suite.',
    Component: StoryGame,
    wonText: 'C’est parti ♥',
    // Elle vient de toucher « Ouvrir mon cadeau » : le mot arrive presque tout de suite.
    celebration: 700,
    replayLabel: 'Revoir la conversation',
    reread: true,
  },
  finale: {
    title: 'Le sapin des 24 jours',
    rule: 'Ton mois de décembre, boule après boule.',
    Component: FinaleGame,
    wonText: 'Regarde la porte 👀',
    celebration: 1500,
  },
  passport: {
    title: 'Ta valise',
    rule: 'Garde ce qu’il faut, sors le reste.',
    Component: PassportGame,
    wonText: 'Bon voyage ♥',
    celebration: 1800,
    replayLabel: 'Refaire la valise',
  },
  dip: {
    title: 'Trempe les orangettes',
    rule: 'Maintiens pour tremper, relâche au bon moment.',
    Component: DipGame,
  },
  player: {
    title: 'Le baladeur des bibs',
    rule: 'Fais défiler les 24 titres avec la molette.',
    Component: PlayerGame,
    wonText: 'Bonne écoute ♥',
    celebration: 800,
    replayLabel: 'Rouvrir le baladeur',
  },
  shell: {
    title: 'Où se cache Winnie ?',
    rule: 'Il se cache derrière une boule. Ne la quitte pas des yeux.',
    Component: ShellGame,
    wonText: 'Il est à toi ♥',
  },
  still: {
    title: 'Ne bouge pas',
    rule: 'Je m’occupe de tout. Toi, tu ne touches à rien.',
    Component: StillGame,
    wonText: 'C’est servi ♥',
    replayLabel: 'Revoir le plateau',
  },
  spray: {
    title: 'Parfume le panier',
    rule: 'Un pschitt partout, avant que ça s’évapore.',
    Component: SprayGame,
    wonText: 'Ça sent Winnie ♥',
    replayLabel: 'Reparfumer le panier',
  },
  photo: {
    title: 'La photo correcte',
    rule: 'Trois photos où on sourit tous les deux, les yeux ouverts.',
    Component: PhotoGame,
    wonText: 'Enfin une photo correcte ♥',
    replayLabel: 'Refaire des photos',
  },
  route: {
    title: 'La journée des bibs',
    rule: 'Touche chaque étape pour découvrir le programme.',
    Component: RouteGame,
    wonText: 'Belle journée, bibs ♥',
    replayLabel: 'Revoir le programme',
    reread: true,
  },
  brunch: {
    title: 'Le giga brunch',
    rule: 'Coche tout ce qui te fait envie.',
    Component: BrunchGame,
    wonText: 'Commande reçue ♥',
    replayLabel: 'Revoir ma commande',
    reread: true,
  },
  menu: {
    title: 'La carte du chef Winnie',
    rule: 'Choisis ton entrée, ton plat et ton dessert.',
    Component: MenuGame,
    wonText: 'C’est parti en cuisine ♥',
    replayLabel: 'Revoir ma commande',
    reread: true,
  },
  recipe: {
    title: 'La recette, cheffe !',
    rule: 'Lis la recette et dirige Winnie, étape par étape.',
    Component: RecipeGame,
    wonText: 'Bravo cheffe ♥',
    replayLabel: 'Refaire le gâteau',
  },
  ocean: {
    title: 'Allume l’océan',
    rule: 'Promène la lumière dans le noir et trouve ses cinq habitants.',
    Component: OceanGame,
    wonText: 'L’océan est allumé ♥',
    // Le temps de regarder la salle allumée, vous deux devant.
    celebration: 2200,
    replayLabel: 'Rallumer l’océan',
  },
  culprit: {
    title: 'Qui a fait le coup ?',
    rule: 'Examine les indices, puis désigne le coupable.',
    Component: CulpritGame,
    wonText: 'Affaire classée ♥',
    // Le temps de voir le tampon « Coupable » et de lire les aveux.
    celebration: 1700,
    replayLabel: 'Rouvrir l’enquête',
  },
  stack: {
    title: 'Le pot tout là-haut',
    rule: 'Empile cinq caisses pour que Winnie attrape le miel.',
    Component: StackGame,
    wonText: 'Le miel est à toi ♥',
    replayLabel: 'Refaire la pile',
  },
  darkroom: {
    title: 'La chambre noire',
    rule: 'Agite chaque photo dans le bain pour la révéler.',
    Component: DarkroomGame,
    wonText: 'C’est dans la boîte ♥',
    // Le temps de voir les trois photos sous la vraie lumière.
    celebration: 1900,
    replayLabel: 'Retourner en chambre noire',
  },
  dico: {
    title: 'Le dico des bibs',
    rule: 'Dix mots de notre langue à deviner, lettre par lettre.',
    Component: DicoGame,
    wonText: 'Tu parles bibs couramment ♥',
    replayLabel: 'Rouvrir le dico',
  },
  who: {
    title: 'Qui l’a dit ?',
    rule: 'Nos vrais messages, un par un. Toi, ou moi ?',
    Component: WhoGame,
    wonText: 'Tu nous connais par cœur ♥',
  },
  gravel: {
    title: 'Les graviers de Bauer',
    rule: 'Traverse Bauer sans manger les graviers.',
    Component: GravelGame,
    wonText: 'Bien arrivée en tribune ♥',
    // Le temps de voir le tampon et de lire la dernière phrase.
    celebration: 2400,
    replayLabel: 'Retraverser Bauer',
  },
  swipe: {
    title: 'De droite ou de gauche ?',
    rule: 'Fais glisser chaque carte du bon côté.',
    Component: SwipeGame,
    wonText: 'C’est sans fin ♥',
    replayLabel: 'Reclasser les cartes',
  },
  plans: {
    title: 'Tu fais quoi du 21 au 23 décembre\u00a0?',
    rule: 'Winnie répond à côté. Refuse jusqu’à la bonne réponse.',
    Component: PlansGame,
    wonText: 'Réponse validée ♥',
    replayLabel: 'Reposer la question',
  },
  scratch: { title: 'Gratte pour découvrir', rule: 'Frotte la carte avec ton doigt.', Component: ScratchGame },
  memory: { title: 'Les chaussettes dépareillées', rule: 'Retrouve les six paires.', Component: MemoryGame },
  catch: {
    title: 'Attrape dix bo bun',
    rule: 'Touche les bo bun. Les soquettes, c’est red flag.',
    Component: CatchGame,
  },
  penalty: { title: 'Trois buts pour Bauer', rule: 'Vise là où le gardien n’est pas.', Component: PenaltyGame },
  flags: {
    title: 'Red flag ou green flag ?',
    rule: 'Classe chaque carte. Tu connais les réponses.',
    Component: FlagsGame,
  },
  quiz: { title: 'Le quiz du chapitre 1', rule: 'Cinq questions sur nous deux.', Component: QuizGame },
  future: {
    title: 'Dans 12 ans on sera où\u00a0?',
    rule: 'Choisis notre vie en 2038.',
    Component: FutureGame,
    wonText: 'Rendez-vous en 2038 ♥',
    celebration: 1400,
    replayLabel: 'Refaire 2038',
  },
}

/** Délai avant de proposer « Passer le jeu » : personne ne doit rester coincé devant son cadeau. */
const SKIP_DELAY = 10_000
/** Petit temps pour savourer la victoire avant d'afficher le mot. */
const CELEBRATION = 1100

/** Le libellé du lien qui permet de revenir à un jeu depuis le mot du cadeau. */
export const replayLabelOf = (game: GameId) => GAMES[game].replayLabel ?? 'Rejouer'

type Props = {
  gift: Gift
  game: GameId
  opened: ReadonlySet<number>
  /** Vrai quand on revient sur un jeu déjà terminé depuis le mot du cadeau. */
  replay?: boolean
  /** La partie est gagnée (ou passée) : à mémoriser tout de suite. */
  onWon: () => void
  /** Le moment d'afficher le mot du cadeau. */
  onContinue: () => void
}

/** Le mini-jeu à réussir avant de découvrir un cadeau. */
export function GameStage({ gift, game, opened, replay = false, onWon, onContinue }: Props) {
  const { title, rule, Component, wonText = 'Gagné ♥', celebration = CELEBRATION, reread = false } = GAMES[game]
  const [won, setWon] = useState(false)
  // En relecture, le retour au mot est proposé tout de suite.
  const [canSkip, setCanSkip] = useState(
    () => replay || window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const finished = useRef(false)
  const continueTimer = useRef<number | undefined>(undefined)
  const callbacks = useRef({ onWon, onContinue })

  useEffect(() => {
    callbacks.current = { onWon, onContinue }
  })

  useEffect(() => {
    const timer = window.setTimeout(() => setCanSkip(true), SKIP_DELAY)
    return () => {
      window.clearTimeout(timer)
      window.clearTimeout(continueTimer.current)
    }
  }, [])

  const finish = useCallback((delay: number) => {
    if (finished.current) return
    finished.current = true
    setWon(true)
    callbacks.current.onWon()
    continueTimer.current = window.setTimeout(() => callbacks.current.onContinue(), delay)
  }, [])

  const handleWin = useCallback(() => finish(celebration), [finish, celebration])

  return (
    <div className="game">
      <p className="gift__date">
        {formatDay(gift.day)} · {!replay ? 'à toi de jouer' : reread ? 'à revoir' : 'à rejouer'}
      </p>
      <h2 id="gift-title" className="gift__title">
        {title}
      </h2>
      {!(replay && reread) && <p className="game__rule">{rule}</p>}

      <Component gift={gift} opened={opened} replay={replay} onWin={handleWin} />

      <div className="game__footer">
        {won ? (
          <p className="game__won">{wonText}</p>
        ) : replay ? (
          // Revenue rejouer : elle peut repartir vers le mot quand elle veut, sans avoir à gagner.
          <button type="button" className="button button--outline" data-autofocus onClick={() => finish(0)}>
            Revenir au mot
          </button>
        ) : (
          canSkip && (
            <button type="button" className="game__skip" onClick={() => finish(0)}>
              Passer le jeu
            </button>
          )
        )}
      </div>
    </div>
  )
}
