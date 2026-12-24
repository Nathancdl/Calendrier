import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/fraunces/soft.css'
import '@fontsource-variable/fraunces/soft-italic.css'
import '@fontsource-variable/figtree'
import '@fontsource-variable/caveat'
import './styles.css'
import './family.css'
import App from './App'
import { FamilyPage } from './components/FamilyPage'
import { familyFromUrl } from './family'

// L'écriture manuscrite ne sert que dans le petit mot : on la charge d'avance
// pour qu'elle soit déjà là à l'ouverture de la première porte.
void document.fonts?.load('1em "Caveat Variable"')

// Un lien secret (…/?noel=…) ouvre le cadeau de sa famille à la place du calendrier.
const family = familyFromUrl()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {family ? <FamilyPage family={family} /> : <App />}
  </StrictMode>,
)
