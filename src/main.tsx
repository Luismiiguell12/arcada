import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { StoreProvider } from './data/store'
import { NotificacaoProvider } from './components/Notificacao'
import { App } from './App'
import './styles/global.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || '/'}>
      <StoreProvider>
        <NotificacaoProvider>
          <App />
        </NotificacaoProvider>
      </StoreProvider>
    </BrowserRouter>
  </StrictMode>,
)
