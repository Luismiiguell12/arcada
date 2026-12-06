import { useEffect, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import type { Paciente } from '../data/types'
import { useStore } from '../data/store'
import {
  ESTADO_DENTE_LABEL, faltasDoPaciente, FORMA_VENDA_LABEL, nomeDente, situacaoParcela, TODOS_DENTES, totalOrcamento, ultimaVisita,
} from '../data/regras'
import { useAgora, useMidia, MIDIA_CELULAR } from '../lib/useAgora'
import { useTitulo } from '../lib/useTitulo'
import { formatarData, formatarDataCurta, formatarHoraMomento, formatarMomento, idade } from '../lib/datas'
import { brl } from '../lib/formato'
import { Icone } from '../components/Icone'
import { AlertasSaude, PilulaEtapa, PilulaSituacao, PilulaStatus } from '../components/Pilulas'
import { LegendaOdontograma, Odontograma } from '../components/odontograma/Odontograma'
import { DetalheDente } from '../components/odontograma/DetalheDente'
import { NaoEncontrada } from './NaoEncontrada'
import { CampoBusca } from '../components/CampoBusca'
import { opcoesDentes } from '../components/opcoesBusca'
import './Prontuario.css'

const ABAS = [
  { id: 'odontograma', rotulo: 'Odontograma' },
  { id: 'evolucao', rotulo: 'Evolução' },
  { id: 'dados', rotulo: 'Dados' },
  { id: 'acessos', rotulo: 'Acessos' },
] as const

type Aba = (typeof ABAS)[number]['id']

export function Prontuario() {
  const { id = '' } = useParams()
  const { state, acoes } = useStore()
  const { hoje } = useAgora()
  const [params, setParams] = useSearchParams()
  const paciente = state.pacientes.find((p) => p.id === id)
  useTitulo(paciente ? `${paciente.nome} · Prontuário` : 'Prontuário')

  // Log de acesso (LGPD): cada abertura do prontuário é registrada.
  useEffect(() => {
    if (paciente) acoes.registrarAcesso(paciente.id)
  }, [paciente?.id, acoes])

  if (!paciente) return <NaoEncontrada />

  const abaParam = params.get('aba')
  const aba: Aba = ABAS.some((a) => a.id === abaParam) ? (abaParam as Aba) : 'odontograma'
  const irParaAba = (nova: Aba) => setParams(nova === 'odontograma' ? {} : { aba: nova }, { replace: true })

  function teclaAbas(e: KeyboardEvent<HTMLDivElement>) {
    const i = ABAS.findIndex((a) => a.id === aba)
    let prox = -1
    if (e.key === 'ArrowRight') prox = (i + 1) % ABAS.length
    if (e.key === 'ArrowLeft') prox = (i - 1 + ABAS.length) % ABAS.length
    if (e.key === 'Home') prox = 0
    if (e.key === 'End') prox = ABAS.length - 1
    if (prox >= 0) {
      e.preventDefault()
      irParaAba(ABAS[prox]!.id)
      document.getElementById(`aba-${ABAS[prox]!.id}`)?.focus()
    }
  }

  const faltas = faltasDoPaciente(state.consultas, paciente.id)

  return (
    <div className="pagina">
      <Link to="/pacientes" className="voltar texto-pequeno">
        <Icone nome="esquerda" tamanho={16} /> Pacientes
      </Link>

      <header className="pront-cabecalho">
        <div className="pront-identidade">
          <h1>{paciente.nome}</h1>
          <p>
            {paciente.nascimento ? `${idade(paciente.nascimento, hoje)} anos` : 'Idade não informada'}
            <span aria-hidden="true"> · </span><span className="visualmente-oculto">, </span>
            {paciente.convenio ?? 'Particular'}
            <span aria-hidden="true"> · </span><span className="visualmente-oculto">, </span>
            {paciente.telefone}
          </p>
        </div>
        {(paciente.alertas.length > 0 || faltas >= 2) && (
          <div className="pront-alertas">
            <AlertasSaude alertas={paciente.alertas} />
            {faltas >= 2 && <span className="pilula">{faltas} faltas</span>}
          </div>
        )}
      </header>

      <div className="abas" role="tablist" aria-label="Seções do prontuário" onKeyDown={teclaAbas}>
        {ABAS.map((a) => (
          <button
            key={a.id}
            id={`aba-${a.id}`}
            type="button"
            role="tab"
            aria-selected={aba === a.id}
            aria-controls={`painel-${a.id}`}
            tabIndex={aba === a.id ? 0 : -1}
            className="aba"
            onClick={() => irParaAba(a.id)}
          >
            {a.rotulo}
          </button>
        ))}
      </div>

      <div id={`painel-${aba}`} role="tabpanel" aria-labelledby={`aba-${aba}`} className="pront-painel">
        {aba === 'odontograma' && <AbaOdontograma paciente={paciente} />}
        {aba === 'evolucao' && <AbaEvolucao paciente={paciente} />}
        {aba === 'dados' && <AbaDados paciente={paciente} hoje={hoje} />}
        {aba === 'acessos' && <AbaAcessos paciente={paciente} />}
      </div>
    </div>
  )
}

function AbaOdontograma({ paciente }: { paciente: Paciente }) {
  const { state, acoes } = useStore()
  const celular = useMidia(MIDIA_CELULAR)
  const [selecionado, setSelecionado] = useState<number | null>(null)
  const registros = state.odontogramas[paciente.id] ?? {}
  const comRegistro = TODOS_DENTES.filter((n) => registros[String(n)])

  return (
    <div className="pront-odonto">
      <section className="superficie" aria-label="Odontograma">
        <Odontograma
          registros={registros}
          selecionado={selecionado}
          aoSelecionar={(n) => setSelecionado((atual) => (atual === n ? null : n))}
          compacto={celular}
          rotulo={`Odontograma de ${paciente.nome}`}
        />
        <LegendaOdontograma />
      </section>

      <div className="pront-odonto-lateral">
        <section className="superficie" aria-live="polite">
          {selecionado ? (
            <DetalheDente
              dente={selecionado}
              registro={registros[String(selecionado)]}
              aoSalvar={(dados) => acoes.atualizarDente(paciente.id, selecionado, dados)}
              aoFechar={() => setSelecionado(null)}
            />
          ) : (
            <div className="pront-dica">
              <Icone nome="dente" tamanho={28} />
              <p>Toque em um dente para ver o detalhe e mudar o estado.</p>
            </div>
          )}
        </section>

        <section className="superficie" aria-labelledby="dentes-registro">
          <h2 id="dentes-registro" className="pront-subtitulo">Dentes com registro</h2>
          {comRegistro.length === 0 ? (
            <p className="texto-pequeno texto-suave">Todos os dentes estão hígidos.</p>
          ) : (
            <ul className="lista-separada">
              {comRegistro.map((n) => {
                const r = registros[String(n)]!
                return (
                  <li key={n}>
                    <button type="button" className="dente-linha" onClick={() => setSelecionado(n)} aria-pressed={selecionado === n}>
                      <span className={`dente-linha-num dente--${r.estado}`}>{n}</span>
                      <span className="dente-linha-texto">
                        <strong>{r.titulo || ESTADO_DENTE_LABEL[r.estado]}</strong>
                        <span className="texto-pequeno texto-suave">{ESTADO_DENTE_LABEL[r.estado]} · {nomeDente(n)}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}

function AbaEvolucao({ paciente }: { paciente: Paciente }) {
  const { state, acoes } = useStore()
  const dentistaDoUsuario = state.dentistas.find((d) => d.nome === state.usuarioAtual)
  const [dente, setDente] = useState('')
  const [dentistaId, setDentistaId] = useState(dentistaDoUsuario?.id ?? state.dentistas[0]?.id ?? '')
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const evolucoes = state.evolucoes.filter((e) => e.pacienteId === paciente.id).sort((a, b) => b.em.localeCompare(a.em))

  function enviar(e: FormEvent) {
    e.preventDefault()
    if (texto.trim().length < 5) {
      setErro('Descreva o atendimento (pelo menos 5 caracteres).')
      return
    }
    acoes.adicionarEvolucao(paciente.id, { dente: dente ? Number(dente) : null, dentistaId, texto: texto.trim() })
    setTexto('')
    setDente('')
    setErro(null)
  }

  return (
    <div className="pront-evolucao">
      <section className="superficie" aria-labelledby="evo-nova">
        <h2 id="evo-nova" className="pront-subtitulo">Nova evolução</h2>
        <form className="grade-form" onSubmit={enviar} noValidate>
          <div className="campo">
            <label htmlFor="evo-dente">Dente</label>
            <CampoBusca
              id="evo-dente"
              valor={dente}
              opcoes={opcoesDentes('Geral (sem dente)')}
              placeholder="Número ou nome"
              aoEscolher={setDente}
            />
          </div>
          <div className="campo">
            <label htmlFor="evo-dentista">Dentista</label>
            <select id="evo-dentista" value={dentistaId} onChange={(e) => setDentistaId(e.target.value)}>
              {state.dentistas.map((d) => <option key={d.id} value={d.id}>{d.nome}</option>)}
            </select>
          </div>
          <div className="campo inteiro">
            <label htmlFor="evo-texto">O que foi feito</label>
            <textarea id="evo-texto" value={texto} onChange={(e) => { setTexto(e.target.value); setErro(null) }} aria-describedby="evo-ajuda" />
            <span id="evo-ajuda" className="campo-ajuda">Depois de salva, a evolução não pode ser editada nem apagada.</span>
          </div>
          {erro && <p className="erro inteiro" role="alert"><Icone nome="alerta" tamanho={18} />{erro}</p>}
          <div className="inteiro"><button type="submit" className="botao botao--primario">Salvar evolução</button></div>
        </form>
      </section>

      <section className="superficie" aria-labelledby="evo-lista">
        <h2 id="evo-lista" className="pront-subtitulo">Histórico ({evolucoes.length})</h2>
        {evolucoes.length === 0 ? (
          <p className="texto-pequeno texto-suave">Nenhuma evolução registrada.</p>
        ) : (
          <ol className="evo-lista">
            {evolucoes.map((e) => {
              const den = state.dentistas.find((d) => d.id === e.dentistaId)
              return (
                <li key={e.id} className="evo-item">
                  <div className="evo-meta texto-pequeno">
                    <time dateTime={e.em}>{formatarMomento(e.em)}</time>
                    <span>{den?.nome}</span>
                    {e.dente && <span className="pilula">Dente {e.dente}</span>}
                  </div>
                  <p>{e.texto}</p>
                </li>
              )
            })}
          </ol>
        )}
      </section>
    </div>
  )
}

function AbaDados({ paciente, hoje }: { paciente: Paciente; hoje: string }) {
  const { state } = useStore()
  const consultas = state.consultas
    .filter((c) => c.pacienteId === paciente.id)
    .sort((a, b) => (b.data + b.hora).localeCompare(a.data + a.hora))
  const orcamentos = state.orcamentos.filter((o) => o.pacienteId === paciente.id)
  const parcelas = state.parcelas.filter((p) => p.pacienteId === paciente.id).sort((a, b) => a.vencimento.localeCompare(b.vencimento))
  const ultima = ultimaVisita(state.consultas, paciente.id, hoje)
  const vendas = state.vendas.filter((v) => v.pacienteId === paciente.id).sort((a, b) => b.em.localeCompare(a.em))
  const nomeDentista = (id: string) => state.dentistas.find((d) => d.id === id)?.nome ?? ''

  return (
    <div className="pront-dados">
      <section className="superficie" aria-labelledby="dados-pessoais">
        <h2 id="dados-pessoais" className="pront-subtitulo">Dados pessoais</h2>
        <dl className="dados-lista">
          <div><dt>Nome</dt><dd>{paciente.nome}</dd></div>
          <div><dt>CPF</dt><dd>{paciente.cpf ?? 'Não informado'}</dd></div>
          <div><dt>Nascimento</dt><dd>{paciente.nascimento ? formatarData(paciente.nascimento) : 'Não informado'}</dd></div>
          <div><dt>Telefone</dt><dd><a href={`tel:${paciente.telefone.replace(/\D/g, '')}`}>{paciente.telefone}</a></dd></div>
          <div><dt>Convênio</dt><dd>{paciente.convenio ?? 'Particular'}</dd></div>
          <div><dt>Como conheceu</dt><dd>{paciente.origem}</dd></div>
          <div><dt>Cliente desde</dt><dd>{formatarData(paciente.criadoEm)}</dd></div>
          <div><dt>Última visita</dt><dd>{ultima ? formatarData(ultima) : '—'}</dd></div>
        </dl>
        <h3 className="pront-subtitulo" style={{ marginTop: 24 }}>Saúde</h3>
        {paciente.alertas.length ? <AlertasSaude alertas={paciente.alertas} /> : <p className="texto-pequeno texto-suave">Sem alertas de saúde.</p>}
      </section>

      <section className="superficie" aria-labelledby="dados-consultas">
        <h2 id="dados-consultas" className="pront-subtitulo">Consultas ({consultas.length})</h2>
        {consultas.length === 0 ? <p className="texto-pequeno texto-suave">Nenhuma consulta.</p> : (
          <ul className="lista-separada dados-consultas">
            {consultas.slice(0, 12).map((c) => {
              const proc = state.procedimentos.find((p) => p.id === c.procedimentoId)
              const den = state.dentistas.find((d) => d.id === c.dentistaId)
              return (
                <li key={c.id}>
                  <span className="numero">{formatarDataCurta(c.data)} {c.hora}</span>
                  <span>{proc?.nome} <span className="texto-suave">· {den?.nome}</span></span>
                  <PilulaStatus status={c.status} />
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className="superficie" aria-labelledby="dados-orc">
        <h2 id="dados-orc" className="pront-subtitulo">Orçamentos e pagamentos</h2>
        {orcamentos.length === 0 && <p className="texto-pequeno texto-suave">Nenhum orçamento.</p>}
        <ul className="lista-separada">
          {orcamentos.map((o) => (
            <li key={o.id} className="dados-orc">
              <Link to={`/orcamentos/${o.id}`}>Orçamento nº {o.numero}</Link>
              <PilulaEtapa etapa={o.etapa} />
              <span className="numero">{brl(totalOrcamento(o))}</span>
            </li>
          ))}
        </ul>
        {parcelas.length > 0 && (
          <ul className="lista-separada" style={{ marginTop: 16 }}>
            {parcelas.map((p) => (
              <li key={p.id} className="dados-orc texto-pequeno">
                <span>{p.descricao} · {p.numero}/{p.total} · {formatarDataCurta(p.vencimento)}</span>
                <PilulaSituacao situacao={situacaoParcela(p, hoje)} />
                <span className="numero">{brl(p.valor)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="superficie" aria-labelledby="dados-caixa">
        <div className="secao-titulo">
          <h2 id="dados-caixa" className="pront-subtitulo">Pagamentos no caixa ({vendas.length})</h2>
          <Link to="/caixa" className="botao botao--pequeno">
            <Icone nome="recibo" tamanho={16} /> Abrir o caixa
          </Link>
        </div>
        {vendas.length === 0 ? <p className="texto-pequeno texto-suave">Nenhum pagamento no caixa.</p> : (
          <ul className="lista-separada">
            {vendas.map((v) => (
              <li key={v.id} className="dados-venda">
                <div className="dados-venda-cab">
                  <span className="numero texto-pequeno">{formatarData(v.data)} · {formatarHoraMomento(v.em)} · nº {v.numero}</span>
                  <strong className="numero">{brl(v.total)}</strong>
                </div>
                <span className="texto-pequeno">
                  {v.itens.map((i) => `${i.quantidade > 1 ? `${i.quantidade}× ` : ''}${i.descricao} (${nomeDentista(i.dentistaId)})`).join(' · ')}
                </span>
                <span className="texto-pequeno texto-suave">
                  {FORMA_VENDA_LABEL[v.forma]}{v.forma === 'credito' && v.parcelas > 1 ? ` em ${v.parcelas}x` : ''} · recebido por {v.recebidoPor}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function AbaAcessos({ paciente }: { paciente: Paciente }) {
  const { state } = useStore()
  const acessos = state.acessos.filter((a) => a.pacienteId === paciente.id).sort((a, b) => b.em.localeCompare(a.em))
  return (
    <section className="superficie" aria-labelledby="acessos-titulo">
      <div className="secao-titulo">
        <h2 id="acessos-titulo">Registro de acessos</h2>
        <span className="pilula"><Icone nome="escudo" tamanho={14} /> LGPD</span>
      </div>
      <p className="texto-pequeno texto-suave" style={{ marginBottom: 16 }}>
        Cada abertura deste prontuário fica registrada com quem abriu e quando. O registro não pode ser apagado.
      </p>
      <table className="tabela tabela--responsiva">
        <thead><tr><th>Quando</th><th>Quem</th></tr></thead>
        <tbody>
          {acessos.map((a) => (
            <tr key={a.id}>
              <td className="numero">{formatarMomento(a.em)}</td>
              <td>{a.usuario}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
