import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { normalizar } from '../lib/formato'
import { Icone } from './Icone'
import './CampoBusca.css'

export interface OpcaoBusca {
  valor: string
  rotulo: string
  /** Texto menor ao lado (ex.: CPF, duração). Também entra na busca. */
  detalhe?: string
  /** Texto extra que só serve para a busca. */
  busca?: string
}

interface Props {
  id: string
  valor: string
  opcoes: OpcaoBusca[]
  aoEscolher: (valor: string) => void
  placeholder?: string
  /** Botão no fim da lista, ex.: cadastrar paciente com o nome digitado. */
  acaoExtra?: { rotulo: (termo: string) => string; aoClicar: (termo: string) => void }
  invalido?: boolean
  /** Esvazia o campo depois de escolher (para adicionar vários itens seguidos). */
  limparAoEscolher?: boolean
}

const LIMITE = 60

function combina(opcao: OpcaoBusca, termo: string, digitos: string): boolean {
  if (!termo) return true
  const texto = normalizar(`${opcao.rotulo} ${opcao.detalhe ?? ''} ${opcao.busca ?? ''}`)
  if (termo.split(' ').every((parte) => texto.includes(parte))) return true
  // Números digitados sem pontuação também acham CPF, telefone etc.
  return digitos.length >= 3 && texto.replace(/\D/g, '').includes(digitos)
}

/**
 * Campo de escolha em que dá para digitar e filtrar (padrão "combobox" com lista).
 * Setas sobem e descem, Enter escolhe, Esc desiste.
 */
export function CampoBusca({ id, valor, opcoes, aoEscolher, placeholder = 'Digite para buscar', acaoExtra, invalido, limparAoEscolher = false }: Props) {
  const idLista = useId()
  const escolhida = opcoes.find((o) => o.valor === valor)
  const [texto, setTexto] = useState(escolhida?.rotulo ?? '')
  const [aberto, setAberto] = useState(false)
  const [editando, setEditando] = useState(false)
  const [ativo, setAtivo] = useState(0)
  const listaRef = useRef<HTMLUListElement>(null)

  // Mantém o texto igual à opção escolhida quando ela muda por fora.
  useEffect(() => {
    if (!editando) setTexto(escolhida?.rotulo ?? '')
  }, [escolhida?.rotulo, editando])

  const termo = editando ? normalizar(texto) : ''
  const digitos = editando ? texto.replace(/\D/g, '') : ''
  const filtradas = useMemo(
    () => opcoes.filter((o) => combina(o, termo, digitos)),
    [opcoes, termo, digitos],
  )
  const visiveis = filtradas.slice(0, LIMITE)
  const temAcao = Boolean(acaoExtra && editando && texto.trim())
  const total = visiveis.length + (temAcao ? 1 : 0)

  useEffect(() => {
    listaRef.current?.querySelector(`[data-indice="${ativo}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [ativo])

  function abrir() {
    setAberto(true)
    const i = visiveis.findIndex((o) => o.valor === valor)
    setAtivo(Math.max(0, i))
  }

  function fechar() {
    setAberto(false)
    setEditando(false)
    setTexto(escolhida?.rotulo ?? '')
  }

  function escolher(opcao: OpcaoBusca) {
    aoEscolher(opcao.valor)
    setTexto(limparAoEscolher ? '' : opcao.rotulo)
    setEditando(false)
    setAberto(false)
  }

  function executarAcao() {
    if (!acaoExtra) return
    const t = texto.trim()
    fechar()
    acaoExtra.aoClicar(t)
  }

  function teclado(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!aberto) {
        abrir()
        return
      }
      if (total === 0) return
      setAtivo((a) => (e.key === 'ArrowDown' ? (a + 1) % total : (a - 1 + total) % total))
    } else if (e.key === 'Enter') {
      if (!aberto) return
      e.preventDefault()
      if (ativo < visiveis.length) {
        const o = visiveis[ativo]
        if (o) escolher(o)
      } else if (temAcao) {
        executarAcao()
      }
    } else if (e.key === 'Escape') {
      if (aberto) {
        // Não deixa o Esc fechar o painel inteiro: só fecha a lista.
        e.preventDefault()
        e.stopPropagation()
        fechar()
      }
    } else if (e.key === 'Tab') {
      if (aberto) fechar()
    }
  }

  const idAtivo = aberto && total > 0 ? `${idLista}-${ativo}` : undefined

  return (
    <div className="campo-busca">
      <div className="campo-busca-caixa">
        <Icone nome="busca" tamanho={18} className="campo-busca-lupa" />
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={aberto}
          aria-controls={idLista}
          aria-autocomplete="list"
          aria-activedescendant={idAtivo}
          aria-invalid={invalido || undefined}
          autoComplete="off"
          placeholder={placeholder}
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value)
            setEditando(true)
            setAberto(true)
            setAtivo(0)
          }}
          onFocus={(e) => e.target.select()}
          onClick={() => (aberto ? undefined : abrir())}
          onKeyDown={teclado}
          onBlur={fechar}
        />
        <button
          type="button"
          className="campo-busca-seta"
          tabIndex={-1}
          aria-hidden="true"
          onMouseDown={(e) => {
            e.preventDefault()
            if (aberto) fechar()
            else {
              document.getElementById(id)?.focus()
              abrir()
            }
          }}
        >
          <Icone nome="direita" tamanho={16} />
        </button>
      </div>

      {aberto && (
        <ul id={idLista} role="listbox" className="campo-busca-lista" ref={listaRef}>
          {visiveis.map((o, i) => (
            <li
              key={o.valor || '_vazio'}
              id={`${idLista}-${i}`}
              data-indice={i}
              role="option"
              aria-selected={o.valor === valor}
              className={`campo-busca-opcao ${i === ativo ? 'campo-busca-opcao--ativa' : ''}`}
              onMouseDown={(e) => {
                e.preventDefault()
                escolher(o)
              }}
              onMouseEnter={() => setAtivo(i)}
            >
              <span>{o.rotulo}</span>
              {o.detalhe && <span className="campo-busca-detalhe">{o.detalhe}</span>}
            </li>
          ))}
          {visiveis.length === 0 && <li className="campo-busca-vazio" role="presentation">Nada encontrado para "{texto.trim()}"</li>}
          {filtradas.length > LIMITE && (
            <li className="campo-busca-vazio" role="presentation">Mais {filtradas.length - LIMITE} resultados: continue digitando</li>
          )}
          {temAcao && acaoExtra && (
            <li
              id={`${idLista}-${visiveis.length}`}
              data-indice={visiveis.length}
              role="option"
              aria-selected={false}
              className={`campo-busca-opcao campo-busca-acao ${ativo === visiveis.length ? 'campo-busca-opcao--ativa' : ''}`}
              onMouseDown={(e) => {
                e.preventDefault()
                executarAcao()
              }}
              onMouseEnter={() => setAtivo(visiveis.length)}
            >
              <Icone nome="mais" tamanho={16} /> {acaoExtra.rotulo(texto.trim())}
            </li>
          )}
        </ul>
      )}
      <span className="visualmente-oculto" role="status" aria-live="polite">
        {aberto && editando ? `${filtradas.length} ${filtradas.length === 1 ? 'resultado' : 'resultados'}` : ''}
      </span>
    </div>
  )
}
