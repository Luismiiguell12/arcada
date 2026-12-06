import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { Icone } from './Icone'
import './Notificacao.css'

export interface AcaoNotificacao {
  rotulo: string
  aoClicar: () => void
}

type Avisar = (mensagem: string, opcoes?: { acao?: AcaoNotificacao; tipo?: 'sucesso' | 'erro' }) => void

const NotificacaoContext = createContext<Avisar>(() => {})

/** Mensagens curtas de confirmação ("Cobrança enviada"), anunciadas para leitores de tela. Podem ter um botão (ex.: Desfazer). */
export function NotificacaoProvider({ children }: { children: ReactNode }) {
  const [aviso, setAviso] = useState<{ texto: string; acao?: AcaoNotificacao; tipo: 'sucesso' | 'erro' } | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const avisar = useCallback<Avisar>((texto, opcoes) => {
    window.clearTimeout(timer.current)
    setAviso({ texto, acao: opcoes?.acao, tipo: opcoes?.tipo ?? 'sucesso' })
    // Com botão ou erro, fica mais tempo para dar tempo de ler e clicar.
    timer.current = window.setTimeout(() => setAviso(null), opcoes?.acao || opcoes?.tipo === 'erro' ? 7000 : 3500)
  }, [])
  return (
    <NotificacaoContext.Provider value={avisar}>
      {children}
      <div className="notificacao-regiao" role="status" aria-live="polite">
        {aviso && (
          <div className={`notificacao ${aviso.tipo === 'erro' ? 'notificacao--erro' : ''}`}>
            <Icone nome={aviso.tipo === 'erro' ? 'alerta' : 'check'} tamanho={18} />
            <span>{aviso.texto}</span>
            {aviso.acao && (
              <button
                type="button"
                className="notificacao-acao"
                onClick={() => {
                  aviso.acao?.aoClicar()
                  window.clearTimeout(timer.current)
                  setAviso(null)
                }}
              >
                {aviso.acao.rotulo}
              </button>
            )}
          </div>
        )}
      </div>
    </NotificacaoContext.Provider>
  )
}

export function useNotificacao(): Avisar {
  return useContext(NotificacaoContext)
}
