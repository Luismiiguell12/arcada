import { useMemo, useState, type FormEvent } from 'react'
import type { Hora, ID, MotivoOnline } from '../../data/types'
import { useStore } from '../../data/store'
import { duracaoMotivo, horariosLivres, motivoInfo, MOTIVOS } from '../../data/regras'
import { useAgora } from '../../lib/useAgora'
import { useTitulo } from '../../lib/useTitulo'
import { formatarDataExtenso, formatarDiaMes, formatarHora, nomeDiaCurto, proximosDiasUteis } from '../../lib/datas'
import { primeiroNome } from '../../lib/formato'
import { Icone } from '../../components/Icone'
import { CabecalhoPaciente, RodapePaciente } from './CabecalhoPaciente'
import './Paciente.css'
import './AgendarPaciente.css'

const QUALQUER = 'qualquer'

export function AgendarPaciente() {
  useTitulo('Agendar horário')
  const { state, acoes } = useStore()
  const { hoje } = useAgora()
  const [motivo, setMotivo] = useState<MotivoOnline | null>(null)
  const [dentista, setDentista] = useState<ID | typeof QUALQUER | null>(null)
  const [dia, setDia] = useState<string | null>(null)
  const [hora, setHora] = useState<Hora | null>(null)
  const [nome, setNome] = useState('')
  const [telefone, setTelefone] = useState('')
  const [erro, setErro] = useState('')
  const [enviado, setEnviado] = useState<{ dentistaId: ID; dia: string; hora: string; motivo: MotivoOnline } | null>(null)

  const dias = useMemo(() => proximosDiasUteis(hoje, 5), [hoje])
  const info = motivo ? motivoInfo(motivo) : null
  const dentistasPossiveis = info ? state.dentistas.filter((d) => !info.dentistas || info.dentistas.includes(d.id)) : []
  const duracao = motivo ? duracaoMotivo(state, motivo) : 30

  /** Horário -> primeiro dentista livre naquele horário (respeita a escolha do paciente). */
  function livresNoDia(d: string): Map<Hora, ID> {
    const mapa = new Map<Hora, ID>()
    const candidatos = dentista === QUALQUER ? dentistasPossiveis : dentistasPossiveis.filter((x) => x.id === dentista)
    for (const den of candidatos) {
      for (const h of horariosLivres(state, den.id, d, duracao)) if (!mapa.has(h)) mapa.set(h, den.id)
    }
    return new Map([...mapa.entries()].sort((a, b) => a[0].localeCompare(b[0])))
  }

  const livres = dia && dentista ? livresNoDia(dia) : new Map<Hora, ID>()
  const dentistaEscolhido = hora ? state.dentistas.find((d) => d.id === livres.get(hora)) : undefined

  function escolherMotivo(m: MotivoOnline) {
    setMotivo(m)
    const restritos = motivoInfo(m).dentistas
    setDentista(restritos && restritos.length === 1 ? restritos[0]! : null)
    setDia(null)
    setHora(null)
  }

  function enviar(e: FormEvent) {
    e.preventDefault()
    if (!motivo || !dentista || !dia || !hora || !dentistaEscolhido) return
    if (nome.trim().split(/\s+/).length < 2) {
      setErro('Digite seu nome e sobrenome.')
      return
    }
    if (telefone.replace(/\D/g, '').length < 10) {
      setErro('Digite um telefone com DDD, por exemplo (79) 99999-0000.')
      return
    }
    // Confere de novo se o horário continua livre
    if (!livresNoDia(dia).has(hora)) {
      setErro('Este horário acabou de ser ocupado. Escolha outro, por favor.')
      setHora(null)
      return
    }
    acoes.criarPedido({
      nome: nome.trim(), telefone: telefone.trim(), motivo, dentistaId: dentistaEscolhido.id,
      qualquerDentista: dentista === QUALQUER, data: dia, hora,
    })
    setEnviado({ dentistaId: dentistaEscolhido.id, dia, hora, motivo })
  }

  if (enviado) {
    const den = state.dentistas.find((d) => d.id === enviado.dentistaId)
    return (
      <div className="pp">
        <CabecalhoPaciente titulo="Pedido enviado" subtitulo="Falta só a confirmação da clínica." />
        <main className="pp-conteudo">
          <section className="pp-cartao pp-confirmacao" aria-live="polite">
            <span className="pp-confirmacao-icone"><Icone nome="check" tamanho={28} /></span>
            <h2>Recebemos seu pedido, {primeiroNome(nome)}</h2>
            <p className="texto-suave texto-pequeno">A recepção confirma pelo WhatsApp {telefone} em breve.</p>
            <dl className="pp-resumo">
              <div><dt>O que</dt><dd>{motivoInfo(enviado.motivo).label}</dd></div>
              <div><dt>Quando</dt><dd>{formatarDataExtenso(enviado.dia)}, {formatarHora(enviado.hora)}</dd></div>
              <div><dt>Com</dt><dd>{den?.nome}</dd></div>
            </dl>
            <button
              type="button"
              className="botao"
              style={{ marginTop: 16 }}
              onClick={() => { setEnviado(null); setMotivo(null); setDentista(null); setDia(null); setHora(null) }}
            >
              Fazer outro pedido
            </button>
          </section>
          <RodapePaciente />
        </main>
      </div>
    )
  }

  return (
    <div className="pp">
      <CabecalhoPaciente titulo="Agende seu horário" subtitulo="Escolha o que precisa e um horário livre. A clínica confirma em seguida." />
      <main className="pp-conteudo">
        <section className="pp-cartao" aria-labelledby="ag-passo1">
          <h2 id="ag-passo1"><span className="ag-passo">1</span> O que você precisa?</h2>
          <div className="ag-opcoes" role="radiogroup" aria-labelledby="ag-passo1">
            {MOTIVOS.map((m) => (
              <label key={m.id} className={`ag-opcao ${motivo === m.id ? 'ag-opcao--ativa' : ''}`}>
                <input type="radio" name="motivo" checked={motivo === m.id} onChange={() => escolherMotivo(m.id)} />
                <strong>{m.label}</strong>
                <span>{m.descricao}</span>
              </label>
            ))}
          </div>
        </section>

        {motivo && (
          <section className="pp-cartao" aria-labelledby="ag-passo2">
            <h2 id="ag-passo2"><span className="ag-passo">2</span> Com quem?</h2>
            <div className="ag-opcoes" role="radiogroup" aria-labelledby="ag-passo2">
              {dentistasPossiveis.length > 1 && (
                <label className={`ag-opcao ${dentista === QUALQUER ? 'ag-opcao--ativa' : ''}`}>
                  <input type="radio" name="dentista" checked={dentista === QUALQUER} onChange={() => { setDentista(QUALQUER); setHora(null) }} />
                  <strong>Qualquer dentista</strong>
                  <span>Mais horários disponíveis</span>
                </label>
              )}
              {dentistasPossiveis.map((d) => (
                <label key={d.id} className={`ag-opcao ${dentista === d.id ? 'ag-opcao--ativa' : ''}`}>
                  <input type="radio" name="dentista" checked={dentista === d.id} onChange={() => { setDentista(d.id); setHora(null) }} />
                  <strong>{d.nome}</strong>
                  <span>{d.especialidade}</span>
                </label>
              ))}
            </div>
          </section>
        )}

        {motivo && dentista && (
          <section className="pp-cartao" aria-labelledby="ag-passo3">
            <h2 id="ag-passo3"><span className="ag-passo">3</span> Qual dia?</h2>
            <div className="ag-dias" role="radiogroup" aria-labelledby="ag-passo3">
              {dias.map((d) => {
                const qtd = livresNoDia(d).size
                return (
                  <label key={d} className={`ag-dia ${dia === d ? 'ag-dia--ativo' : ''} ${qtd === 0 ? 'ag-dia--cheio' : ''}`}>
                    <input
                      type="radio"
                      name="dia"
                      checked={dia === d}
                      disabled={qtd === 0}
                      onChange={() => { setDia(d); setHora(null) }}
                      aria-label={`${formatarDataExtenso(d)}, ${qtd} horários livres`}
                    />
                    <span className="ag-dia-nome">{nomeDiaCurto(d)}</span>
                    <strong>{formatarDiaMes(d)}</strong>
                    <span className="ag-dia-qtd">{qtd === 0 ? 'lotado' : `${qtd} livres`}</span>
                  </label>
                )
              })}
            </div>
          </section>
        )}

        {motivo && dentista && dia && (
          <section className="pp-cartao" aria-labelledby="ag-passo4">
            <h2 id="ag-passo4"><span className="ag-passo">4</span> Qual horário?</h2>
            <p className="texto-pequeno texto-suave" style={{ marginBottom: 12 }}>
              {formatarDataExtenso(dia)} · duração de {duracao} min
            </p>
            {livres.size === 0 ? (
              <p className="texto-suave">Sem horários livres neste dia.</p>
            ) : (
              <div className="ag-horas" role="radiogroup" aria-labelledby="ag-passo4">
                {[...livres.keys()].map((h) => (
                  <label key={h} className={`ag-hora ${hora === h ? 'ag-hora--ativa' : ''}`}>
                    <input type="radio" name="hora" checked={hora === h} onChange={() => setHora(h)} />
                    {h}
                  </label>
                ))}
              </div>
            )}
          </section>
        )}

        {motivo && dentista && dia && hora && dentistaEscolhido && (
          <section className="pp-cartao" aria-labelledby="ag-passo5">
            <h2 id="ag-passo5"><span className="ag-passo">5</span> Confira e peça o horário</h2>
            <dl className="pp-resumo" style={{ marginTop: 0, marginBottom: 16 }}>
              <div><dt>O que</dt><dd>{info?.label}</dd></div>
              <div><dt>Quando</dt><dd>{formatarDataExtenso(dia)}, {formatarHora(hora)}</dd></div>
              <div><dt>Com</dt><dd>{dentistaEscolhido.nome}{dentista === QUALQUER ? ' (primeiro disponível)' : ''}</dd></div>
            </dl>
            <form onSubmit={enviar} noValidate className="ag-form">
              <div className="campo">
                <label htmlFor="ag-nome">Nome completo</label>
                <input id="ag-nome" value={nome} onChange={(e) => { setNome(e.target.value); setErro('') }} autoComplete="name" />
              </div>
              <div className="campo">
                <label htmlFor="ag-tel">WhatsApp</label>
                <input id="ag-tel" type="tel" inputMode="tel" value={telefone} onChange={(e) => { setTelefone(e.target.value); setErro('') }} autoComplete="tel" placeholder="(79) 99999-0000" />
              </div>
              {erro && <p className="erro" role="alert"><Icone nome="alerta" tamanho={18} />{erro}</p>}
              <button type="submit" className="botao pp-botao">Pedir este horário</button>
            </form>
          </section>
        )}

        <RodapePaciente />
      </main>
    </div>
  )
}
