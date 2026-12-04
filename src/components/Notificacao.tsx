import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { Icone } from './Icone'
import './Notificacao.css'

type Avisar = (mensagem: string) => void

const NotificacaoContext = createContext<Avisar>(() => {})

/** Mensagens curtas de confirmação ("Cobrança enviada"), anunciadas para leitores de tela. */
export function NotificacaoProvider({ children }: { children: ReactNode }) {
  const [mensagem, setMensagem] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const avisar = useCallback<Avisar>((texto) => {
    window.clearTimeout(timer.current)
    setMensagem(texto)
    timer.current = window.setTimeout(() => setMensagem(null), 3500)
  }, [])
  return (
    <NotificacaoContext.Provider value={avisar}>
      {children}
      <div className="notificacao-regiao" role="status" aria-live="polite">
        {mensagem && (
          <div className="notificacao">
            <Icone nome="check" tamanho={18} />
            <span>{mensagem}</span>
          </div>
        )}
      </div>
    </NotificacaoContext.Provider>
  )
}

export function useNotificacao(): Avisar {
  return useContext(NotificacaoContext)
}
