import { useEffect, useRef, type ReactNode } from 'react'
import { Icone } from './Icone'
import './Painel.css'

interface Props {
  aberto: boolean
  titulo: string
  subtitulo?: ReactNode
  aoFechar: () => void
  children: ReactNode
  /** 'lateral' (padrão) desliza da direita; 'centro' é um diálogo centralizado. */
  variante?: 'lateral' | 'centro'
}

/** Painel modal baseado em <dialog>: prende o foco e fecha com Esc. */
export function Painel({ aberto, titulo, subtitulo, aoFechar, children, variante = 'lateral' }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialogo = ref.current
    if (!dialogo) return
    if (aberto && !dialogo.open) dialogo.showModal()
    if (!aberto && dialogo.open) dialogo.close()
  }, [aberto])

  return (
    <dialog
      ref={ref}
      className={`painel painel--${variante}`}
      aria-labelledby="painel-titulo"
      onClose={aoFechar}
      onClick={(e) => {
        // Clique no fundo escurecido fecha o painel
        if (e.target === ref.current) aoFechar()
      }}
    >
      {aberto && (
        <div className="painel-conteudo">
          <header className="painel-cabecalho">
            <div>
              <h2 id="painel-titulo">{titulo}</h2>
              {subtitulo && <div className="painel-subtitulo">{subtitulo}</div>}
            </div>
            <button type="button" className="botao-icone" onClick={aoFechar} aria-label="Fechar">
              <Icone nome="x" />
            </button>
          </header>
          <div className="painel-corpo">{children}</div>
        </div>
      )}
    </dialog>
  )
}
