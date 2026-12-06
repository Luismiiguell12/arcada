import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import type { ItemEstoque, OrigemPaciente } from '../data/types'
import { useStore } from '../data/store'
import { AGENDA_FIM, AGENDA_INICIO, etapaAprovada, totalOrcamento, ultimaVisita } from '../data/regras'
import { useAgora } from '../lib/useAgora'
import { useTitulo } from '../lib/useTitulo'
import { diaMes, diasEntre, ehDiaUtil, formatarData, idade, somarDias } from '../lib/datas'
import { brl, num, pct } from '../lib/formato'
import { Icone } from '../components/Icone'
import { BotaoWhatsApp } from '../components/BotaoWhatsApp'
import { enderecoDoSistema, mensagens } from '../lib/whatsapp'
import { useNotificacao } from '../components/Notificacao'
import './Relatorios.css'

const JANELA = 30
const DIAS_RETORNO = 180

export function Relatorios() {
  useTitulo('Relatórios')
  const { state } = useStore()
  const { hoje } = useAgora()
  const inicio = somarDias(hoje, -JANELA)

  // ---- Indicadores ----
  const enviados = state.orcamentos.filter((o) => o.etapa !== 'criado')
  const aprovados = state.orcamentos.filter((o) => etapaAprovada(o.etapa))
  const taxaAprovacao = enviados.length ? aprovados.length / enviados.length : 0
  const ticketMedio = aprovados.length ? aprovados.reduce((s, o) => s + totalOrcamento(o), 0) / aprovados.length : 0

  const passadas = state.consultas.filter((c) => c.data >= inicio && c.data < hoje)
  const atendidas = passadas.filter((c) => c.status === 'concluido').length
  const faltas = passadas.filter((c) => c.status === 'faltou').length
  const taxaFaltas = atendidas + faltas ? faltas / (atendidas + faltas) : 0

  let diasUteis = 0
  for (let d = inicio; d < hoje; d = somarDias(d, 1)) if (ehDiaUtil(d)) diasUteis++
  const capacidade = diasUteis * state.dentistas.length * (AGENDA_FIM - AGENDA_INICIO)
  const ocupado = passadas.filter((c) => c.status !== 'cancelado').reduce((s, c) => s + c.duracao, 0)
  const ocupacao = capacidade ? ocupado / capacidade : 0

  // ---- Origem ----
  const origens = new Map<OrigemPaciente, number>()
  for (const p of state.pacientes) origens.set(p.origem, (origens.get(p.origem) ?? 0) + 1)
  const listaOrigens = [...origens.entries()].sort((a, b) => b[1] - a[1])
  const maiorOrigem = Math.max(1, ...listaOrigens.map(([, n]) => n))

  // ---- Satisfação ----
  const notas = state.pesquisas.map((p) => p.nota)
  const media = notas.length ? notas.reduce((s, n) => s + n, 0) / notas.length : 0
  const promotores = notas.filter((n) => n >= 9).length

  const abaixo = state.estoque.filter((i) => i.quantidade < i.minimo)

  return (
    <div className="pagina">
      <div className="pagina-cabecalho">
        <div>
          <h1>Relatórios</h1>
          <p>Calculados a partir dos dados da clínica. Agenda: últimos {JANELA} dias.</p>
        </div>
      </div>

      <section className="rel-indicadores" aria-label="Indicadores">
        <Indicador titulo="Aprovação de orçamentos" valor={pct(taxaAprovacao)} detalhe={`${aprovados.length} de ${enviados.length} enviados`} fracao={taxaAprovacao} />
        <Indicador titulo="Taxa de faltas" valor={pct(taxaFaltas)} detalhe={`${faltas} faltas em ${atendidas + faltas} consultas`} fracao={taxaFaltas} alerta={taxaFaltas > 0.1} />
        <Indicador titulo="Ocupação da agenda" valor={pct(ocupacao)} detalhe={`${num(ocupado / 60)} h de ${num(capacidade / 60)} h disponíveis`} fracao={ocupacao} />
        <Indicador titulo="Ticket médio" valor={brl(ticketMedio)} detalhe="por orçamento aprovado" />
      </section>

      <div className="rel-grade">
        <Retornos hoje={hoje} />

        <section className="superficie" aria-labelledby="rel-estoque">
          <div className="secao-titulo">
            <h2 id="rel-estoque">Estoque abaixo do mínimo</h2>
            {abaixo.length > 0 && <span className="pilula pilula--gengiva">{abaixo.length} itens</span>}
          </div>
          {abaixo.length === 0 ? (
            <p className="texto-pequeno texto-suave">Todos os itens estão acima do mínimo.</p>
          ) : (
            <ul className="lista-separada">
              {abaixo.map((i) => <LinhaEstoque key={i.id} item={i} />)}
            </ul>
          )}
        </section>

        <section className="superficie" aria-labelledby="rel-origem">
          <h2 id="rel-origem" className="rel-titulo">Origem dos pacientes</h2>
          <ul className="barras">
            {listaOrigens.map(([origem, n]) => (
              <li key={origem} className="barra-linha">
                <span>{origem}</span>
                <div className="barra-trilho" aria-hidden="true">
                  <div className="barra-preenchimento" style={{ width: `${(n / maiorOrigem) * 100}%` }} />
                </div>
                <span className="numero">{n} <span className="texto-suave">({pct(n / state.pacientes.length)})</span></span>
              </li>
            ))}
          </ul>
        </section>

        <section className="superficie" aria-labelledby="rel-satisfacao">
          <h2 id="rel-satisfacao" className="rel-titulo">Pesquisa de satisfação</h2>
          <div className="rel-nota">
            <strong className="numero">{num(media)}</strong>
            <span className="texto-suave">de 10</span>
          </div>
          <p className="texto-pequeno texto-suave">
            Nota média de {notas.length} respostas · {promotores} deram 9 ou 10
          </p>
          <ul className="rel-notas" aria-label="Distribuição das notas">
            {[10, 9, 8, 7].map((n) => {
              const qtd = notas.filter((x) => (n === 7 ? x <= 7 : x === n)).length
              return (
                <li key={n} className="barra-linha">
                  <span>{n === 7 ? '7 ou menos' : `Nota ${n}`}</span>
                  <div className="barra-trilho" aria-hidden="true">
                    <div className="barra-preenchimento" style={{ width: `${notas.length ? (qtd / notas.length) * 100 : 0}%` }} />
                  </div>
                  <span className="numero">{qtd}</span>
                </li>
              )
            })}
          </ul>
        </section>
      </div>
    </div>
  )
}

