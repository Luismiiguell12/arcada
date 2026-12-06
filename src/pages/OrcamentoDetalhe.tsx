import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { Cobertura, ItemOrcamento, OpcaoLetra, Orcamento } from '../data/types'
import { useStore } from '../data/store'
import {
  ACAO_AVANCAR, DIAS_ALERTA_SEM_RESPOSTA, diasSemResposta, ETAPA_LABEL, ETAPAS, etapaAprovada, FORMA_LABEL,
  situacaoParcela, totaisOpcao, totalOrcamento,
} from '../data/regras'
import { useAgora } from '../lib/useAgora'
import { useTitulo } from '../lib/useTitulo'
import { formatarData, formatarDataCurta, formatarMomento } from '../lib/datas'
import { brl, novoId } from '../lib/formato'
import { Icone } from '../components/Icone'
import { BotaoWhatsApp } from '../components/BotaoWhatsApp'
import { mensagens } from '../lib/whatsapp'
import { AlertasSaude, PilulaEtapa, PilulaSituacao } from '../components/Pilulas'
import { useNotificacao } from '../components/Notificacao'
import { CondicoesPagamento } from '../components/orcamento/CondicoesPagamento'
import { CampoBusca } from '../components/CampoBusca'
import { opcoesDentes, opcoesProcedimentos } from '../components/opcoesBusca'
import { NaoEncontrada } from './NaoEncontrada'
import './OrcamentoDetalhe.css'

