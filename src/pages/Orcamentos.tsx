import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { EtapaOrcamento } from '../data/types'
import { useStore } from '../data/store'
import { DIAS_ALERTA_SEM_RESPOSTA, diasSemResposta, ETAPA_LABEL, ETAPAS, totalOrcamento } from '../data/regras'
import { useAgora } from '../lib/useAgora'
import { useTitulo } from '../lib/useTitulo'
import { formatarData } from '../lib/datas'
import { brl } from '../lib/formato'
import { Icone } from '../components/Icone'
import { PilulaEtapa } from '../components/Pilulas'
import { Painel } from '../components/Painel'
import { CampoBusca } from '../components/CampoBusca'
import { opcoesPacientes } from '../components/opcoesBusca'
import './Orcamentos.css'

export function Orcamentos() {
  useTitulo('Orçamentos')
  const { state } = useStore()
  const { hoje } = useAgora()
  const [filtro, setFiltro] = useState<EtapaOrcamento | 'todos'>('todos')
  const [novoAberto, setNovoAberto] = useState(false)

  const lista = state.orcamentos
    .filter((o) => filtro === 'todos' || o.etapa === filtro)
    .sort((a, b) => b.numero - a.numero)
  const total = lista.reduce((s, o) => s + totalOrcamento(o), 0)

  return (
    <div className="pagina">
      <div className="pagina-cabecalho">
        <div>
          <h1>Orçamentos</h1>
          <p>{lista.length} {lista.length === 1 ? 'orçamento' : 'orçamentos'} · {brl(total)}</p>
        </div>
        <button type="button" className="botao botao--primario" onClick={() => setNovoAberto(true)}>
          <Icone nome="mais" tamanho={18} /> Novo orçamento
        </button>
      </div>

      <div className="segmentado orc-filtros" role="group" aria-label="Filtrar por etapa">
        {(['todos', ...ETAPAS] as const).map((e) => {
          const qtd = e === 'todos' ? state.orcamentos.length : state.orcamentos.filter((o) => o.etapa === e).length
          return (
            <button key={e} type="button" aria-pressed={filtro === e} onClick={() => setFiltro(e)}>
              {e === 'todos' ? 'Todos' : ETAPA_LABEL[e]} <span className="orc-filtro-qtd">{qtd}</span>
            </button>
          )
        })}
      </div>

      <div className="superficie">
        {lista.length === 0 ? (
          <p className="vazio">Nenhum orçamento nesta etapa.</p>
        ) : (
          <table className="tabela tabela--responsiva orc-tabela">
            <thead>
              <tr><th>Nº</th><th>Paciente</th><th>Dentista</th><th>Etapa</th><th className="direita">Total</th></tr>
            </thead>
            <tbody>
              {lista.map((o) => {
                const pac = state.pacientes.find((p) => p.id === o.pacienteId)
                const den = state.dentistas.find((d) => d.id === o.dentistaId)
                const dias = diasSemResposta(o, hoje)
                const atrasado = dias !== null && dias > DIAS_ALERTA_SEM_RESPOSTA
                return (
                  <tr key={o.id}>
                    <td className="numero"><Link to={`/orcamentos/${o.id}`} className="orc-link">nº {o.numero}</Link></td>
                    <td>
                      <Link to={`/orcamentos/${o.id}`} className="orc-paciente">{pac?.nome}</Link>
                      <span className="texto-pequeno texto-suave orc-data">Criado em {formatarData(o.criadoEm)}</span>
                    </td>
                    <td data-rotulo="Dentista">{den?.nome}</td>
                    <td>
                      <span className="orc-etapa">
                        <PilulaEtapa etapa={o.etapa} />
                        {atrasado && (
                          <span className="pilula pilula--gengiva" title="Enviado sem resposta">
                            <Icone nome="alerta" tamanho={12} /> {dias} dias sem resposta
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="direita numero orc-total">{brl(totalOrcamento(o))}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      <NovoOrcamento aberto={novoAberto} aoFechar={() => setNovoAberto(false)} />
    </div>
  )
}

function NovoOrcamento({ aberto, aoFechar }: { aberto: boolean; aoFechar: () => void }) {
  const { state, acoes } = useStore()
  const navegar = useNavigate()
  const [pacienteId, setPacienteId] = useState('')
  const [dentistaId, setDentistaId] = useState(state.dentistas[0]?.id ?? '')
  const [erro, setErro] = useState('')

  function enviar(e: FormEvent) {
    e.preventDefault()
    if (!pacienteId) {
      setErro('Escolha o paciente.')
      return
    }
    const id = acoes.criarOrcamento(pacienteId, dentistaId)
    aoFechar()
    navegar(`/orcamentos/${id}`)
  }

  return (
    <Painel aberto={aberto} titulo="Novo orçamento" aoFechar={aoFechar} variante="centro">
      <form className="grade-form" onSubmit={enviar} noValidate>
        <div className="campo inteiro">
          <label htmlFor="no-paciente">Paciente</label>
          <CampoBusca
            id="no-paciente"
            valor={pacienteId}
            opcoes={opcoesPacientes(state.pacientes)}
            placeholder="Digite o nome, CPF ou telefone"
            aoEscolher={(v) => { setPacienteId(v); setErro('') }}
          />
        </div>
        <div className="campo inteiro">
          <label htmlFor="no-dentista">Dentista responsável</label>
          <select id="no-dentista" value={dentistaId} onChange={(e) => setDentistaId(e.target.value)}>
            {state.dentistas.map((d) => <option key={d.id} value={d.id}>{d.nome}</option>)}
          </select>
          <span className="campo-ajuda">Cada item pode ter outro dentista responsável.</span>
        </div>
        {erro && <p className="erro inteiro" role="alert"><Icone nome="alerta" tamanho={18} />{erro}</p>}
        <div className="inteiro linha-acoes">
          <button type="submit" className="botao botao--primario">Criar e adicionar itens</button>
          <button type="button" className="botao" onClick={aoFechar}>Cancelar</button>
        </div>
      </form>
    </Painel>
  )
}
