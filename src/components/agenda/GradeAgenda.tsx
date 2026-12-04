import type { Consulta, Dentista } from '../../data/types'
import { useStore } from '../../data/store'
import { AGENDA_FIM, AGENDA_INICIO, AGENDA_PASSO, faltasDoPaciente, STATUS_LABEL } from '../../data/regras'
import { horaParaMin, minParaHora, formatarHora } from '../../lib/datas'
import { Icone } from '../Icone'
import './GradeAgenda.css'

interface Props {
  dia: string
  hoje: string
  minutosAgora: number
  aoAbrirConsulta: (c: Consulta) => void
}

const ALTURA_FAIXA = 44 // px por 30 minutos

export function GradeAgenda({ dia, hoje, minutosAgora, aoAbrirConsulta }: Props) {
  const { state } = useStore()
  const faixas: number[] = []
  for (let m = AGENDA_INICIO; m < AGENDA_FIM; m += AGENDA_PASSO) faixas.push(m)
  const alturaTotal = faixas.length * ALTURA_FAIXA
  const consultasDia = state.consultas.filter((c) => c.data === dia)
  const mostrarAgora = dia === hoje && minutosAgora >= AGENDA_INICIO && minutosAgora <= AGENDA_FIM
  const topoAgora = ((minutosAgora - AGENDA_INICIO) / AGENDA_PASSO) * ALTURA_FAIXA

  return (
    <div className="grade-rolagem" role="region" aria-label="Agenda do dia por dentista" tabIndex={0}>
      <div className="grade" style={{ ['--colunas' as string]: state.dentistas.length }}>
        <div className="grade-linha grade-topo">
        <div className="grade-canto" aria-hidden="true" />
        {state.dentistas.map((d) => (
          <div key={d.id} className="grade-cabecalho-coluna">
            <strong>{d.nome}</strong>
            <span>Cadeira {d.cadeira}</span>
          </div>
        ))}
        </div>

        <div className="grade-linha grade-corpo">
        <div className="grade-horas" style={{ height: alturaTotal }} aria-hidden="true">
          {faixas.map((m) => (
            <span key={m} style={{ height: ALTURA_FAIXA }}>{m % 60 === 0 ? formatarHora(minParaHora(m)) : ''}</span>
          ))}
        </div>

        {state.dentistas.map((d) => (
          <ColunaDentista
            key={d.id}
            dentista={d}
            consultas={consultasDia.filter((c) => c.dentistaId === d.id)}
            altura={alturaTotal}
            aoAbrirConsulta={aoAbrirConsulta}
          />
        ))}

        {mostrarAgora && (
          <div className="grade-agora" style={{ top: topoAgora }} aria-hidden="true">
            <span>{minParaHora(minutosAgora)}</span>
          </div>
        )}
        </div>
      </div>
    </div>
  )
}

function ColunaDentista({ dentista, consultas, altura, aoAbrirConsulta }: {
  dentista: Dentista
  consultas: Consulta[]
  altura: number
  aoAbrirConsulta: (c: Consulta) => void
}) {
  const { state } = useStore()
  // Canceladas ficam de fora da grade (liberam o horário); aparecem só na lista do dia.
  const visiveis = consultas.filter((c) => c.status !== 'cancelado').sort((a, b) => a.hora.localeCompare(b.hora))
  return (
    <div className="grade-coluna" style={{ height: altura }}>
      <ul aria-label={`Consultas de ${dentista.nome}`}>
        {visiveis.length === 0 && <li className="visualmente-oculto">Nenhuma consulta</li>}
        {visiveis.map((c) => {
          const pac = state.pacientes.find((p) => p.id === c.pacienteId)
          const proc = state.procedimentos.find((p) => p.id === c.procedimentoId)
          const faltas = faltasDoPaciente(state.consultas, c.pacienteId)
          const inicio = horaParaMin(c.hora)
          const top = ((inicio - AGENDA_INICIO) / AGENDA_PASSO) * ALTURA_FAIXA
          const height = (c.duracao / AGENDA_PASSO) * ALTURA_FAIXA
          const curto = c.duracao <= 30
          const fim = minParaHora(inicio + c.duracao)
          return (
            <li key={c.id} className="grade-item" style={{ top: top + 1, height: height - 2 }}>
              <button
                type="button"
                className={`bloco bloco--${c.status} ${curto ? 'bloco--curto' : ''}`}
                onClick={() => aoAbrirConsulta(c)}
                aria-label={`${c.hora} a ${fim}, ${pac?.nome ?? 'Paciente'}, ${proc?.nome ?? ''}, ${STATUS_LABEL[c.status]}${faltas >= 2 ? `, atenção: ${faltas} faltas` : ''}${pac?.alertas.length ? ', tem alerta de saúde' : ''}`}
              >
                <span className="bloco-linha1">
                  <span className="bloco-hora">{c.hora}</span>
                  <span className="bloco-nome">{pac?.nome ?? 'Paciente'}</span>
                </span>
                {!curto && <span className="bloco-proc">{proc?.nome}</span>}
                {(faltas >= 2 || (pac?.alertas.length ?? 0) > 0) && (
                  <span className="bloco-alertas">
                    {faltas >= 2 && (
                      <span className="bloco-alerta" title={`${faltas} faltas`}>
                        <Icone nome="alerta" tamanho={12} /> {faltas} faltas
                      </span>
                    )}
                    {(pac?.alertas.length ?? 0) > 0 && !curto && (
                      <span className="bloco-alerta bloco-alerta--saude" title="Alerta de saúde">
                        <Icone nome="escudo" tamanho={12} /> saúde
                      </span>
                    )}
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