export function OrcamentoDetalhe() {
  const { id = '' } = useParams()
  const { state, acoes } = useStore()
  const { hoje } = useAgora()
  const avisar = useNotificacao()
  const orc = state.orcamentos.find((o) => o.id === id)
  useTitulo(orc ? `Orçamento nº ${orc.numero}` : 'Orçamento')
  if (!orc) return <NaoEncontrada />

  const pac = state.pacientes.find((p) => p.id === orc.pacienteId)
  const den = state.dentistas.find((d) => d.id === orc.dentistaId)
  const opcao = orc.opcoes[orc.opcaoEscolhida] ?? orc.opcoes.A
  const totais = totaisOpcao(opcao)
  const total = totalOrcamento(orc)
  const dias = diasSemResposta(orc, hoje)
  const aprovado = etapaAprovada(orc.etapa)
  const editavel = orc.etapa === 'criado'
  const caminhoPaciente = `${import.meta.env.BASE_URL}p/orcamento/${orc.id}`
  const linkPaciente = `${window.location.origin}${caminhoPaciente}`
  const parcelas = state.parcelas.filter((p) => p.orcamentoId === orc.id).sort((a, b) => a.numero - b.numero)
  const semItens = orc.opcoes.A.itens.length === 0

  async function copiarLink() {
    try {
      await navigator.clipboard.writeText(linkPaciente)
      avisar('Link copiado')
    } catch {
      window.prompt('Copie o link para o paciente:', linkPaciente)
    }
  }

  return (
    <div className="pagina">
      <Link to="/orcamentos" className="voltar texto-pequeno">
        <Icone nome="esquerda" tamanho={16} /> Orçamentos
      </Link>

      <div className="pagina-cabecalho">
        <div>
          <h1>Orçamento nº {orc.numero}</h1>
          <p>
            <Link to={`/pacientes/${orc.pacienteId}`}>{pac?.nome}</Link> · {den?.nome} · criado em {formatarData(orc.criadoEm)}
          </p>
        </div>
        <div className="linha-acoes">
          {pac && !semItens && (
            <BotaoWhatsApp
              telefone={pac.telefone}
              para={pac.nome}
              pequeno={false}
              primario
              rotulo="Enviar ao paciente"
              mensagem={mensagens.orcamento({ paciente: pac.nome, clinica: state.clinica, numero: orc.numero, link: linkPaciente })}
            />
          )}
          <button type="button" className="botao" onClick={copiarLink} disabled={semItens}>
            <Icone nome="copiar" tamanho={18} /> Copiar link
          </button>
          <a className="botao" href={caminhoPaciente} target="_blank" rel="noopener" aria-disabled={semItens}>
            <Icone nome="externo" tamanho={18} /> Abrir como paciente
          </a>
        </div>
      </div>

      {dias !== null && dias > DIAS_ALERTA_SEM_RESPOSTA && (
        <div className="aviso orc-aviso" role="note">
          <Icone nome="alerta" tamanho={18} />
          <span>Enviado há {dias} dias sem resposta. Vale ligar para {pac?.nome.split(' ')[0]} ({pac?.telefone}) ou reenviar o link.</span>
        </div>
      )}

      <section className="superficie orc-etapas" aria-label="Etapas do orçamento">
        <ol className="etapas">
          {ETAPAS.map((e, i) => {
            const atual = ETAPAS.indexOf(orc.etapa)
            const estado = i < atual ? 'feita' : i === atual ? 'atual' : 'futura'
            return (
              <li key={e} className={`etapa etapa--${estado}`} aria-current={estado === 'atual' ? 'step' : undefined}>
                <span className="etapa-marca" aria-hidden="true">{estado === 'feita' ? <Icone nome="check" tamanho={14} /> : i + 1}</span>
                <span className="etapa-nome">{ETAPA_LABEL[e]}</span>
              </li>
            )
          })}
        </ol>
        <div className="etapas-acao">
          {ACAO_AVANCAR[orc.etapa] ? (
            <button
              type="button"
              className="botao botao--primario"
              disabled={semItens}
              onClick={() => {
                acoes.avancarEtapa(orc.id)
                avisar(`Orçamento nº ${orc.numero}: ${ACAO_AVANCAR[orc.etapa]!.toLowerCase()}`)
              }}
            >
              {ACAO_AVANCAR[orc.etapa]}
              <Icone nome="direita" tamanho={18} />
            </button>
          ) : (
            <span className="pilula pilula--grafite">Tratamento concluído</span>
          )}
          {semItens && <span className="texto-pequeno texto-suave">Adicione itens para avançar.</span>}
        </div>
      </section>

      <div className="orc-corpo">
        <div className="orc-principal">
          <section className="superficie" aria-labelledby="orc-itens">
            <div className="secao-titulo">
              <h2 id="orc-itens">Plano de tratamento</h2>
              {orc.opcoes.B && (
                <div className="segmentado" role="group" aria-label="Opção do orçamento">
                  {(['A', 'B'] as const).map((l) => (
                    <button
                      key={l}
                      type="button"
                      aria-pressed={orc.opcaoEscolhida === l}
                      disabled={aprovado && orc.opcaoEscolhida !== l}
                      onClick={() => acoes.escolherOpcao(orc.id, l)}
                    >
                      Opção {l} · <span className="numero">{brl(totaisOpcao(orc.opcoes[l]).particular)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            {editavel ? (
              <EditorDescricao orc={orc} letra={orc.opcaoEscolhida} />
            ) : (
              <p className="orc-descricao">{opcao?.descricao}</p>
            )}
            <TabelaItens orc={orc} letra={orc.opcaoEscolhida} editavel={editavel} />
            {editavel && <FormItem orc={orc} letra={orc.opcaoEscolhida} />}
            {editavel && (
              <div className="linha-acoes orc-opcao-b">
                {orc.opcoes.B ? (
                  <button
                    type="button"
                    className="botao botao--perigo botao--pequeno"
                    onClick={() => acoes.editarOpcoes(orc.id, (o) => ({ ...o, B: null }))}
                  >
                    Remover opção B
                  </button>
                ) : (
                  <button
                    type="button"
                    className="botao botao--pequeno"
                    onClick={() => {
                      acoes.editarOpcoes(orc.id, (o) => ({
                        ...o,
                        B: { descricao: 'Alternativa', itens: o.A.itens.map((it) => ({ ...it, id: novoId('itm') })) },
                      }))
                      acoes.escolherOpcao(orc.id, 'B')
                    }}
                  >
                    <Icone nome="mais" tamanho={16} /> Criar opção B (copia a A)
                  </button>
                )}
              </div>
            )}

            <dl className="orc-totais">
              {totais.convenio > 0 && (
                <>
                  <div><dt>Particular</dt><dd className="numero">{brl(totais.particular)}</dd></div>
                  <div><dt>Coberto pelo convênio ({pac?.convenio ?? 'convênio'})</dt><dd className="numero">{brl(totais.convenio)}</dd></div>
                </>
              )}
              <div className="orc-total-final"><dt>Total para o paciente</dt><dd className="numero">{brl(total)}</dd></div>
            </dl>
          </section>

          <section className="superficie" aria-labelledby="orc-pagamento">
            <div className="secao-titulo">
              <h2 id="orc-pagamento">Condições de pagamento</h2>
              {aprovado && <span className="pilula pilula--menta">Escolhido: {FORMA_LABEL[orc.formaPagamento]}</span>}
            </div>
            <CondicoesPagamento
              total={total}
              forma={orc.formaPagamento}
              aoEscolher={aprovado ? undefined : (f) => acoes.escolherForma(orc.id, f)}
            />
          </section>
        </div>

        <aside className="orc-lateral">
          <section className="superficie" aria-labelledby="orc-pac">
            <h2 id="orc-pac" className="orc-lateral-titulo">Paciente</h2>
            <p><Link to={`/pacientes/${orc.pacienteId}`} className="orc-pac-link">{pac?.nome}</Link></p>
            <p className="texto-pequeno texto-suave">{pac?.convenio ?? 'Particular'} · {pac?.telefone}</p>
            {pac && pac.alertas.length > 0 && <div style={{ marginTop: 12 }}><AlertasSaude alertas={pac.alertas} compacto /></div>}
          </section>

          <section className="superficie" aria-labelledby="orc-hist">
            <h2 id="orc-hist" className="orc-lateral-titulo">Histórico</h2>
            <ul className="orc-historico texto-pequeno">
              <li><span>Criado</span><span>{formatarData(orc.criadoEm)}</span></li>
              {orc.enviadoEm && <li><span>Enviado</span><span>{formatarData(orc.enviadoEm)}</span></li>}
              {orc.aprovadoEm && <li><span>Aprovado</span><span>{formatarData(orc.aprovadoEm)}</span></li>}
            </ul>
            {orc.assinatura && (
              <div className="orc-assinatura">
                <span className="texto-pequeno texto-suave">
                  {orc.assinatura.origem === 'paciente' ? 'Assinado pelo paciente' : 'Aprovação registrada por'}
                </span>
                <strong className="assinatura-nome">{orc.assinatura.nome}</strong>
                <span className="texto-pequeno texto-suave">{formatarMomento(orc.assinatura.em)}</span>
              </div>
            )}
          </section>

          {parcelas.length > 0 && (
            <section className="superficie" aria-labelledby="orc-parc">
              <h2 id="orc-parc" className="orc-lateral-titulo">Parcelas</h2>
              <ul className="lista-separada">
                {parcelas.map((p) => (
                  <li key={p.id} className="orc-parcela texto-pequeno">
                    <span>{p.numero}/{p.total} · {formatarDataCurta(p.vencimento)}</span>
                    <PilulaSituacao situacao={situacaoParcela(p, hoje)} />
                    <span className="numero">{brl(p.valor)}</span>
                  </li>
                ))}
              </ul>
              <Link to="/financeiro" className="texto-pequeno orc-fin-link">Ver no financeiro</Link>
            </section>
          )}

          <p className="texto-pequeno texto-suave orc-etapa-atual">Etapa atual: <PilulaEtapa etapa={orc.etapa} /></p>
        </aside>
      </div>
    </div>
  )
}

function EditorDescricao({ orc, letra }: { orc: Orcamento; letra: OpcaoLetra }) {
  const { acoes } = useStore()
  const opcao = orc.opcoes[letra]
  if (!opcao) return null
  return (
    <div className="campo orc-desc-campo">
      <label htmlFor={`desc-${letra}`}>Descrição da opção {letra}</label>
      <input
        id={`desc-${letra}`}
        value={opcao.descricao}
        onChange={(e) => {
          const descricao = e.target.value
          acoes.editarOpcoes(orc.id, (o) => ({ ...o, [letra]: { ...o[letra]!, descricao } }))
        }}
      />
    </div>
  )
}

function TabelaItens({ orc, letra, editavel }: { orc: Orcamento; letra: OpcaoLetra; editavel: boolean }) {
  const { state, acoes } = useStore()
  const itens = orc.opcoes[letra]?.itens ?? []
  if (itens.length === 0) return <p className="vazio">Nenhum item nesta opção.</p>
  return (
    <table className="tabela tabela--responsiva orc-itens-tabela">
      <thead>
        <tr><th>Dente</th><th>Procedimento</th><th>Dentista</th><th>Cobertura</th><th className="direita">Valor</th>{editavel && <th><span className="visualmente-oculto">Ações</span></th>}</tr>
      </thead>
      <tbody>
        {itens.map((it) => {
          const proc = state.procedimentos.find((p) => p.id === it.procedimentoId)
          const den = state.dentistas.find((d) => d.id === it.dentistaId)
          return (
            <tr key={it.id}>
              <td data-rotulo="Dente" className="numero">{it.dente ?? 'Geral'}</td>
              <td><strong>{proc?.nome}</strong></td>
              <td data-rotulo="Dentista">{den?.nome}</td>
              <td>
                <span className={`pilula ${it.cobertura === 'convenio' ? 'pilula--filme' : ''}`}>
                  {it.cobertura === 'convenio' ? 'Convênio' : 'Particular'}
                </span>
              </td>
              <td className="direita numero">
                {it.cobertura === 'convenio' ? <span className="texto-suave">{brl(it.valor)}</span> : brl(it.valor)}
              </td>
              {editavel && (
                <td className="celula-acoes">
                  <button
                    type="button"
                    className="botao botao--fantasma botao--pequeno"
                    aria-label={`Remover ${proc?.nome ?? 'item'}${it.dente ? ` do dente ${it.dente}` : ''}`}
                    onClick={() => acoes.editarOpcoes(orc.id, (o) => ({ ...o, [letra]: { ...o[letra]!, itens: o[letra]!.itens.filter((x) => x.id !== it.id) } }))}
                  >
                    <Icone nome="x" tamanho={16} /> Remover
                  </button>
                </td>
              )}
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

function FormItem({ orc, letra }: { orc: Orcamento; letra: OpcaoLetra }) {
  const { state, acoes } = useStore()
  const pac = state.pacientes.find((p) => p.id === orc.pacienteId)
  const [dente, setDente] = useState('')
  const [procedimentoId, setProcedimentoId] = useState('')
  const [dentistaId, setDentistaId] = useState(orc.dentistaId)
  const [cobertura, setCobertura] = useState<Cobertura>('particular')
  const [valor, setValor] = useState('')
  const [erro, setErro] = useState('')

  function enviar(e: FormEvent) {
    e.preventDefault()
    const proc = state.procedimentos.find((p) => p.id === procedimentoId)
    if (!proc) {
      setErro('Escolha o procedimento.')
      return
    }
    const numero = valor ? Number(valor.replace(/\./g, '').replace(',', '.')) : proc.preco
    if (!Number.isFinite(numero) || numero < 0) {
      setErro('Valor inválido. Use, por exemplo, 1.250,00.')
      return
    }
    const item: ItemOrcamento = { id: novoId('itm'), dente: dente ? Number(dente) : null, procedimentoId, dentistaId, cobertura, valor: numero }
    acoes.editarOpcoes(orc.id, (o) => ({ ...o, [letra]: { ...o[letra]!, itens: [...o[letra]!.itens, item] } }))
    setDente('')
    setProcedimentoId('')
    setValor('')
    setCobertura('particular')
    setErro('')
  }

  return (
    <form className="orc-form-item" onSubmit={enviar} noValidate aria-labelledby="form-item-titulo">
      <h3 id="form-item-titulo" className="texto-pequeno">Adicionar item à opção {letra}</h3>
      <div className="orc-form-grade">
        <div className="campo">
          <label htmlFor="fi-dente">Dente</label>
          <CampoBusca
            id="fi-dente"
            valor={dente}
            opcoes={opcoesDentes('Geral')}
            placeholder="Número ou nome"
            aoEscolher={setDente}
          />
        </div>
        <div className="campo">
          <label htmlFor="fi-proc">Procedimento</label>
          <CampoBusca
            id="fi-proc"
            valor={procedimentoId}
            opcoes={opcoesProcedimentos(state.procedimentos, 'preco')}
            placeholder="Digite o procedimento"
            aoEscolher={(v) => { setProcedimentoId(v); setErro('') }}
          />
        </div>
        <div className="campo">
          <label htmlFor="fi-dentista">Dentista</label>
          <select id="fi-dentista" value={dentistaId} onChange={(e) => setDentistaId(e.target.value)}>
            {state.dentistas.map((d) => <option key={d.id} value={d.id}>{d.nome}</option>)}
          </select>
        </div>
        <div className="campo">
          <label htmlFor="fi-cob">Cobertura</label>
          <select id="fi-cob" value={cobertura} onChange={(e) => setCobertura(e.target.value as Cobertura)}>
            <option value="particular">Particular</option>
            <option value="convenio" disabled={!pac?.convenio}>Convênio{pac?.convenio ? ` (${pac.convenio})` : ' (paciente sem convênio)'}</option>
          </select>
        </div>
        <div className="campo">
          <label htmlFor="fi-valor">Valor (R$)</label>
          <input
            id="fi-valor"
            inputMode="decimal"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            placeholder={procedimentoId ? String(state.procedimentos.find((p) => p.id === procedimentoId)?.preco ?? '') : 'tabela'}
          />
        </div>
        <div className="orc-form-botao">
          <button type="submit" className="botao botao--primario"><Icone nome="mais" tamanho={18} /> Adicionar</button>
        </div>
      </div>
      {erro && <p className="erro" role="alert"><Icone nome="alerta" tamanho={18} />{erro}</p>}
    </form>
  )
}
