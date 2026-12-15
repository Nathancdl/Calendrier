/**
 * Mini-jeux disponibles :
 * 'scratch' carte à gratter · 'memory' paires de chaussettes · 'catch' attrape les bo bun · 'penalty' tirs au but ·
 * 'tree' le sapin des 24 jours (le final : on y accroche les souvenirs de tout le mois) ·
 * 'flags' red flag ou green flag · 'quiz' le quiz sur vous deux ·
 * 'story' votre histoire rejouée en messages (l'ouverture du calendrier) ·
 * 'dip' tremper des écorces d'orange dans le chocolat ·
 * 'player' le baladeur à molette (ses 24 titres se modifient dans src/games/PlayerGame.tsx) ·
 * 'shell' le bonneteau de Noël (Winnie caché derrière une des trois boules) ·
 * 'still' ne bouge pas (Winnie prépare le plateau tant qu'elle ne touche pas l'écran) ·
 * 'spray' parfume le panier (un pschitt à chaque toucher, à mettre partout) ·
 * 'photo' la photo correcte (déclencher quand vous souriez tous les deux, les yeux ouverts) ·
 * 'route' le plan de la journée (ses étapes se modifient dans src/games/RouteGame.tsx) ·
 * 'menu' la carte du chef (elle compose son dîner ; les plats se modifient dans src/games/MenuGame.tsx) ·
 * 'recipe' la recette à suivre pas à pas (ses quantités se modifient dans src/games/RecipeGame.tsx) ·
 * 'ocean' allume l'océan (une lumière à promener dans le noir pour trouver cinq habitants) ·
 * 'brunch' la carte du brunch (elle coche ses envies ; elles se modifient dans src/games/BrunchGame.tsx) ·
 * 'culprit' qui a fait le coup (trois suspects, trois indices ; ils se modifient dans src/games/CulpritGame.tsx) ·
 * 'stack' le pot tout là-haut (cinq caisses à empiler pour que Winnie attrape le miel) ·
 * 'darkroom' la chambre noire (trois photos à agiter dans le bain ; elles se modifient dans src/games/DarkroomGame.tsx) ·
 * 'dico' le dico des bibs (dix mots à deviner lettre par lettre ; ils se modifient dans src/games/DicoGame.tsx) ·
 * 'who' qui l'a dit (dix-huit répliques, elle ou toi ; elles se modifient dans src/games/ChoiceGame.tsx) ·
 * 'gravel' les graviers de Bauer (traverser le stade sans tomber ; les phrases se modifient dans src/games/GravelGame.tsx) ·
 * 'swipe' de droite ou de gauche (seize cartes à faire glisser ; elles se modifient dans src/games/SwipeGame.tsx).
 * Les cartes et les questions se modifient dans src/games/ChoiceGame.tsx, les messages dans src/games/StoryGame.tsx.
 */
export type GameId =
  | 'scratch'
  | 'memory'
  | 'catch'
  | 'penalty'
  | 'tree'
  | 'flags'
  | 'quiz'
  | 'story'
  | 'dip'
  | 'player'
  | 'shell'
  | 'still'
  | 'spray'
  | 'photo'
  | 'route'
  | 'menu'
  | 'recipe'
  | 'ocean'
  | 'brunch'
  | 'culprit'
  | 'stack'
  | 'darkroom'
  | 'dico'
  | 'who'
  | 'gravel'
  | 'swipe'

export type Gift = {
  /** Jour de décembre (1 à 24). */
  day: number
  /** Emoji visible derrière la porte une fois ouverte. */
  emoji: string
  /** Le cadeau, en quelques mots. */
  title: string
  /** Ton petit mot. Les retours à la ligne (\n) sont conservés. */
  message: string
  /** Photo facultative : dépose le fichier dans public/photos/ puis écris 'photos/mon-image.jpg'. */
  image?: string
  /** Lien facultatif (playlist, réservation, vidéo…). */
  link?: { label: string; url: string }
  /** Mini-jeu facultatif à réussir avant de voir le cadeau. Retire la ligne pour ouvrir la porte directement. */
  game?: GameId
  /** Pour les mots doux : affiche « ⚠️ attention je vais être mims ⚠️ » juste avant le message. */
  mims?: boolean
  /** Affiche l'histoire du soir en petit livre à feuilleter, à la place du mot (son texte est dans src/bedtime.ts). */
  book?: boolean
}

/*
 * Les 24 cadeaux. Les messages sont un premier jet : réécris-les avec tes mots.
 * Les lignes marquées ✏️ attendent quelque chose de ta part (un lien, une photo).
 */
