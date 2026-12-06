import { Link } from 'react-router-dom'
import type { Consulta, StatusConsulta } from '../../data/types'
import { podeRemarcar } from './GradeAgenda'
import { useStore } from '../../data/store'
import { faltasDoPaciente, STATUS_LABEL } from '../../data/regras'
import { formatarDataExtenso, horaParaMin, idade, minParaHora } from '../../lib/datas'
import { Painel } from '../Painel'
import { AlertasSaude, PilulaStatus } from '../Pilulas'
import { Icone } from '../Icone'
import { useNotificacao } from '../Notificacao'
import { brl } from '../../lib/formato'
import './PainelConsulta.css'

const ACOES: { status: StatusConsulta; rotulo: string }[] = [
  { status: 'confirmado', rotulo: 'Confirmar' },
  { status: 'na_cadeira', rotulo: 'Na cadeira' },
  { status: 'concluido', rotulo: 'Concluir' },
  { status: 'faltou', rotulo: 'Faltou' },
  { status: 'cancelado', rotulo: 'Cancelar' },
]

interface Props {
  consultaId: string | null
  hoje: string
  aoFechar: () => void
  /** Sem isso (ex.: tela Seu dia), o botão de remarcar não aparece. */
  aoRemarcar?: (c: Consulta) => void
}

export function PainelConsulta({ consultaId, hoje, aoFechar, aoRemarcar }: Props) {
  const { state, acoes } = useStore()
  const avisar = useNotificacao()
  const c = state.consultas.find((x) => x.id === consultaId)
  const pac = c && state.pacientes.find((p) => p.id === c.pacienteId)
  const den = c && state.dentistas.find((d) => d.id === c.dentistaId)
  const proc = c && state.procedimentos.find((p) => p.id === c.procedimentoId)
  const faltas = c ? faltasDoPaciente(state.consultas, c.pacienteId) : 0
  const venda = c ? state.vendas.find((v) => v.consultaId === c.id) : undefined

  return (
    <Painel
      aberto={Boolean(c)}
      titulo={pac?.nome ?? 'Consulta'}
      subtitulo={pac && (
        <>
          {pac.nascimento ? `${idade(pac.nascimento, hoje)} anos · ` : ''}
          {pac.convenio ?? 'Particular'} · {pac.telefone}
        </>
      )}
      aoFechar={aoFechar}
    >
      {c && pac && (
        <div className="painel-consulta">
          <div className="pc-resumo cartao">
            <div className="pc-linha">
              <Icone nome="relogio" tamanho={18} />
              <span>
                <strong>{c.hora} às {minParaHora(horaParaMin(c.hora) + c.duracao)}</strong>
                <span className="texto-suave"> · {formatarDataExtenso(c.data)}</span>
              </span>
            </div>
            <div className="pc-linha">
              <Icone nome="dente" tamanho={18} />
              <span>{proc?.nome} <span className="texto-suave">({c.duracao} min)</span></span>
            </div>
            <div className="pc-linha">
              <Icone nome="cadeira" tamanho={18} />
              <span>{den?.nome} <span className="texto-suave">· cadeira {den?.cadeira}</span></span>
            </div>
            <div className="pc-linha">
              <span className="pc-rotulo">Status</span>
              <PilulaStatus status={c.status} />
            </div>
            {c.observacao && <p className="pc-obs texto-pequeno">{c.observacao}</p>}
          </div>

          {(pac.alertas.length > 0 || faltas >= 2) && (
            <section aria-labelledby="pc-alertas">
              <h3 id="pc-alertas" className="pc-subtitulo">Alertas</h3>
              <AlertasSaude alertas={pac.alertas} />
              {faltas >= 2 && (
                <p className="erro" style={{ marginTop: 8 }}>
                  <Icone nome="alerta" tamanho={18} />
                  Paciente com {faltas} faltas. Confirme por telefone antes do horário.
                </p>
              )}
            </section>
          )}

          <section aria-labelledby="pc-status">
            <h3 id="pc-status" className="pc-subtitulo">Mudar status</h3>
            <div className="pc-acoes">
              {ACOES.map((a) => (
                <button
                  key={a.status}
                  type="button"
                  className={`botao ${a.status === 'cancelado' || a.status === 'faltou' ? 'botao--perigo' : ''} ${a.status === 'na_cadeira' ? 'botao--primario' : ''}`}
                  disabled={c.status === a.status}
                  aria-pressed={c.status === a.status}
                  onClick={() => {
                    acoes.mudarStatusConsulta(c.id, a.status)
                    avisar(`${pac.nome}: ${STATUS_LABEL[a.status].toLowerCase()}`)
                  }}
                >
                  {a.rotulo}
                </button>
              ))}
            </div>
          </section>

          {(c.status === 'concluido' || c.status === 'na_cadeira') && (
            <section aria-labelledby="pc-caixa">
              <h3 id="pc-caixa" className="pc-subtitulo">Pagamento</h3>
              {venda ? (
                <p className="texto-pequeno pc-pago">
                  <Icone nome="check" tamanho={16} /> Cobrada no caixa: venda nº {venda.numero}, {brl(venda.total)}
                </p>
              ) : (
                <Link to={`/caixa?consulta=${c.id}`} className="botao botao--primario botao--bloco">
                  <Icone nome="recibo" tamanho={18} />
                  Cobrar no caixa
                </Link>
              )}
            </section>
          )}

          {aoRemarcar && podeRemarcar(c) && (
            <section aria-labelledby="pc-remarcar">
              <h3 id="pc-remarcar" className="pc-subtitulo">Remarcar</h3>
              <button type="button" className="botao botao--bloco" onClick={() => aoRemarcar(c)}>
                <Icone nome="relogio" tamanho={18} />
                Mudar dia, hora ou dentista
              </button>
              <p className="texto-pequeno texto-suave pc-dica">Na agenda, você também pode arrastar o balão para outro horário, outro dentista ou outro dia da semana.</p>
            </section>
          )}

          <Link to={`/pacientes/${pac.id}`} className="botao botao--bloco">
            <Icone nome="orcamentos" tamanho={18} />
            Abrir prontuário
          </Link>
        </div>
      )}
    </Painel>
  )
}
