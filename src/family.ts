/*
 * Les cadeaux des familles : une page secrète par couple, avec son jeu, puis le bouton qui ouvre le PDF.
 * Les deux de FAMILY_GIFTS sont transmis par Chloé depuis la porte 25 ; ceux de tes parents et de ton frère
 * (OWN_GIFTS) n'apparaissent nulle part dans le calendrier : c'est toi qui envoies leurs liens.
 */

export type FamilyId = 'classe' | 'sirop' | 'dodo' | 'citadelle'

export type FamilyGift = {
  id: FamilyId
  /** La partie secrète du lien : …/?noel=<token> */
  token: string
  /** L'emoji de leur jeu, sur l'écran où Chloé l'envoie. */
  shareEmoji: string
  /** Le message déjà écrit qui part avec le lien. */
  shareText: string
  /** Pour qui, en haut de la page. */
  names: string
  emoji: string
  title: string
  message: string
  /** Le fichier, dans public/noel/. Pour changer de billet, remplace le fichier en gardant son nom. */
  pdf?: string
  /** L'adresse ouverte par le bouton tant qu'il n'y a pas de PDF. */
  url?: string
  pdfLabel: string
}

/** ✏️ La signature sous les mots. */
export const FAMILY_SIGNATURE = 'Nathan'

export const FAMILY_GIFTS: FamilyGift[] = [
  {
    id: 'sirop',
    token: 'df888220bf03',
    shareEmoji: '🍁',
    shareText: 'Joyeux Noël\u00a0! Votre cadeau est ici\u00a0:',
    names: 'Martin et Alexane',
    emoji: '🎙️',
    title: 'Une soirée au comedy club',
    message: 'Deux places pour «\u00a0The Remedy\u00a0», à Montréal.\nJeudi 14 janvier, à 20\u00a0h\u00a030.\nLa prochaine fois, pensez au sirop. Joyeux Noël\u00a0!',
    pdf: 'noel/comedy-e3d26ba91a205b8a.pdf',
    pdfLabel: 'Ouvrir vos places',
  },
  {
    id: 'classe',
    token: 'b7a7ff63b5b3',
    shareEmoji: '🍎',
    shareText: 'Joyeux Noël\u00a0! Votre cadeau est ici\u00a0:',
    names: 'Caroline et Frank',
    emoji: '🎭',
    title: 'Une sortie au théâtre',
    message: 'Deux places pour «\u00a0Le Rôti\u00a0», à la Comédie Saint-Martin.\nSamedi 6 février, à 16\u00a0h.\nJoyeux Noël\u00a0!',
    pdf: 'noel/theatre-d81a37c0657df27f.pdf',
    pdfLabel: 'Ouvrir vos places',
  },
]

/** Le cadeau de tes parents. */
const PARENTS_GIFT: FamilyGift = {
  id: 'dodo',
  token: '4634876e8876',
  shareEmoji: '🌙',
  shareText: 'Joyeux Noël\u00a0! Votre cadeau est ici\u00a0:',
  names: 'Papa et Maman',
  emoji: '🎭',
  title: 'Une sortie au théâtre',
  message: 'Deux places pour «\u00a0Le Rôti\u00a0», à la Comédie Saint-Martin.\nSamedi 13 février, à 16\u00a0h.\nJoyeux Noël\u00a0!',
  pdf: 'noel/theatre-6ac6ecfd19aff97c.pdf',
  pdfLabel: 'Ouvrir vos places',
}

/** Le cadeau de ton frère, de sa copine et des filles. */
const BROTHER_GIFT: FamilyGift = {
  id: 'citadelle',
  token: '3987cf5ba6e7',
  shareEmoji: '🏰',
  shareText: 'Joyeux Noël\u00a0! Votre cadeau est ici\u00a0:',
  // ✏️ À remplacer par leurs prénoms.
  names: 'la tribu de Blaye',
  emoji: '🏰',
  title: 'Mystères à la Citadelle',
  message: 'Un jeu de piste dans la citadelle, tous les quatre.\nVous choisissez le jour, je m’occupe du reste.\nJoyeux Noël\u00a0!',
  // ✏️ Quand le bon cadeau est acheté : le déposer dans public/noel/ et ajouter pdf: 'noel/….pdf' ici.
  url: 'https://the-room.fr/explor-game/',
  pdfLabel: 'Voir le jeu',
}

const OWN_GIFTS = [PARENTS_GIFT, BROTHER_GIFT]

/** La page de famille demandée par l'adresse, s'il y en a une. */
export function familyFromUrl(): FamilyGift | undefined {
  const token = new URLSearchParams(window.location.search).get('noel')
  return [...FAMILY_GIFTS, ...OWN_GIFTS].find((family) => family.token === token)
}

export const familyLink = (family: FamilyGift) =>
  `${window.location.origin}${window.location.pathname}?noel=${family.token}`
