import { useEffect, useState, type FormEvent } from 'react'
import type { EstadoDente, RegistroDente } from '../../data/types'
import { ESTADO_DENTE_LABEL, nomeDente } from '../../data/regras'
import { formatarMomento } from '../../lib/datas'
import './DetalheDente.css'

interface Props {
  dente: number
  registro: RegistroDente | undefined
  aoSalvar: (dados: { estado: EstadoDente; titulo: string; detalhe: string }) => void
  aoFechar?: () => void
}

const ESTADOS: EstadoDente[] = ['higido', 'restaurado', 'canal', 'a_fazer', 'ausente']

/** Detalhe de um dente e formulário para mudar estado, título e detalhe. */
export function DetalheDente({ dente, registro, aoSalvar, aoFechar }: Props) {
  const [estado, setEstado] = useState<EstadoDente>('higido')
  const [titulo, setTitulo] = useState('')
  const [detalhe, setDetalhe] = useState('')
  const [salvo, setSalvo] = useState(false)

  useEffect(() => {
    setEstado(registro?.estado ?? 'higido')
    setTitulo(registro?.titulo ?? '')
    setDetalhe(registro?.detalhe ?? '')
    setSalvo(false)
  }, [dente, registro])

  function enviar(e: FormEvent) {
    e.preventDefault()
    aoSalvar({ estado, titulo: titulo.trim(), detalhe: detalhe.trim() })
    setSalvo(true)
  }

  const estadoAtual = registro?.estado ?? 'higido'

  return (
    <div className="detalhe-dente">
      <header className="dd-cabecalho">
        <span className={`dd-numero dente--${estadoAtual}`}>{dente}</span>
        <div>
          <h3>{nomeDente(dente)}</h3>
          <p className="texto-pequeno texto-suave">
            {ESTADO_DENTE_LABEL[estadoAtual]}
            {registro && ` · atualizado em ${formatarMomento(registro.atualizadoEm)}`}
          </p>
        </div>
        {aoFechar && (
          <button type="button" className="botao botao--fantasma botao--pequeno dd-fechar" onClick={aoFechar}>
            Fechar
          </button>
        )}
      </header>

      {registro && (registro.titulo || registro.detalhe) && (
        <div className="dd-atual">
          {registro.titulo && <strong>{registro.titulo}</strong>}
          {registro.detalhe && <p>{registro.detalhe}</p>}
        </div>
      )}

      <form onSubmit={enviar} className="dd-form">
        <fieldset className="dd-estados">
          <legend>Estado</legend>
          {ESTADOS.map((e) => (
            <label key={e} className={`dd-estado ${estado === e ? 'dd-estado--ativo' : ''}`}>
              <input
                type="radio"
                name={`estado-${dente}`}
                value={e}
                checked={estado === e}
                onChange={() => { setEstado(e); setSalvo(false) }}
              />
              <span className={`dd-amostra dente--${e}`} aria-hidden="true"><span className="dente-coroa" /></span>
              {ESTADO_DENTE_LABEL[e]}
            </label>
          ))}
        </fieldset>
        <div className="campo">
          <label htmlFor={`dd-titulo-${dente}`}>Título</label>
          <input
            id={`dd-titulo-${dente}`}
            value={titulo}
            onChange={(ev) => { setTitulo(ev.target.value); setSalvo(false) }}
            placeholder="Ex.: Restauração em resina"
          />
        </div>
        <div className="campo">
          <label htmlFor={`dd-detalhe-${dente}`}>Detalhe</label>
          <textarea
            id={`dd-detalhe-${dente}`}
            value={detalhe}
            onChange={(ev) => { setDetalhe(ev.target.value); setSalvo(false) }}
            placeholder="Faces, material, observações"
          />
        </div>
        <div className="linha-acoes">
          <button type="submit" className="botao botao--primario">Salvar dente {dente}</button>
          {salvo && <span className="texto-pequeno dd-salvo" role="status">Salvo</span>}
        </div>
      </form>
    </div>
  )
}
