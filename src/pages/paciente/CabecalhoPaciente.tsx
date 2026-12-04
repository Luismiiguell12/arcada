import type { ReactNode } from 'react'
import { useStore } from '../../data/store'
import './Paciente.css'

/** Cabeçalho azul-escuro (cor Filme) das páginas do paciente. */
export function CabecalhoPaciente({ titulo, subtitulo, extra }: { titulo: string; subtitulo?: ReactNode; extra?: ReactNode }) {
  const { state } = useStore()
  return (
    <header className="pp-topo">
      <div className="pp-topo-interno">
        <div className="pp-clinica">
          <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
            <rect width="32" height="32" rx="8" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="M8 20c0-6 3.6-10 8-10s8 4 8 10" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
          <span>{state.clinica.nome}</span>
          <small>{state.clinica.cidade}/{state.clinica.uf}</small>
        </div>
        <h1>{titulo}</h1>
        {subtitulo && <p>{subtitulo}</p>}
        {extra}
      </div>
    </header>
  )
}

export function RodapePaciente() {
  const { state } = useStore()
  return (
    <footer className="pp-rodape">
      {state.clinica.nome} · {state.clinica.endereco}, {state.clinica.cidade}/{state.clinica.uf} · {state.clinica.telefone}
    </footer>
  )
}
