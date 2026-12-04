import { useEffect, useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import type { FormaPagamento, OpcaoLetra } from '../../data/types'
import { useStore } from '../../data/store'
import { condicao, etapaAprovada, FORMA_LABEL, totaisOpcao } from '../../data/regras'
import { useTitulo } from '../../lib/useTitulo'
import { formatarMomento } from '../../lib/datas'
import { brl, normalizar, primeiroNome } from '../../lib/formato'
import { Icone } from '../../components/Icone'
import { CondicoesPagamento } from '../../components/orcamento/CondicoesPagamento'
import { CabecalhoPaciente, RodapePaciente } from './CabecalhoPaciente'
import './Paciente.css'

export function OrcamentoPaciente() {
  const { id = '' } = useParams()
  const { state, acoes } = useStore()
  const orc = state.orcamentos.find((o) => o.id === id)
  const pac = orc && state.pacientes.find((p) => p.id === orc.pacienteId)
  const den = orc && state.dentistas.find((d) => d.id === orc.dentistaId)
  useTitulo(orc ? `Seu orçamento · ${state.clinica.nome}` : 'Orçamento')

  const [opcao, setOpcao] = useState<OpcaoLetra>('A')
  const [forma, setForma] = useState<FormaPagamento>('pix')
  const [nome, setNome] = useState('')
  const [erro, setErro] = useState('')

  useEffect(() => {
    if (!orc) return
    setOpcao(orc.opcaoEscolhida)
    setForma(orc.formaPagamento)
  }, [orc?.id]) // só ao trocar de orçamento

  if (!orc || !pac) {
    return (
      <div className="pp">
        <CabecalhoPaciente titulo="Orçamento não encontrado" subtitulo="Confira o link que você recebeu ou fale com a clínica." />
        <main className="pp-conteudo"><RodapePaciente /></main>
      </div>
    )
  }

  const aprovado = etapaAprovada(orc.etapa)

  if (aprovado) {
    const total = totaisOpcao(orc.opcoes[orc.opcaoEscolhida]).particular
    const cond = condicao(total, orc.formaPagamento)
    return (
      <div className="pp">
        <CabecalhoPaciente titulo={`Orçamento nº ${orc.numero}`} subtitulo={`${den?.nome} · ${state.clinica.nome}`} />
        <main className="pp-conteudo">
          <section className="pp-cartao pp-confirmacao" aria-live="polite">
            <span className="pp-confirmacao-icone"><Icone nome="check" tamanho={28} /></span>
            <h2>Orçamento aprovado</h2>
            <p className="texto-suave texto-pequeno">
              Obrigado, {primeiroNome(pac.nome)}. A recepção vai entrar em contato para marcar as sessões.
            </p>
            <dl className="pp-resumo">
              <div><dt>Plano</dt><dd>{orc.opcoes[orc.opcaoEscolhida]?.descricao}</dd></div>
              <div><dt>Pagamento</dt><dd>{cond.titulo}</dd></div>
              <div><dt>Total</dt><dd className="numero">{brl(cond.total)}</dd></div>
              {orc.assinatura && <div><dt>Assinado por</dt><dd>{orc.assinatura.nome}</dd></div>}
              {orc.assinatura && <div><dt>Em</dt><dd>{formatarMomento(orc.assinatura.em)}</dd></div>}
            </dl>
          </section>
          <RodapePaciente />
        </main>
      </div>
    )
  }

  const temB = Boolean(orc.opcoes.B)
  const escolhida = orc.opcoes[opcao] ?? orc.opcoes.A
  const totais = totaisOpcao(escolhida)

  function assinar(e: FormEvent) {
    e.preventDefault()
    const digitado = normalizar(nome)
    if (digitado.split(' ').length < 2) {
      setErro('Digite seu nome completo (nome e sobrenome).')
      return
    }
    if (digitado !== normalizar(pac!.nome)) {
      setErro('O nome não confere com o cadastro da clínica. Digite o nome completo, como está no seu documento.')
      return
    }
    const r = acoes.aprovarPeloPaciente(orc!.id, { opcao, forma, nome })
    if (!r.ok) setErro(r.erro)
  }

  return (
    <div className="pp">
      <CabecalhoPaciente
        titulo={`Olá, ${primeiroNome(pac.nome)}`}
        subtitulo={<>Este é o seu orçamento nº {orc.numero}, preparado por {den?.nome} ({den?.especialidade.toLowerCase()}).</>}
      />
      <main className="pp-conteudo">
        {temB && (
          <section className="pp-cartao" aria-labelledby="pp-opcoes">
            <h2 id="pp-opcoes">Escolha uma opção</h2>
            <div className="pp-opcoes" role="radiogroup" aria-labelledby="pp-opcoes">
              {(['A', 'B'] as const).map((l) => {
                const op = orc.opcoes[l]!
                return (
                  <label key={l} className={`pp-opcao ${opcao === l ? 'pp-opcao--ativa' : ''}`}>
                    <input type="radio" name="opcao" value={l} checked={opcao === l} onChange={() => setOpcao(l)} />
                    <span>
                      <strong>Opção {l}</strong>
                      <span>{op.descricao}</span>
                    </span>
                    <span className="numero">{brl(totaisOpcao(op).particular)}</span>
                  </label>
                )
              })}
            </div>
          </section>
        )}

        <section className="pp-cartao" aria-labelledby="pp-itens">
          <h2 id="pp-itens">{temB ? `O que está na opção ${opcao}` : escolhida.descricao}</h2>
          <ul className="pp-itens">
            {escolhida.itens.map((it) => {
              const proc = state.procedimentos.find((p) => p.id === it.procedimentoId)
              const d = state.dentistas.find((x) => x.id === it.dentistaId)
              return (
                <li key={it.id}>
                  <span>
                    {proc?.nome}
                    <small>{it.dente ? `Dente ${it.dente} · ` : ''}{d?.nome}</small>
                  </span>
                  <span className="numero">
                    {it.cobertura === 'convenio' ? <small>Coberto pelo convênio</small> : brl(it.valor)}
                  </span>
                </li>
              )
            })}
          </ul>
          <div className="pp-total">
            <span>Total</span>
            <span className="numero">{brl(totais.particular)}</span>
          </div>
        </section>

        <section className="pp-cartao" aria-labelledby="pp-pag">
          <h2 id="pp-pag">Forma de pagamento</h2>
          <CondicoesPagamento total={totais.particular} forma={forma} aoEscolher={setForma} escuro nome="pp-forma" />
        </section>

        <section className="pp-cartao" aria-labelledby="pp-assinar">
          <h2 id="pp-assinar">Aprovar e assinar</h2>
          <form onSubmit={assinar} noValidate className="pp-form">
            <div className="campo">
              <label htmlFor="pp-nome">Digite seu nome completo</label>
              <input
                id="pp-nome"
                value={nome}
                onChange={(e) => { setNome(e.target.value); setErro('') }}
                autoComplete="name"
                aria-describedby="pp-nome-ajuda"
                aria-invalid={Boolean(erro)}
              />
              <span id="pp-nome-ajuda" className="campo-ajuda">
                Ao assinar, você aprova a opção {temB ? opcao : ''} no {FORMA_LABEL[forma].toLowerCase()}: {condicao(totais.particular, forma).titulo.toLowerCase()}, total de {brl(condicao(totais.particular, forma).total)}.
              </span>
            </div>
            {erro && <p className="erro" role="alert" style={{ marginTop: 12 }}><Icone nome="alerta" tamanho={18} />{erro}</p>}
            <button type="submit" className="botao pp-botao" style={{ marginTop: 16 }}>Aprovar e assinar</button>
          </form>
        </section>

        <RodapePaciente />
      </main>
    </div>
  )
}
