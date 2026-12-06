import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../data/store'
import { FORMA_LABEL, situacaoParcela, subtotalItem, type SituacaoParcela } from '../data/regras'
import { useAgora } from '../lib/useAgora'
import { useTitulo } from '../lib/useTitulo'
import { diasEntre, formatarData, mesmoMes, nomeMes, somarDias } from '../lib/datas'
import { brl, centavos, pct } from '../lib/formato'
import { Icone } from '../components/Icone'
import { BotaoWhatsApp } from '../components/BotaoWhatsApp'
import { mensagens } from '../lib/whatsapp'
import { PilulaSituacao } from '../components/Pilulas'
import { useNotificacao } from '../components/Notificacao'
import './Financeiro.css'

type Filtro = 'aberto' | 'vencida' | 'a_vencer' | 'paga' | 'todas'

const FILTROS: { id: Filtro; rotulo: string }[] = [
  { id: 'aberto', rotulo: 'Em aberto' },
  { id: 'vencida', rotulo: 'Em atraso' },
  { id: 'a_vencer', rotulo: 'A vencer' },
  { id: 'paga', rotulo: 'Pagas' },
  { id: 'todas', rotulo: 'Todas' },
]

const ORDEM: Record<SituacaoParcela, number> = { vencida: 0, a_vencer: 1, paga: 2 }

