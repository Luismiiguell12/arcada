import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useStore } from '../data/store'
import { useAgora } from '../lib/useAgora'
import { formatarData } from '../lib/datas'
import { Icone, type NomeIcone } from './Icone'
import { useNotificacao } from './Notificacao'
import './Layout.css'

interface ItemNav {
  para: string
  rotulo: string
  icone: NomeIcone
}

const NAV_COMPUTADOR: ItemNav[] = [
  { para: '/agenda', rotulo: 'Agenda', icone: 'agenda' },
  { para: '/pacientes', rotulo: 'Pacientes', icone: 'pacientes' },
  { para: '/orcamentos', rotulo: 'Orçamentos', icone: 'orcamentos' },
  { para: '/caixa', rotulo: 'Caixa', icone: 'recibo' },
  { para: '/financeiro', rotulo: 'Financeiro', icone: 'financeiro' },
  { para: '/relatorios', rotulo: 'Relatórios', icone: 'relatorios' },
]

const NAV_CELULAR: ItemNav[] = [
  { para: '/hoje', rotulo: 'Hoje', icone: 'hoje' },
  { para: '/pacientes', rotulo: 'Pacientes', icone: 'pacientes' },
  { para: '/orcamentos', rotulo: 'Orçamentos', icone: 'orcamentos' },
  { para: '/relatorios', rotulo: 'Resumo', icone: 'relatorios' },
]

const NAV_MAIS: ItemNav[] = [
  { para: '/caixa', rotulo: 'Caixa', icone: 'recibo' },
  { para: '/agenda', rotulo: 'Agenda completa', icone: 'agenda' },
  { para: '/financeiro', rotulo: 'Financeiro', icone: 'financeiro' },
  { para: '/configuracoes', rotulo: 'Configurações', icone: 'configuracoes' },
]

export function Layout() {
  const { state, acoes } = useStore()
  const { hoje } = useAgora()
  const avisar = useNotificacao()
  const [menuAberto, setMenuAberto] = useState(false)
  const local = useLocation()
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => setMenuAberto(false), [local.pathname])

  useEffect(() => {
    if (!menuAberto) return
    const aoClicar = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuAberto(false)
    }
    const aoTeclar = (e: KeyboardEvent) => e.key === 'Escape' && setMenuAberto(false)
    document.addEventListener('mousedown', aoClicar)
    document.addEventListener('keydown', aoTeclar)
    return () => {
      document.removeEventListener('mousedown', aoClicar)
      document.removeEventListener('keydown', aoTeclar)
    }
  }, [menuAberto])

  const dadosAntigos = state.geradoEm !== hoje

  return (
    <div className="app">
      <a className="pular" href="#conteudo">Pular para o conteúdo</a>
      <header className="topo">
        <div className="topo-interno">
          <NavLink to="/" className="marca" aria-label={`Arcada, ${state.clinica.nome}`}>
            <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
              <rect width="32" height="32" rx="8" fill="currentColor" />
              <path d="M8 20c0-6 3.6-10 8-10s8 4 8 10" fill="none" stroke="var(--esmalte)" strokeWidth="2.4" strokeLinecap="round" />
              <circle cx="16" cy="21" r="2" fill="var(--gengiva)" />
            </svg>
            <span className="marca-nome">Arcada</span>
            <span className="marca-clinica">{state.clinica.nome}</span>
          </NavLink>

          <nav className="nav-principal" aria-label="Principal">
            <ul>
              {NAV_COMPUTADOR.map((item) => (
                <li key={item.para}>
                  <NavLink to={item.para} className="nav-link">
                    <Icone nome={item.icone} tamanho={18} />
                    {item.rotulo}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="topo-direita">
            <span className="usuario-atual texto-pequeno">
              <Icone nome="usuario" tamanho={16} />
              {state.usuarioAtual}
            </span>
            <NavLink to="/configuracoes" className="botao-icone nav-config" aria-label="Configurações" title="Configurações">
              <Icone nome="configuracoes" />
            </NavLink>
            <div className="menu-mais" ref={menuRef}>
              <button
                type="button"
                className="botao-icone"
                aria-expanded={menuAberto}
                aria-controls="menu-mais-lista"
                aria-label="Mais opções"
                onClick={() => setMenuAberto((v) => !v)}
              >
                <Icone nome="menu" />
              </button>
              {menuAberto && (
                <ul id="menu-mais-lista" className="menu-mais-lista">
                  {NAV_MAIS.map((item) => (
                    <li key={item.para}>
                      <NavLink to={item.para} className="menu-mais-link">
                        <Icone nome={item.icone} tamanho={18} />
                        {item.rotulo}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </header>

      {dadosAntigos && (
        <div className="faixa-dados" role="note">
          <span>Os dados de exemplo foram gerados em {formatarData(state.geradoEm)}. A agenda de hoje pode estar vazia.</span>
          <button
            type="button"
            className="botao botao--pequeno"
            onClick={() => {
              acoes.restaurarDadosExemplo()
              avisar('Dados de exemplo gerados para hoje')
            }}
          >
            Gerar para hoje
          </button>
        </div>
      )}

      <main id="conteudo" tabIndex={-1}>
        <Outlet />
      </main>

      <nav className="nav-inferior" aria-label="Principal (celular)">
        <ul>
          {NAV_CELULAR.map((item) => (
            <li key={item.para}>
              <NavLink to={item.para} className="nav-inferior-link">
                <Icone nome={item.icone} tamanho={22} />
                <span>{item.rotulo}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