export const GIFTS: Gift[] = [
  {
    day: 1,
    emoji: '🧸',
    title: 'Bienvenue, bibs',
    game: 'story',
    mims: true,
    // Le cadeau du jour 1 : une peluche Winnie, à poser sur son lit avant son retour du vendredi 4.
    message:
      'Tu as envoyé ta teuteute au Père Noël et tu m’as eu.\nMoi, je t’ai préparé vingt-quatre jours de rab : une petite attention chaque matin jusqu’à Noël.\nLa première t’attend déjà : un petit Winnie garde le panier jusqu’à ton retour vendredi.',
  },
  {
    day: 2,
    emoji: '🎶',
    title: 'La playlist des bibs',
    game: 'player',
    message:
      'Vingt-quatre titres, un par porte : ton rap, la pop de l’époque, et pas plus de trois sons boum boum, promis.\nÀ écouter fort ou tout bas, comme tu veux.',
    link: { label: 'Écouter', url: 'https://open.spotify.com/playlist/1Ne1yqDtHNGLvzETvuqnCI' },
  },
  {
    day: 3,
    emoji: '🍊',
    title: 'Des orangettes de chez Chapon',
    game: 'dip',
    message:
      'Parce qu’un mois de décembre sans chocolat, ça n’existe pas.\nDes orangettes de chez Chapon t’attendent sagement au panier pour ton retour.',
  },
  {
    day: 4,
    emoji: '🍜',
    title: 'Un bo bun pour ton retour',
    game: 'catch',
    message:
      'Tu m’as manqué plus que les bo bun, et c’est dire.\nOn s’en fait un ce soir, ou quand tu auras récupéré.',
  },
  {
    day: 5,
    emoji: '🧴',
    title: 'Un flacon de mon parfum',
    game: 'spray',
    // Clin d'œil au 2 novembre (« Ça sent toi zazou dans le panier »), repris dans l'histoire de la porte 1.
    message:
      'Tu avais dit que ça sentait moi dans le panier.\nVoici un petit flacon pour en remettre les soirs où je ne suis pas là.',
  },
  {
    day: 6,
    emoji: '💐',
    title: 'Un giga brunch et des fleurs',
    game: 'brunch',
    message: 'Tu fais ta liste, je m’occupe de tout.\nEt je reviens avec des fleurs.',
  },
  {
    day: 7,
    emoji: '🧦',
    title: 'Des chaussettes bien hautes',
    game: 'memory',
    message:
      'Pour avoir chaud jusqu’au bout des orteils tout l’hiver.\nBien hautes : zéro soquette, promis.',
  },
  {
    day: 8,
    emoji: '🍯',
    title: 'Une figurine Pop de Winnie',
    game: 'shell',
    message:
      'Un petit Winnie en figurine Pop.\nOn le pose ensemble, tu me diras où : je ne suis pas un génie de la déco.',
  },
  {
    day: 9,
    emoji: '📸',
    title: 'Un appareil photo jetable',
    game: 'photo',
    // À utiliser le samedi 12 (match du Red Star, marché de Noël, soirée) : le mot ne dévoile pas le programme.
    message:
      'Tu avais raison : on n’a aucune photo correcte de nous deux.\nUn appareil photo jetable pour rattraper ça.\nGarde-le pour samedi 12.',
  },
  {
    day: 10,
    emoji: '⚽',
    title: 'Un match du Red Star',
    game: 'penalty',
    // Le Red Star, c'est son club à elle. Le match est samedi 12 (Red Star – Grenoble, à Bauer) :
    // le mot donne la date, la porte 12 donne le reste de la journée.
    message: 'Toi, moi, les tribunes de Bauer et une barquette de frites.\nJe t’emmène voir ton club samedi 12.',
  },
  {
    day: 11,
    emoji: '🍝',
    title: 'Un dîner maison',
    game: 'menu',
    message: 'Tu choisis le menu, je cuisine.\nEt je fais même la vaisselle.',
  },
  {
    day: 12,
    emoji: '🏟️',
    title: 'Bauer, puis le marché de Noël',
    game: 'route',
    message:
      'N’oublie pas l’appareil photo jetable en partant.\nAujourd’hui, je t’emmène à Bauer : le match du Red Star, c’est cet après-midi.\nEnsuite marché de Noël : vin chaud obligatoire.\nEt ce soir, on retrouve les copains.\nOn ira faire développer toutes les photos de la journée des bibs un autre jour.',
  },
  {
    day: 13,
    emoji: '📖',
    title: 'Un roman noir choisi pour toi',
    game: 'culprit',
    message: 'Pour tes soirées thé et pilou pilou.\nJe l’ai choisi en pensant à toi : regarde bien la première page.',
  },
  {
    day: 14,
    emoji: '🐝',
    title: 'Un pot de miel de Winnie',
    game: 'stack',
    message: 'Un pot de miel pour tes thés du soir.\nIl ira bien avec ton roman d’hier.',
  },
  {
    day: 15,
    emoji: '💚',
    title: 'Tes dix green flags',
    game: 'flags',
    mims: true,
    // Tirés de ce que vous vous êtes écrit : ajuste la liste à ton goût.
    message:
      'T’es pleine de vie.\nTes bouclettes.\nTa p’tite tête.\nTon planning de tasses.\nTa mémoire, qui me redébloque des souvenirs.\nTa passion pour le bo bun.\nTes petits plats d’automne.\nTon fou rire quand j’imite Mickey.\nPersonne ne touche à doudou.\nEt le plus beau : ton green flag, c’est d’être un peu red flag.',
  },
  {
    day: 16,
    emoji: '🎞️',
    title: 'On fait développer le Kodak',
    game: 'darkroom',
    // Le jetable de la porte 9, utilisé le samedi 12 : la porte 12 annonçait ce développement « un autre jour ».
    message: 'Toutes les photos de la journée des bibs, sur papier.\nC’est moi qui offre le développement.',
  },
  {
    day: 17,
    emoji: '🌙',
    title: 'Une histoire du soir',
    game: 'dico',
    // Pas de mot ici : après le jeu s'ouvre le livre « Le chat et l'ours » (src/bedtime.ts).
    book: true,
    message: '',
    // ✏️ Facultatif : si tu enregistres l'histoire, colle le lien de l'audio puis retire les deux barres.
    // Sans lien, le mot fonctionne quand même : tu la lis en vrai ou au téléphone.
    // link: { label: 'Écouter', url: 'https://…' },
  },
  {
    day: 18,
    emoji: '🌊',
    title: 'L’océan à Paris',
    game: 'ocean',
    // ✏️ Le mot ne dit pas quel jour : ajoute « Ce soir, » ou « Demain, » au début selon le jour où vous y allez.
    message: 'Je t’emmène voir l’océan sans quitter Paris, à l’Atelier des Lumières.',
  },
  {
    day: 19,
    emoji: '🎟️',
    title: 'On retourne à Bauer',
    game: 'gravel',
    // Le Red Star, c'est son club à elle : elle choisit le match. La deuxième ligne est la moralité du jeu des graviers
    // (« moralité de l'histoire » est une de vos expressions).
    message:
      'Je t’emmène revoir ton club à Bauer\u00a0: tu choisis le match.\nMoralité de l’histoire\u00a0: on ne devient pas experte en foot sans manger quelques graviers.',
  },
  {
    day: 20,
    emoji: '⚖️',
    title: 'Le mot de la fin',
    game: 'swipe',
    // Pas d'objet derrière cette porte pour l'instant : le mot est la moralité du jeu. Ajoute une ligne si tu offres quelque chose.
    message:
      'On ne sera jamais d’accord sur la banane.\nMoralité de l’histoire\u00a0: je vais finir apolitique, et tu diras que c’est de droite.',
  },
  {
    day: 21,
    emoji: '🍥',
    title: 'Retour chez Ippudo',
    game: 'who',
    // Tes mots (15 décembre) : le ramen de votre première date, le 1er octobre, à refaire en 2027.
    message:
      'En 2027, retour chez Ippudo, pour un rappel de notre première date.\nIdéalement à la même table, et avec la même veste verte Adidas.',
  },
  {
    day: 22,
    emoji: '🍾',
    title: 'Champomy et jacuzzi',
    message:
      'Tu avais réclamé la suite jacuzzi en Normandie.\nJ’ai fait mieux : j’ai apporté le Champomy.\nUn petit Champomy et au dodo.',
  },
  {
    day: 23,
    emoji: '✉️',
    title: 'Le chapitre 2',
    game: 'quiz',
    mims: true,
    message:
      'Tu m’as demandé où on sera dans douze ans.\nJe ne sais pas où, mais je sais avec qui.\nLe chapitre 1 a mis quatorze ans à s’écrire. Le chapitre 2, je ne le lâche plus.',
  },
  {
    day: 24,
    emoji: '🎁',
    title: 'Ton vrai cadeau',
    game: 'tree',
    message:
      'Tu as été patiente pendant vingt-quatre jours.\nTon cadeau t’attend : appelle-moi, je te dis où il est.\nJoyeux Noël, mon amour.',
  },
]