export function Financeiro() {
  useTitulo('Financeiro')
  const { state, acoes } = useStore()
  const { hoje } = useAgora()
  const avisar = useNotificacao()
  const [filtro, setFiltro] = useState<Filtro>('aberto')

  // ---- Números do mês ----
  // Parcelas de orçamento pagas + vendas do Caixa no mês (convênio fica de fora: o dinheiro vem depois, do convênio)
  const recebidoCaixa = state.vendas.filter((v) => mesmoMes(v.data, hoje) && v.forma !== 'convenio').reduce((s, v) => s + v.total, 0)
  const recebido = centavos(state.parcelas.filter((p) => p.pagoEm && mesmoMes(p.pagoEm, hoje)).reduce((s, p) => s + p.valor, 0) + recebidoCaixa)
  const aReceber = state.parcelas
    .filter((p) => !p.pagoEm && p.vencimento >= hoje && mesmoMes(p.vencimento, hoje))
    .reduce((s, p) => s + p.valor, 0)
  const vencidas = state.parcelas.filter((p) => situacaoParcela(p, hoje) === 'vencida')
  const emAtraso = vencidas.reduce((s, p) => s + p.valor, 0)
  const despesas = state.contas.filter((c) => c.pagaEm && mesmoMes(c.pagaEm, hoje)).reduce((s, c) => s + c.valor, 0)

  // ---- Parcelas ----
  const parcelas = state.parcelas
    .map((p) => ({ p, situacao: situacaoParcela(p, hoje) }))
    .filter(({ situacao }) => {
      if (filtro === 'todas') return true
      if (filtro === 'aberto') return situacao !== 'paga'
      return situacao === filtro
    })
    .sort((a, b) => ORDEM[a.situacao] - ORDEM[b.situacao] || (a.situacao === 'paga'
      ? (b.p.pagoEm ?? '').localeCompare(a.p.pagoEm ?? '')
      : a.p.vencimento.localeCompare(b.p.vencimento)))

  // ---- Produção por dentista (últimos 30 dias) ----
  // Conta o que foi cobrado no Caixa (pelo dentista de cada item) e, para as consultas
  // concluídas que ainda não passaram pelo Caixa, o valor de tabela do procedimento.
  const inicio = somarDias(hoje, -30)
  const vendas30 = state.vendas.filter((v) => v.data > inicio && v.data <= hoje)
  const consultasCobradas = new Set(state.vendas.map((v) => v.consultaId).filter(Boolean))
  const producao = state.dentistas.map((d) => {
    const doCaixa = vendas30.flatMap((v) => v.itens).filter((i) => i.dentistaId === d.id).reduce((s, i) => s + subtotalItem(i), 0)
    const semCaixa = state.consultas
      .filter((c) => c.dentistaId === d.id && c.status === 'concluido' && c.data > inicio && c.data <= hoje && !consultasCobradas.has(c.id))
      .reduce((s, c) => s + (state.procedimentos.find((p) => p.id === c.procedimentoId)?.preco ?? 0), 0)
    const valor = centavos(doCaixa + semCaixa)
    return { dentista: d, valor, doCaixa: centavos(doCaixa), repasse: valor * d.repasse }
  })
  const maiorProducao = Math.max(1, ...producao.map((x) => x.valor))
  const totalProducao = producao.reduce((s, x) => s + x.valor, 0)
  const totalRepasse = producao.reduce((s, x) => s + x.repasse, 0)

  // ---- Contas a pagar ----
  const contas = [...state.contas].sort((a, b) => Number(Boolean(a.pagaEm)) - Number(Boolean(b.pagaEm)) || a.vencimento.localeCompare(b.vencimento))

  return (
    <div className="pagina">
      <div className="pagina-cabecalho">
        <div>
          <h1>Financeiro</h1>
          <p>Resumo de {nomeMes(hoje)} de {hoje.slice(0, 4)}</p>
        </div>
      </div>

      <section className="fin-numeros" aria-label={`Números de ${nomeMes(hoje)}`}>
        <div className="fin-numero">
          <span className="fin-rotulo">Recebido no mês</span>
          <strong className="numero">{brl(recebido)}</strong>
          {recebidoCaixa > 0 && <span className="fin-detalhe texto-suave">{brl(recebidoCaixa)} pelo <Link to="/caixa">Caixa</Link></span>}
        </div>
        <div className="fin-numero">
          <span className="fin-rotulo">A receber no mês</span>
          <strong className="numero">{brl(aReceber)}</strong>
        </div>
        <div className="fin-numero fin-numero--alerta">
          <span className="fin-rotulo"><Icone nome="alerta" tamanho={16} /> Em atraso</span>
          <strong className="numero">{brl(emAtraso)}</strong>
          <span className="fin-detalhe">{vencidas.length} {vencidas.length === 1 ? 'parcela vencida' : 'parcelas vencidas'}</span>
        </div>
        <div className="fin-numero">
          <span className="fin-rotulo">Despesas pagas</span>
          <strong className="numero">{brl(despesas)}</strong>
        </div>
      </section>

      <div className="fin-corpo">
        <section className="superficie fin-parcelas" aria-labelledby="fin-parc">
          <div className="secao-titulo">
            <h2 id="fin-parc">Parcelas</h2>
            <div className="segmentado" role="group" aria-label="Filtrar parcelas">
              {FILTROS.map((f) => (
                <button key={f.id} type="button" aria-pressed={filtro === f.id} onClick={() => setFiltro(f.id)}>{f.rotulo}</button>
              ))}
            </div>
          </div>
          {parcelas.length === 0 ? (
            <p className="vazio">Nenhuma parcela neste filtro.</p>
          ) : (
            <table className="tabela tabela--responsiva">
              <thead>
                <tr>
                  <th>Paciente</th><th>Parcela</th><th>Vencimento</th><th>Forma</th><th>Situação</th>
                  <th className="direita">Valor</th><th><span className="visualmente-oculto">Ações</span></th>
                </tr>
              </thead>
              <tbody>
                {parcelas.map(({ p, situacao }) => {
                  const pac = state.pacientes.find((x) => x.id === p.pacienteId)
                  const atraso = situacao === 'vencida' ? diasEntre(p.vencimento, hoje) : 0
                  return (
                    <tr key={p.id} className={situacao === 'vencida' ? 'linha-vencida' : ''}>
                      <td><Link to={`/pacientes/${p.pacienteId}`} className="fin-paciente">{pac?.nome}</Link></td>
                      <td data-rotulo="Parcela">
                        {p.numero}/{p.total}
                        <span className="texto-suave texto-pequeno fin-desc">
                          {p.orcamentoId ? <Link to={`/orcamentos/${p.orcamentoId}`}>{p.descricao}</Link> : p.descricao}
                        </span>
                      </td>
                      <td data-rotulo="Vencimento" className="numero">
                        {formatarData(p.vencimento)}
                        {atraso > 0 && <span className="fin-atraso">{atraso} {atraso === 1 ? 'dia' : 'dias'} de atraso</span>}
                      </td>
                      <td data-rotulo="Forma">{FORMA_LABEL[p.forma]}</td>
                      <td><PilulaSituacao situacao={situacao} /></td>
                      <td className="direita numero fin-valor">{brl(p.valor)}</td>
                      <td className="celula-acoes">
                        {situacao === 'paga' ? (
                          <span className="texto-pequeno texto-suave">Paga em {formatarData(p.pagoEm!)}</span>
                        ) : (
                          <div className="linha-acoes fin-acoes">
                            <button
                              type="button"
                              className="botao botao--pequeno"
                              onClick={() => {
                                acoes.registrarPagamento(p.id)
                                avisar(`Pagamento de ${brl(p.valor)} registrado`)
                              }}
                            >
                              <Icone nome="check" tamanho={16} /> Registrar pagamento
                            </button>
                            {pac && (
                              <BotaoWhatsApp
                                telefone={pac.telefone}
                                para={pac.nome}
                                rotulo="Enviar cobrança"
                                enviadoEm={p.cobrancaEnviadaEm}
                                aoEnviar={() => acoes.enviarCobranca(p.id)}
                                mensagem={mensagens.cobranca({
                                  paciente: pac.nome, clinica: state.clinica, descricao: p.descricao, numero: p.numero, total: p.total,
                                  valor: p.valor, vencimento: p.vencimento, hoje,
                                })}
                              />
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </section>

        <div className="fin-lateral">
          <section className="superficie" aria-labelledby="fin-prod">
            <h2 id="fin-prod" className="fin-titulo">Produção por dentista</h2>
            <p className="texto-pequeno texto-suave fin-subtitulo">Últimos 30 dias: vendas do Caixa e consultas concluídas ainda não cobradas (pelo valor de tabela).</p>
            <ul className="fin-producao">
              {producao.map(({ dentista, valor, doCaixa, repasse }) => (
                <li key={dentista.id}>
                  <div className="fin-prod-linha">
                    <strong>{dentista.nome}</strong>
                    <span className="numero">{brl(valor)}</span>
                  </div>
                  <div className="barra-trilho" aria-hidden="true">
                    <div className="barra-preenchimento" style={{ width: `${(valor / maiorProducao) * 100}%` }} />
                  </div>
                  <p className="texto-pequeno texto-suave">Repasse de {pct(dentista.repasse)}: <span className="numero fin-repasse">{brl(repasse)}</span>{doCaixa > 0 ? <> · {brl(doCaixa)} pelo Caixa</> : null}</p>
                </li>
              ))}
            </ul>
            <dl className="fin-prod-total texto-pequeno">
              <div><dt>Produção total</dt><dd className="numero">{brl(totalProducao)}</dd></div>
              <div><dt>Total de repasses</dt><dd className="numero">{brl(totalRepasse)}</dd></div>
              <div><dt>Fica com a clínica</dt><dd className="numero">{brl(totalProducao - totalRepasse)}</dd></div>
            </dl>
          </section>

          <section className="superficie" aria-labelledby="fin-contas">
            <h2 id="fin-contas" className="fin-titulo">Contas a pagar</h2>
            <ul className="lista-separada">
              {contas.map((c) => {
                const vencida = !c.pagaEm && c.vencimento < hoje
                return (
                  <li key={c.id} className="fin-conta">
                    <div>
                      <strong>{c.descricao}</strong>
                      <p className="texto-pequeno texto-suave">
                        {c.categoria} · vence {formatarData(c.vencimento)}
                        {vencida && <span className="fin-atraso"> · vencida</span>}
                      </p>
                    </div>
                    <span className="numero fin-valor">{brl(c.valor)}</span>
                    {c.pagaEm ? (
                      <span className="pilula pilula--menta">Paga em {formatarData(c.pagaEm).slice(0, 5)}</span>
                    ) : (
                      <button
                        type="button"
                        className="botao botao--pequeno"
                        onClick={() => {
                          acoes.pagarConta(c.id)
                          avisar(`${c.descricao}: marcada como paga`)
                        }}
                      >
                        Marcar como paga
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        </div>
      </div>
    </div>
  )
}
