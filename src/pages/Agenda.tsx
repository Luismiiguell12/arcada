import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { Consulta } from '../data/types'
import { useStore } from '../data/store'
import { useAgora } from '../lib/useAgora'
import { useTitulo } from '../lib/useTitulo'
import { formatarDataExtenso, formatarDiaMes, inicioDaSemana, nomeDiaCurto, somarDias } from '../lib/datas'
import { Icone } from '../components/Icone'
import { GradeAgenda } from '../components/agenda/GradeAgenda'
import { PainelConsulta } from '../components/agenda/PainelConsulta'
import { FormAgendar, type ValoresIniciais } from '../components/agenda/FormAgendar'
import { LateralAgenda } from '../components/agenda/LateralAgenda'
import './Agenda.css'

export function Agenda() {
  useTitulo('Agenda')
  const { state } = useStore()
  const { hoje, minutos } = useAgora()
  const [params, setParams] = useSearchParams()
  const dia = /^\d{4}-\d{2}-\d{2}$/.test(params.get('dia') ?? '') ? params.get('dia')! : hoje
  const [consultaAberta, setConsultaAberta] = useState<string | null>(null)
  const [form, setForm] = useState<ValoresIniciais | null>(null)

  const segunda = inicioDaSemana(dia)
  const semana = Array.from({ length: 7 }, (_, i) => somarDias(segunda, i))
  const irPara = (d: string) => setParams(d === hoje ? {} : { dia: d }, { replace: true })

  const doDia = state.consultas.filter((c) => c.data === dia)
  const canceladas = doDia.filter((c) => c.status === 'cancelado')

  return (
    <div className="pagina pagina--agenda">
      <div className="pagina-cabecalho">
        <div>
          <h1>Agenda</h1>
          <p>{dia === hoje ? 'Hoje, ' : ''}{formatarDataExtenso(dia)}</p>
        </div>
        <button type="button" className="botao botao--primario" onClick={() => setForm({ data: dia })}>
          <Icone nome="mais" tamanho={18} />
          Agendar consulta
        </button>
      </div>

      <nav className="semana" aria-label="Dias da semana">
        <button type="button" className="botao-icone" onClick={() => irPara(somarDias(dia, -7))} aria-label="Semana anterior">
          <Icone nome="esquerda" />
        </button>
        <ul className="semana-dias">
          {semana.map((d) => {
            const qtd = state.consultas.filter((c) => c.data === d && c.status !== 'cancelado').length
            return (
              <li key={d}>
                <button
                  type="button"
                  className={`semana-dia ${d === hoje ? 'semana-dia--hoje' : ''}`}
                  data-soltar-dia={d}
                  aria-pressed={d === dia}
                  aria-label={`${formatarDataExtenso(d)}${d === hoje ? ' (hoje)' : ''}, ${qtd} consultas`}
                  onClick={() => irPara(d)}
                >
                  <span className="semana-nome">{nomeDiaCurto(d)}</span>
                  <span className="semana-num">{formatarDiaMes(d)}</span>
                  <span className="semana-qtd">{qtd > 0 ? qtd : '–'}</span>
                </button>
              </li>
            )
          })}
        </ul>
        <button type="button" className="botao-icone" onClick={() => irPara(somarDias(dia, 7))} aria-label="Próxima semana">
          <Icone nome="direita" />
        </button>
        {dia !== hoje && (
          <button type="button" className="botao botao--pequeno semana-hoje" onClick={() => irPara(hoje)}>Hoje</button>
        )}
      </nav>

      <div className="agenda-corpo">
        <section className="superficie agenda-grade-cartao" aria-label="Grade de horários">
          <ul className="legenda texto-pequeno" aria-label="Legenda">
            <li><span className="legenda-cor bloco--aguardando" /> Aguardando</li>
            <li><span className="legenda-cor bloco--confirmado" /> Confirmado</li>
            <li><span className="legenda-cor bloco--na_cadeira" /> Na cadeira</li>
            <li><span className="legenda-cor bloco--concluido" /> Concluído</li>
            <li><span className="legenda-cor bloco--faltou" /> Faltou</li>
          </ul>
          <GradeAgenda dia={dia} hoje={hoje} minutosAgora={minutos} aoAbrirConsulta={(c: Consulta) => setConsultaAberta(c.id)} />
          {canceladas.length > 0 && (
            <details className="canceladas texto-pequeno">
              <summary>{canceladas.length} {canceladas.length === 1 ? 'consulta cancelada' : 'consultas canceladas'} neste dia</summary>
              <ul>
                {canceladas.map((c) => {
                  const pac = state.pacientes.find((p) => p.id === c.pacienteId)
                  const den = state.dentistas.find((d) => d.id === c.dentistaId)
                  return (
                    <li key={c.id}>
                      <button type="button" className="botao botao--fantasma botao--pequeno" onClick={() => setConsultaAberta(c.id)}>
                        {c.hora} · {pac?.nome} · {den?.nome}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </details>
          )}
        </section>

        <LateralAgenda dia={dia} hoje={hoje} aoAgendarDaEspera={(v) => setForm(v)} />
      </div>

      <PainelConsulta
        consultaId={consultaAberta}
        hoje={hoje}
        aoFechar={() => setConsultaAberta(null)}
        aoRemarcar={(c) => {
          setConsultaAberta(null)
          setForm({ consultaId: c.id, pacienteId: c.pacienteId, dentistaId: c.dentistaId, procedimentoId: c.procedimentoId, data: c.data, hora: c.hora })
        }}
      />
      <FormAgendar
        aberto={form !== null}
        iniciais={form ?? { data: dia }}
        aoFechar={() => setForm(null)}
        aoAgendar={(d) => irPara(d)}
      />
    </div>
  )
}
