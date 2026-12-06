import { useEffect, useMemo, useState, type KeyboardEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import type { FormaVenda, ItemVenda, Venda } from '../data/types'
import { useStore } from '../data/store'
import {
  FORMA_VENDA_LABEL, FORMAS_VENDA, lerValor, MAX_PARCELAS_CREDITO, subtotalItem, totalItens, totalPorDentista, validarVenda,
} from '../data/regras'
import { useAgora } from '../lib/useAgora'
import { useTitulo } from '../lib/useTitulo'
import { formatarData, formatarDataExtenso, formatarHoraMomento } from '../lib/datas'
import { brl, centavos, novoId } from '../lib/formato'
import { Icone } from '../components/Icone'
import { Painel } from '../components/Painel'
import { CampoBusca } from '../components/CampoBusca'
import { opcoesPacientes, opcoesProcedimentos } from '../components/opcoesBusca'
import './Caixa.css'

/** Item em edição: valor e quantidade ficam como texto enquanto a pessoa digita. */
interface Rascunho {
  chave: string
  procedimentoId?: string
  descricao: string
  quantidade: number
  valorTexto: string
  dentistaId: string
}

const valorParaTexto = (v: number) => v.toFixed(2).replace('.', ',')

export function Caixa() {
  useTitulo('Caixa')
  const { state } = useStore()
  const { hoje } = useAgora()
  const [params, setParams] = useSearchParams()
  const [confirmada, setConfirmada] = useState<Venda | null>(null)
  // Muda a chave para recomeçar o formulário do zero depois de uma venda
  const [rodada, setRodada] = useState(0)

  const consultaId = params.get('consulta') ?? undefined
  const consulta = consultaId ? state.consultas.find((c) => c.id === consultaId) : undefined

  const paraCobrar = state.consultas
    .filter((c) => c.data === hoje && c.status === 'concluido' && !state.vendas.some((v) => v.consultaId === c.id))
    .sort((a, b) => a.hora.localeCompare(b.hora))

  return (
    <div className="pagina">
      <div className="pagina-cabecalho">
        <div>
          <h1>Caixa</h1>
          <p>Cobrança ao fim do atendimento · {formatarDataExtenso(hoje)}</p>
        </div>
      </div>

      {paraCobrar.length > 0 && (
        <section className="superficie caixa-pendentes" aria-labelledby="cx-pendentes">
          <h2 id="cx-pendentes" className="caixa-titulo">Concluídas hoje, ainda sem cobrança</h2>
          <ul className="caixa-pendentes-lista">
            {paraCobrar.map((c) => {
              const pac = state.pacientes.find((p) => p.id === c.pacienteId)
              const proc = state.procedimentos.find((p) => p.id === c.procedimentoId)
              const den = state.dentistas.find((d) => d.id === c.dentistaId)
              const ativa = c.id === consultaId
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    className={`caixa-pendente ${ativa ? 'caixa-pendente--ativa' : ''}`}
                    aria-pressed={ativa}
                    onClick={() => {
                      setParams({ consulta: c.id })
                      setRodada((r) => r + 1)
                    }}
                  >
                    <strong>{pac?.nome}</strong>
                    <span className="texto-pequeno">{c.hora} · {proc?.nome}</span>
                    <span className="texto-pequeno texto-suave">{den?.nome} · {brl(proc?.preco ?? 0)}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <div className="caixa-corpo">
        <NovaVenda
          key={`${rodada}-${consultaId ?? ''}`}
          consultaId={consulta?.id}
          aoConfirmar={(v) => {
            setConfirmada(v)
            if (consultaId) setParams({}, { replace: true })
          }}
          aoLimpar={() => {
            setParams({}, { replace: true })
            setRodada((r) => r + 1)
          }}
        />
        <Historico hoje={hoje} />
      </div>

      <Painel
        aberto={confirmada !== null}
        titulo="Venda registrada"
        variante="centro"
        aoFechar={() => {
          setConfirmada(null)
          setRodada((r) => r + 1)
        }}
      >
        {confirmada && (
          <Recibo
            venda={confirmada}
            aoNovaVenda={() => {
              setConfirmada(null)
              setRodada((r) => r + 1)
            }}
          />
        )}
      </Painel>
    </div>
  )
}

// ---------------------------------------------------------------------------

function NovaVenda({ consultaId, aoConfirmar, aoLimpar }: { consultaId?: string; aoConfirmar: (v: Venda) => void; aoLimpar: () => void }) {
  const { state, acoes } = useStore()
  const consulta = consultaId ? state.consultas.find((c) => c.id === consultaId) : undefined
  const jaCobrada = consulta ? state.vendas.find((v) => v.consultaId === consulta.id) : undefined

  const [pacienteId, setPacienteId] = useState(consulta?.pacienteId ?? '')
  const [dentistaPadrao, setDentistaPadrao] = useState(consulta?.dentistaId ?? '')
  const [itens, setItens] = useState<Rascunho[]>(() => {
    const proc = consulta && !jaCobrada ? state.procedimentos.find((p) => p.id === consulta.procedimentoId) : undefined
    return proc && consulta
      ? [{ chave: novoId('it'), procedimentoId: proc.id, descricao: proc.nome, quantidade: 1, valorTexto: valorParaTexto(proc.preco), dentistaId: consulta.dentistaId }]
      : []
  })
  const [forma, setForma] = useState<FormaVenda | ''>('')
  const [parcelas, setParcelas] = useState(1)
  const [recebidoTexto, setRecebidoTexto] = useState('')
  const [manualDesc, setManualDesc] = useState('')
  const [manualValor, setManualValor] = useState('')
  const [erroManual, setErroManual] = useState('')
  const [erro, setErro] = useState('')
  const [tentou, setTentou] = useState(false)

  const paciente = state.pacientes.find((p) => p.id === pacienteId)
  const nomeDentista = (id: string) => state.dentistas.find((d) => d.id === id)?.nome ?? ''

  // Valores numéricos (NaN quando o texto é inválido)
  const itensNum = itens.map((i) => ({ ...i, valorUnitario: lerValor(i.valorTexto) }))
  const validos = itensNum.filter((i) => Number.isFinite(i.valorUnitario))
  const total = totalItens(validos)
  const porDentista = totalPorDentista(validos)
  const semDentista = itens.filter((i) => !i.dentistaId).length

  // O seletor do topo mostra o dentista comum a todos os itens (ou "vários")
  const dentistasDosItens = [...new Set(itens.map((i) => i.dentistaId))]
  const valorTopo = itens.length === 0 ? dentistaPadrao : dentistasDosItens.length === 1 ? dentistasDosItens[0]! : '_varios'

  useEffect(() => {
    if (forma !== 'credito') setParcelas(1)
    if (forma !== 'dinheiro') setRecebidoTexto('')
  }, [forma])

  function mudarItem(chave: string, dados: Partial<Rascunho>) {
    setItens((lista) => lista.map((i) => (i.chave === chave ? { ...i, ...dados } : i)))
    setErro('')
  }

  function aplicarDentista(id: string) {
    setDentistaPadrao(id)
    setItens((lista) => lista.map((i) => ({ ...i, dentistaId: id })))
    setErro('')
  }

  function adicionarProcedimento(procId: string) {
    const proc = state.procedimentos.find((p) => p.id === procId)
    if (!proc) return
    // Se o serviço já está na venda com o mesmo dentista, só aumenta a quantidade
    const igual = itens.find((i) => i.procedimentoId === proc.id && i.dentistaId === dentistaPadrao && lerValor(i.valorTexto) === proc.preco)
    if (igual) {
      mudarItem(igual.chave, { quantidade: igual.quantidade + 1 })
      return
    }
    setItens((lista) => [...lista, {
      chave: novoId('it'), procedimentoId: proc.id, descricao: proc.nome, quantidade: 1, valorTexto: valorParaTexto(proc.preco), dentistaId: dentistaPadrao,
    }])
    setErro('')
  }

  function adicionarManual() {
    const valor = lerValor(manualValor)
    if (!manualDesc.trim()) {
      setErroManual('Escreva a descrição do item.')
      return
    }
    if (!(valor > 0)) {
      setErroManual('Digite um valor maior que zero, por exemplo 35,00.')
      return
    }
    setItens((lista) => [...lista, { chave: novoId('it'), descricao: manualDesc.trim(), quantidade: 1, valorTexto: valorParaTexto(valor), dentistaId: dentistaPadrao }])
    setManualDesc('')
    setManualValor('')
    setErroManual('')
    setErro('')
  }

  function aoTeclarManual(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault()
      adicionarManual()
    }
  }

  function confirmar() {
    setTentou(true)
    const invalido = itensNum.find((i) => !Number.isFinite(i.valorUnitario))
    if (invalido) {
      setErro(`Valor inválido em "${invalido.descricao}". Use, por exemplo, 180,00.`)
      return
    }
    const dados = {
      pacienteId,
      consultaId: consulta && !jaCobrada && consulta.pacienteId === pacienteId ? consulta.id : undefined,
      itens: itensNum.map(({ procedimentoId, descricao, quantidade, valorUnitario, dentistaId }) => ({
        procedimentoId, descricao, quantidade, valorUnitario: centavos(valorUnitario), dentistaId,
      })),
      forma,
      parcelas,
    }
    const msg = validarVenda(dados)
    if (msg) {
      setErro(msg)
      return
    }
    const r = acoes.registrarVenda(dados)
    if (!r.ok || !r.venda) {
      setErro(r.ok ? 'Não foi possível gravar a venda.' : r.erro)
      return
    }
    aoConfirmar(r.venda)
  }

  const recebido = lerValor(recebidoTexto)
  const troco = forma === 'dinheiro' && Number.isFinite(recebido) ? centavos(recebido - total) : null

  return (
    <section className="superficie caixa-venda" aria-labelledby="cx-nova">
      <div className="secao-titulo">
        <h2 id="cx-nova" className="caixa-titulo">Nova venda</h2>
        {(pacienteId || itens.length > 0) && (
          <button type="button" className="botao botao--pequeno botao--fantasma" onClick={aoLimpar}>Limpar</button>
        )}
      </div>

      {consulta && (
        <p className={`caixa-origem texto-pequeno ${jaCobrada ? 'caixa-origem--aviso' : ''}`}>
          <Icone nome={jaCobrada ? 'alerta' : 'agenda'} tamanho={16} />
          {jaCobrada
            ? <>Esta consulta já foi cobrada na venda nº {jaCobrada.numero} ({brl(jaCobrada.total)}).</>
            : <>Cobrança da consulta de {formatarData(consulta.data)} às {consulta.hora} com {nomeDentista(consulta.dentistaId)}.</>}
        </p>
      )}

      {/* 1. Paciente */}
      <div className="caixa-bloco">
        <div className="campo">
          <label htmlFor="cx-paciente">Paciente</label>
          <CampoBusca
            id="cx-paciente"
            valor={pacienteId}
            opcoes={opcoesPacientes(state.pacientes)}
            placeholder="Digite o nome, CPF ou telefone"
            aoEscolher={(v) => { setPacienteId(v); setErro('') }}
            invalido={tentou && !pacienteId}
          />
          {paciente && (
            <span className="campo-ajuda">
              {paciente.convenio ?? 'Particular'} · {paciente.telefone} · <Link to={`/pacientes/${paciente.id}?aba=dados`}>abrir prontuário</Link>
            </span>
          )}
        </div>
      </div>

      {/* 2 e 3. Itens e dentista */}
      <div className="caixa-bloco">
        <div className="caixa-itens-topo">
          <h3 className="caixa-subtitulo">Itens</h3>
          <div className="campo caixa-dentista-topo">
            <label htmlFor="cx-dentista-todos">Dentista que recebe</label>
            <select id="cx-dentista-todos" value={valorTopo} onChange={(e) => aplicarDentista(e.target.value)}>
              <option value="" disabled>Escolha o dentista</option>
              {valorTopo === '_varios' && <option value="_varios" disabled>Vários dentistas</option>}
              {state.dentistas.map((d) => <option key={d.id} value={d.id}>{d.nome}</option>)}
            </select>
            <span className="campo-ajuda">Vale para todos os itens. Dá para trocar item por item.</span>
          </div>
        </div>

        {itens.length === 0 ? (
          <p className="caixa-vazio texto-pequeno texto-suave">Nenhum item. Escolha um serviço da tabela ou adicione um item manual abaixo.</p>
        ) : (
          <ul className="caixa-itens">
            {itensNum.map((i) => {
              const valorInvalido = !Number.isFinite(i.valorUnitario) || i.valorUnitario <= 0
              return (
                <li key={i.chave} className="caixa-item">
                  <div className="caixa-item-desc">
                    <strong>{i.descricao}</strong>
                    <span className="texto-pequeno texto-suave">{i.procedimentoId ? 'Tabela de procedimentos' : 'Item manual'}</span>
                  </div>
                  <div className="campo caixa-item-dentista">
                    <label htmlFor={`cx-den-${i.chave}`}>Dentista</label>
                    <select
                      id={`cx-den-${i.chave}`}
                      value={i.dentistaId}
                      onChange={(e) => mudarItem(i.chave, { dentistaId: e.target.value })}
                      aria-invalid={tentou && !i.dentistaId}
                      required
                    >
                      <option value="" disabled>Escolha</option>
                      {state.dentistas.map((d) => <option key={d.id} value={d.id}>{d.nome}</option>)}
                    </select>
                  </div>
                  <div className="campo caixa-item-qtd">
                    <span className="campo-rotulo" id={`cx-qtd-${i.chave}`}>Qtd.</span>
                    <div className="caixa-qtd" role="group" aria-labelledby={`cx-qtd-${i.chave}`}>
                      <button type="button" className="botao-icone" aria-label={`Diminuir quantidade de ${i.descricao}`} disabled={i.quantidade <= 1} onClick={() => mudarItem(i.chave, { quantidade: i.quantidade - 1 })}>−</button>
                      <span className="numero" aria-live="polite">{i.quantidade}</span>
                      <button type="button" className="botao-icone" aria-label={`Aumentar quantidade de ${i.descricao}`} onClick={() => mudarItem(i.chave, { quantidade: i.quantidade + 1 })}>+</button>
                    </div>
                  </div>
                  <div className="campo caixa-item-valor">
                    <label htmlFor={`cx-val-${i.chave}`}>Valor (R$)</label>
                    <input
                      id={`cx-val-${i.chave}`}
                      inputMode="decimal"
                      value={i.valorTexto}
                      onChange={(e) => mudarItem(i.chave, { valorTexto: e.target.value })}
                      aria-invalid={valorInvalido}
                    />
                  </div>
                  <div className="caixa-item-sub">
                    <span className="texto-pequeno texto-suave">Subtotal</span>
                    <strong className="numero">{valorInvalido ? '—' : brl(subtotalItem(i))}</strong>
                  </div>
                  <button
                    type="button"
                    className="botao-icone caixa-item-remover"
                    aria-label={`Remover ${i.descricao}`}
                    title="Remover item"
                    onClick={() => setItens((lista) => lista.filter((x) => x.chave !== i.chave))}
                  >
                    <Icone nome="x" tamanho={18} />
                  </button>
                </li>
              )
            })}
          </ul>
        )}

        <div className="caixa-adicionar">
          <div className="campo">
            <label htmlFor="cx-servico">Adicionar serviço da tabela</label>
            <CampoBusca
              id="cx-servico"
              valor=""
              opcoes={opcoesProcedimentos(state.procedimentos, 'preco')}
              placeholder="Digite o serviço, ex.: limpeza"
              aoEscolher={adicionarProcedimento}
              limparAoEscolher
            />
          </div>
          <fieldset className="caixa-manual">
            <legend>Item manual</legend>
            <div className="campo">
              <label htmlFor="cx-man-desc">Descrição</label>
              <input id="cx-man-desc" value={manualDesc} placeholder="Ex.: kit de clareamento" onChange={(e) => { setManualDesc(e.target.value); setErroManual('') }} onKeyDown={aoTeclarManual} />
            </div>
            <div className="campo">
              <label htmlFor="cx-man-valor">Valor (R$)</label>
              <input id="cx-man-valor" inputMode="decimal" value={manualValor} placeholder="0,00" onChange={(e) => { setManualValor(e.target.value); setErroManual('') }} onKeyDown={aoTeclarManual} />
            </div>
            <button type="button" className="botao" onClick={adicionarManual}>
              <Icone nome="mais" tamanho={16} /> Adicionar
            </button>
            {erroManual && <p className="erro caixa-manual-erro" role="alert"><Icone nome="alerta" tamanho={16} />{erroManual}</p>}
          </fieldset>
        </div>
      </div>

      {/* 4. Pagamento */}
      <div className="caixa-bloco">
        <fieldset className="caixa-formas">
          <legend className="caixa-subtitulo">Forma de pagamento</legend>
          <div className="caixa-formas-opcoes">
            {FORMAS_VENDA.map((f) => (
              <label key={f} className={`caixa-forma ${forma === f ? 'caixa-forma--marcada' : ''}`}>
                <input type="radio" name="cx-forma" value={f} checked={forma === f} onChange={() => { setForma(f); setErro('') }} />
                {FORMA_VENDA_LABEL[f]}
              </label>
            ))}
          </div>
        </fieldset>

        {forma === 'credito' && (
          <div className="campo caixa-parcelas">
            <label htmlFor="cx-parcelas">Parcelas no cartão</label>
            <select id="cx-parcelas" value={parcelas} onChange={(e) => setParcelas(Number(e.target.value))}>
              {Array.from({ length: MAX_PARCELAS_CREDITO }, (_, n) => n + 1).map((n) => (
                <option key={n} value={n}>{n === 1 ? 'À vista (1x)' : `${n}x de ${brl(centavos(total / n))}`}</option>
              ))}
            </select>
          </div>
        )}
        {forma === 'dinheiro' && (
          <div className="campo caixa-parcelas">
            <label htmlFor="cx-recebido">Valor recebido em dinheiro (opcional)</label>
            <input id="cx-recebido" inputMode="decimal" placeholder="0,00" value={recebidoTexto} onChange={(e) => setRecebidoTexto(e.target.value)} />
            {troco !== null && (
              <span className={`campo-ajuda ${troco < 0 ? 'caixa-falta' : ''}`}>
                {troco < 0 ? `Faltam ${brl(-troco)}` : `Troco: ${brl(troco)}`}
              </span>
            )}
          </div>
        )}
        {forma === 'convenio' && (
          <p className={`texto-pequeno caixa-origem ${paciente && !paciente.convenio ? 'caixa-origem--aviso' : ''}`}>
            <Icone nome={paciente && !paciente.convenio ? 'alerta' : 'escudo'} tamanho={16} />
            {paciente?.convenio ? `Será cobrado de ${paciente.convenio}.` : paciente ? 'Este paciente não tem convênio cadastrado.' : 'Escolha o paciente para ver o convênio.'}
          </p>
        )}
      </div>

      {/* Total e confirmação */}
      <div className="caixa-total" aria-live="polite">
        <div className="caixa-total-linha">
          <span>Total</span>
          <strong className="numero">{brl(total)}</strong>
        </div>
        {forma === 'credito' && parcelas > 1 && <p className="texto-pequeno caixa-total-detalhe">{parcelas}x de {brl(centavos(total / parcelas))} no cartão</p>}
        {porDentista.length > 1 && (
          <ul className="caixa-por-dentista texto-pequeno" aria-label="Total por dentista">
            {porDentista.map((p) => (
              <li key={p.dentistaId}><span>{nomeDentista(p.dentistaId)}</span><span className="numero">{brl(p.valor)}</span></li>
            ))}
          </ul>
        )}
        {semDentista > 0 && itens.length > 0 && (
          <p className="texto-pequeno caixa-total-detalhe">{semDentista === 1 ? '1 item sem dentista' : `${semDentista} itens sem dentista`}</p>
        )}
      </div>

      {erro && (
        <div className="erro" role="alert">
          <Icone nome="alerta" tamanho={18} />
          <span>{erro}</span>
        </div>
      )}

      <button type="button" className="botao botao--primario botao--bloco caixa-confirmar" onClick={confirmar}>
        <Icone nome="check" tamanho={18} /> Confirmar venda{total > 0 ? ` · ${brl(total)}` : ''}
      </button>
      <p className="texto-pequeno texto-suave caixa-quem">Recebido por {state.usuarioAtual}</p>
    </section>
  )
}

// ---------------------------------------------------------------------------

function Recibo({ venda, aoNovaVenda }: { venda: Venda; aoNovaVenda: () => void }) {
  const { state } = useStore()
  const pac = state.pacientes.find((p) => p.id === venda.pacienteId)
  const nomeDentista = (id: string) => state.dentistas.find((d) => d.id === id)?.nome ?? ''
  const porDentista = totalPorDentista(venda.itens)
  return (
    <div className="caixa-recibo">
      <p className="caixa-recibo-ok">
        <Icone nome="check" tamanho={22} />
        <span><strong>{brl(venda.total)}</strong> recebidos de {pac?.nome}</span>
      </p>
      <dl className="caixa-recibo-dados texto-pequeno">
        <div><dt>Venda</dt><dd>nº {venda.numero}</dd></div>
        <div><dt>Data e hora</dt><dd>{formatarData(venda.data)} às {formatarHoraMomento(venda.em)}</dd></div>
        <div><dt>Pagamento</dt><dd>{FORMA_VENDA_LABEL[venda.forma]}{venda.forma === 'credito' && venda.parcelas > 1 ? ` em ${venda.parcelas}x` : ''}</dd></div>
        <div><dt>Recebido por</dt><dd>{venda.recebidoPor}</dd></div>
      </dl>
      <ul className="caixa-recibo-itens texto-pequeno">
        {venda.itens.map((i) => (
          <li key={i.id}>
            <span>{i.quantidade > 1 ? `${i.quantidade}× ` : ''}{i.descricao} <span className="texto-suave">· {nomeDentista(i.dentistaId)}</span></span>
            <span className="numero">{brl(subtotalItem(i))}</span>
          </li>
        ))}
      </ul>
      {porDentista.length > 1 && (
        <ul className="caixa-por-dentista texto-pequeno" aria-label="Total por dentista">
          {porDentista.map((p) => <li key={p.dentistaId}><span>{nomeDentista(p.dentistaId)}</span><span className="numero">{brl(p.valor)}</span></li>)}
        </ul>
      )}
      <div className="linha-acoes caixa-recibo-acoes">
        <button type="button" className="botao botao--primario" onClick={aoNovaVenda} autoFocus>Nova venda</button>
        {pac && <Link to={`/pacientes/${pac.id}?aba=dados`} className="botao">Ver no prontuário</Link>}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------

function Historico({ hoje }: { hoje: string }) {
  const { state } = useStore()
  const [dia, setDia] = useState(hoje)
  const [dentistaId, setDentistaId] = useState('')
  const nomeDentista = (id: string) => state.dentistas.find((d) => d.id === id)?.nome ?? ''

  const vendasDia = useMemo(
    () => state.vendas.filter((v) => v.data === dia).sort((a, b) => b.em.localeCompare(a.em)),
    [state.vendas, dia],
  )

  // Com filtro de dentista, cada venda conta só a parte desse dentista
  const linhas = vendasDia
    .map((v) => {
      const itens: ItemVenda[] = dentistaId ? v.itens.filter((i) => i.dentistaId === dentistaId) : v.itens
      return { venda: v, itens, valor: totalItens(itens) }
    })
    .filter((l) => l.itens.length > 0)

  const totalDia = centavos(linhas.reduce((s, l) => s + l.valor, 0))
  const porForma = FORMAS_VENDA
    .map((f) => ({ forma: f, valor: centavos(linhas.filter((l) => l.venda.forma === f).reduce((s, l) => s + l.valor, 0)), qtd: linhas.filter((l) => l.venda.forma === f).length }))
    .filter((x) => x.qtd > 0)
  const porDentista = totalPorDentista(linhas.flatMap((l) => l.itens))

  return (
    <section className="superficie caixa-historico" aria-labelledby="cx-hist">
      <h2 id="cx-hist" className="caixa-titulo">{dia === hoje ? 'Vendas de hoje' : `Vendas de ${formatarData(dia)}`}</h2>

      <div className="caixa-filtros">
        <div className="campo">
          <label htmlFor="cx-dia">Dia</label>
          <input id="cx-dia" type="date" value={dia} max={hoje} onChange={(e) => setDia(e.target.value || hoje)} />
        </div>
        <div className="campo">
          <label htmlFor="cx-filtro-den">Dentista</label>
          <select id="cx-filtro-den" value={dentistaId} onChange={(e) => setDentistaId(e.target.value)}>
            <option value="">Todos</option>
            {state.dentistas.map((d) => <option key={d.id} value={d.id}>{d.nome}</option>)}
          </select>
        </div>
      </div>

      <div className="caixa-resumo">
        <div className="caixa-resumo-total">
          <span className="texto-pequeno texto-suave">{dentistaId ? `Total de ${nomeDentista(dentistaId)}` : 'Total do dia'}</span>
          <strong className="numero">{brl(totalDia)}</strong>
          <span className="texto-pequeno texto-suave">{linhas.length} {linhas.length === 1 ? 'venda' : 'vendas'}</span>
        </div>

        {linhas.length > 0 && (
          <div className="caixa-resumo-grupos">
            <div>
              <h3 className="caixa-subtitulo">Por forma de pagamento</h3>
              <ul className="caixa-por-dentista texto-pequeno">
                {porForma.map((p) => (
                  <li key={p.forma}><span>{FORMA_VENDA_LABEL[p.forma]} <span className="texto-suave">({p.qtd})</span></span><span className="numero">{brl(p.valor)}</span></li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="caixa-subtitulo">Por dentista</h3>
              <ul className="caixa-por-dentista texto-pequeno">
                {porDentista.map((p) => (
                  <li key={p.dentistaId}><span>{nomeDentista(p.dentistaId)}</span><span className="numero">{brl(p.valor)}</span></li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      {linhas.length === 0 ? (
        <p className="texto-pequeno texto-suave">{dentistaId ? 'Nenhuma venda deste dentista no dia.' : 'Nenhuma venda neste dia.'}</p>
      ) : (
        <ul className="lista-separada caixa-vendas">
          {linhas.map(({ venda: v, itens, valor }) => {
            const pac = state.pacientes.find((p) => p.id === v.pacienteId)
            return (
              <li key={v.id} className="caixa-venda-linha">
                <div className="caixa-venda-cab">
                  <span className="numero texto-pequeno texto-suave">{formatarHoraMomento(v.em)} · nº {v.numero}</span>
                  <strong className="numero">{brl(valor)}</strong>
                </div>
                <Link to={`/pacientes/${v.pacienteId}?aba=dados`} className="caixa-venda-paciente">{pac?.nome ?? 'Paciente'}</Link>
                <span className="texto-pequeno">
                  {itens.map((i) => `${i.quantidade > 1 ? `${i.quantidade}× ` : ''}${i.descricao} (${nomeDentista(i.dentistaId)})`).join(' · ')}
                </span>
                <span className="texto-pequeno texto-suave">
                  {FORMA_VENDA_LABEL[v.forma]}{v.forma === 'credito' && v.parcelas > 1 ? ` em ${v.parcelas}x` : ''} · {v.recebidoPor}
                  {dentistaId && valor !== v.total ? ` · venda total ${brl(v.total)}` : ''}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
