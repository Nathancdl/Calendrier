/*
 * ✏️ L'histoire du soir de la porte 17, affichée comme un petit livre à la place du mot.
 * Une entrée par page : qui est dessiné ('cat' = elle, 'bear' = toi, 'both'), les yeux fermés ou non,
 * un ou deux emojis d'accessoire, et le texte. Garde des pages courtes (trois phrases) : elles doivent
 * tenir sur un téléphone sans défiler.
 *
 * Tout vient de votre vraie histoire : son premier message, les ramen du 1er octobre, « mon chat » le 5,
 * la brosse à dents et le briquet laissés chez elle, la teuteute, le verre de lait, et son
 * « Tu m'as pas lu d'histoire » du 21 octobre.
 */

export type BookPage = {
  who: 'cat' | 'bear' | 'both'
  /** Les yeux fermés (pour la dernière page, où tout le monde dort). */
  asleep?: boolean
  props: string
  text: string
}

export const BEDTIME = {
  title: 'Le chat et l’ours',
  subtitle: 'Une histoire du soir',
  author: 'par Winnie',
  /** Le dernier mot, sous la dernière page. */
  ending: 'À suivre.',
  pages: [
    {
      who: 'cat',
      props: '🫖📚',
      text: 'Il était une fois un chat à bouclettes qui vivait dans un panier bien chaud. Le chat avait du thé, des romans noirs et un pilou pilou. Il ne lui manquait presque rien.',
    },
    {
      who: 'bear',
      props: '☕',
      text: 'Un peu plus loin vivait un ours. Il buvait trop de café, jouait au hand et dormait mal. Il ne savait pas encore pourquoi.',
    },
    {
      who: 'both',
      props: '✉️',
      text: 'Le chat et l’ours se connaissaient depuis leurs quinze ans. C’est le chat qui avait écrit en premier : « T’es en 3e ou en seconde ? » L’ours avait craqué direct. Puis les années avaient passé.',
    },
    {
      who: 'both',
      props: '🍜',
      text: 'Un soir d’octobre, ils se retrouvèrent devant un bol de ramen. Ils avaient pourtant dit bo bun. Cette nuit-là, l’ours ne dormit pas du tout, et pour une fois ce n’était pas le café.',
    },
    {
      who: 'bear',
      props: '💬',
      text: 'Quatre jours plus tard, l’ours écrivit « mon chat ». Il précisa aussitôt que c’était too much. Le chat répondit : « Ça ira pour cette fois. »',
    },
    {
      who: 'bear',
      props: '🪥🧦',
      text: 'Alors l’ours revint. Il laissa dans le panier une brosse à dents, puis un briquet, puis une chaussette. À la fin, il s’y laissa tout entier.',
    },
    {
      who: 'both',
      props: '🥛',
      text: 'D’après le chat, tout vient de sa teuteute : envoyée au Père Noël, elle lui a rapporté un ours. D’après l’ours, il s’est simplement arrangé avec le Père Noël, autour d’un verre de lait.',
    },
    {
      who: 'cat',
      props: '📖',
      text: 'Un soir, le chat écrivit : « Tu m’as pas lu d’histoire. » L’ours trouva cela très grave. Alors il en écrivit une. C’est celle-ci.',
    },
    {
      who: 'both',
      asleep: true,
      props: '🌙',
      text: 'Elle n’a pas encore de fin. L’ours aimerait qu’elle soit très longue. Bonne nuit, mon chat.',
    },
  ] satisfies BookPage[],
}