function Indicador({ titulo, valor, detalhe, fracao, alerta = false }: { titulo: string; valor: string; detalhe: string; fracao?: number; alerta?: boolean }) {
  return (
    <div className={`rel-indicador ${alerta ? 'rel-indicador--alerta' : ''}`}>
      <span className="rel-indicador-titulo">{titulo}</span>
      <strong className="numero">{valor}</strong>
      {fracao !== undefined && (
        <div className="barra-trilho" aria-hidden="true">
          <div className="barra-preenchimento" style={{ width: `${Math.min(1, fracao) * 100}%` }} />
        </div>
      )}
      <span className="texto-pequeno texto-suave">{detalhe}</span>
    </div>
  )
}

function Retornos({ hoje }: { hoje: string }) {
  const { state, acoes } = useStore()
  const amanha = somarDias(hoje, 1)

  const itens: { chave: string; pacienteId: string; tipo: 'retorno' | 'aniversario'; texto: string; ultima?: string }[] = []
  for (const p of state.pacientes) {
    if (p.nascimento && diaMes(p.nascimento) === diaMes(amanha)) {
      itens.push({ chave: `aniversario:${p.id}`, pacienteId: p.id, tipo: 'aniversario', texto: `Faz ${idade(p.nascimento, amanha)} anos amanhã` })
    }
    const ultima = ultimaVisita(state.consultas, p.id, hoje)
    const temFutura = state.consultas.some((c) => c.pacienteId === p.id && c.data >= hoje && c.status !== 'cancelado')
    if (ultima && !temFutura && diasEntre(ultima, hoje) > DIAS_RETORNO) {
      itens.push({ chave: `retorno:${p.id}`, pacienteId: p.id, tipo: 'retorno', texto: `Última visita em ${formatarData(ultima)} (${diasEntre(ultima, hoje)} dias)`, ultima })
    }
  }

  return (
    <section className="superficie" aria-labelledby="rel-retornos">
      <div className="secao-titulo">
        <h2 id="rel-retornos">Retornos para chamar</h2>
        <span className="pilula">{itens.length}</span>
      </div>
      <p className="texto-pequeno texto-suave rel-ajuda">Mais de {DIAS_RETORNO} dias sem visita e sem consulta marcada, ou aniversário amanhã.</p>
      {itens.length === 0 ? (
        <p className="texto-pequeno texto-suave">Ninguém para chamar hoje.</p>
      ) : (
        <ul className="lista-separada">
          {itens.map((i) => {
            const pac = state.pacientes.find((p) => p.id === i.pacienteId)
            const enviado = state.lembretes[i.chave]
            return (
              <li key={i.chave} className="rel-retorno">
                <span className={`rel-retorno-icone ${i.tipo === 'aniversario' ? 'rel-retorno-icone--aniv' : ''}`} aria-hidden="true">
                  <Icone nome={i.tipo === 'aniversario' ? 'bolo' : 'relogio'} tamanho={18} />
                </span>
                <div className="rel-retorno-texto">
                  <Link to={`/pacientes/${i.pacienteId}`}><strong>{pac?.nome}</strong></Link>
                  <span className="texto-pequeno texto-suave">{i.tipo === 'aniversario' ? 'Aniversário' : 'Retorno'} · {i.texto}</span>
                </div>
                {pac && (
                  <BotaoWhatsApp
                    telefone={pac.telefone}
                    para={pac.nome}
                    rotulo={i.tipo === 'aniversario' ? 'Mandar parabéns' : 'Enviar lembrete'}
                    enviadoEm={enviado}
                    aoEnviar={() => acoes.enviarLembrete(i.chave)}
                    mensagem={i.tipo === 'aniversario'
                      ? mensagens.aniversario({ paciente: pac.nome, clinica: state.clinica, amanha: true })
                      : mensagens.retorno({ paciente: pac.nome, clinica: state.clinica, ultimaVisita: i.ultima ?? hoje, linkAgendar: enderecoDoSistema('p/agendar') })}
                  />
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

function LinhaEstoque({ item }: { item: ItemEstoque }) {
  const { acoes } = useStore()
  const avisar = useNotificacao()
  const falta = item.minimo - item.quantidade
  const [qtd, setQtd] = useState(String(falta))
  const [erro, setErro] = useState('')

  function registrar(e: FormEvent) {
    e.preventDefault()
    const n = Number(qtd)
    if (!Number.isInteger(n) || n <= 0) {
      setErro('Digite uma quantidade inteira maior que zero.')
      return
    }
    acoes.registrarEntradaEstoque(item.id, n)
    setQtd(String(Math.max(1, falta - n)))
    avisar(`Entrada de ${n} ${item.unidade} registrada: ${item.nome}`)
    setErro('')
  }

  return (
    <li className="rel-estoque">
      <div className="rel-estoque-info">
        <strong>{item.nome}</strong>
        <span className="texto-pequeno">
          <span className="rel-estoque-qtd numero">{item.quantidade}</span>
          <span className="texto-suave"> de mínimo {item.minimo} {item.unidade}</span>
        </span>
        <div className="barra-trilho rel-estoque-barra" aria-hidden="true">
          <div className="barra-preenchimento" style={{ width: `${(item.quantidade / item.minimo) * 100}%` }} />
        </div>
      </div>
      <form className="rel-estoque-form" onSubmit={registrar} noValidate>
        <label htmlFor={`qtd-${item.id}`} className="visualmente-oculto">Quantidade que chegou de {item.nome}</label>
        <input id={`qtd-${item.id}`} type="number" min={1} inputMode="numeric" value={qtd} onChange={(e) => { setQtd(e.target.value); setErro('') }} />
        <button type="submit" className="botao botao--pequeno">Registrar entrada</button>
      </form>
      {erro && <p className="erro" role="alert">{erro}</p>}
    </li>
  )
}
