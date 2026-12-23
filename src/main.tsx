import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import { App } from './App'
import './styles.css'

// Installing an update reloads the page, so wait until no contact is being typed.
const update = registerSW({
  immediate: true,
  onNeedRefresh() {
    const editing = () => /^#\/(new|c\/.+\/edit)$/.test(location.hash)
    if (!editing()) return void update(true)
    const later = () => {
      if (editing()) return
      removeEventListener('hashchange', later)
      update(true)
    }
    addEventListener('hashchange', later)
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
