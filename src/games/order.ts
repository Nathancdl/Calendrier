/* L'envoi d'une commande par message : il sert au dîner du 11 et au brunch du 6. */

/** Ce qu'il est advenu de la commande : pas encore envoyée, partie par le partage du téléphone, copiée, ou rien n'a marché. */
export type Sent = 'no' | 'shared' | 'copied' | 'failed'

/** La phrase affichée sous le ticket, selon l'état de l'envoi. */
export const ORDER_STATUS: Record<Sent, string> = {
  no: 'Envoie-la-moi, que je fasse les courses.',
  shared: 'Commande partie. Je file faire les courses.',
  copied: 'Commande copiée : colle-la dans notre conversation.',
  failed: 'Envoie-moi une capture d’écran de ta commande.',
}

/**
 * Envoie le texte par le partage du téléphone (Messages, WhatsApp…) ; s'il n'existe pas, le copie pour qu'elle le colle.
 * Renvoie `null` si elle a refermé le partage sans envoyer : il n'y a alors rien à changer à l'écran.
 */
export async function sendOrder(message: string): Promise<Sent | null> {
  try {
    if (typeof navigator.share === 'function') {
      await navigator.share({ text: message })
      return 'shared'
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return null
  }
  try {
    await navigator.clipboard.writeText(message)
    return 'copied'
  } catch {
    return 'failed'
  }
}
