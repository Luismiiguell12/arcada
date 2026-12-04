import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import type { Consulta } from '../data/types'
import { useStore } from '../data/store'
import { faltasDoPaciente, STATUS_LABEL } from '../data/regras'
import { useAgora } from '../lib/useAgora'
import { useTitulo } from '../lib/useTitulo'
import { formatarDataExtenso, horaParaMin, minParaHora, idade } from '../lib/datas'
import { Icone } from '../components/Icone'
import { AlertasSaude, PilulaStatus } from '../components/Pilulas'
import { PainelConsulta } from '../components/agenda/PainelConsulta'
import { useNotificacao } from '../components/Notificacao'
import './SeuDia.css'

function saudacao(minutos: number): string {
  if (minutos < 12 * 60) return 'Bom dia'
  if (minutos < 18 * 60) return 'Boa tarde'
  return 'Boa noite'
}

/** "Seu dia": a visão do dentista no celular. */
export function SeuDia() {
  useTitulo('Seu dia')
  const { state, acoes } = useStore()
  const { hoje, minutos } = useAgora()
  const avisar = useNotificacao()
  const [params, setParams] = useSearchParams()
  const [aberta, setAberta] = useState<string | null>(null)

  const doUsuario = state.dentistas.find((d) => d.nome === state.usuarioAtual)
  const dentistaId = params.get('dentista') ?? doUsuario?.id ?? state.dentistas[0]?.id ?? ''
  const dentista = state.dentistas.find((d) => d.id === dentistaId) ?? state.dentistas[0]!

  const consultas = state.consultas
    .filter((c) => c.data === hoje && c.dentistaId === dentista.id && c.status !== 'cancelado')
    .sort((a, b) => a.hora.localeCompare(b.hora))
  const naCadeira = consultas.find((c) => c.status === 'na_cadeira')
  const proximas = consultas.filter((c) => c.status === 'aguardando' || c.status === 'confirmado')
  const proximo = !naCadeira ? proximas[0] : undefined
  const destaque = naCadeira ?? proximo
  const lista = proximas.filter((c) => c.id !== destaque?.id)
  const feitas = consultas.filter((c) => c.status === 'concluido').length
  const faltas = consultas.filter((c) => c.status === 'faltou').length

  return (
    <div className="pagina pagina--estreita">
      <div className="sd-topo">
        <p className="texto-suave texto-pequeno">{formatarDataExtenso(hoje)}</p>
        <h1>{saudacao(minutos)}, {dentista.nome}</h1>
      </div>

      <div className="sd-dentistas" role="group" aria-label="Ver o dia de">
        {state.dentistas.map((d) => (
          <button
            key={d.id}
            type="button"
            aria-pressed={d.id === dentista.id}
            onClick={() => setParams({ dentista: d.id }, { replace: true })}
          >
            {d.nome.replace(/^Dra?\.\s/, '')}
          </button>
        ))}
      </div>

      {destaque ? (
        <CartaoCadeira
          consulta={destaque}
          agora={Boolean(naCadeira)}
          hoje={hoje}
          aoChamar={() => {
            acoes.mudarStatusConsulta(destaque.id, 'na_cadeira')
            avisar('Paciente chamado para a cadeira')
          }}
          aoConcluir={() => {
            acoes.mudarStatusConsulta(destaque.id, 'concluido')
            avisar('Atendimento concluído')
          }}
        />
      ) : (
        <section className="sd-cartao sd-cartao--vazio" aria-label="Cadeira">
          <Icone nome="check" tamanho={28} />
          <h2>{consultas.length ? 'Agenda de hoje encerrada' : 'Sem consultas hoje'}</h2>
          <p>{consultas.length ? `${feitas} ${feitas === 1 ? 'atendimento concluído' : 'atendimentos concluídos'}.` : 'Aproveite para colocar a evolução em dia.'}</p>
        </section>
      )}

      <section className="sd-resumo" aria-label="Resumo do dia">
        <div><strong className="numero">{consultas.length}</strong><span>no dia</span></div>
        <div><strong className="numero">{feitas}</strong><span>concluídas</span></div>
        <div><strong className="numero">{proximas.length}</strong><span>a atender</span></div>
        <div><strong className="numero">{faltas}</strong><span>faltas</span></div>
      </section>

      <section aria-labelledby="sd-proximos">
        <div className="secao-titulo">
          <h2 id="sd-proximos">Próximos horários</h2>
          <Link to="/agenda" className="texto-pequeno sd-link">Agenda completa</Link>
        </div>
        {lista.length === 0 ? (
          <p className="superficie vazio">Nenhum outro paciente hoje.</p>
        ) : (
          <ul className="sd-lista">
            {lista.map((c) => {
              const pac = state.pacientes.find((p) => p.id === c.pacienteId)
              const proc = state.procedimentos.find((p) => p.id === c.procedimentoId)
              const nFaltas = faltasDoPaciente(state.consultas, c.pacienteId)
              const atrasado = horaParaMin(c.hora) < minutos
              return (
                <li key={c.id}>
                  <button type="button" className="sd-item" onClick={() => setAberta(c.id)}>
                    <span className="sd-hora numero">
                      {c.hora}
                      <small>{c.duracao} min</small>
                    </span>
                    <span className="sd-item-texto">
                      <strong>{pac?.nome}</strong>
                      <span className="texto-pequeno texto-suave">{proc?.nome}</span>
                      {(pac?.alertas.length || nFaltas >= 2) ? (
                        <span className="sd-item-alertas">
                          {pac && <AlertasSaude alertas={pac.alertas} compacto />}
                          {nFaltas >= 2 && <span className="pilula">{nFaltas} faltas</span>}
                        </span>
                      ) : null}
                    </span>
                    <span className="sd-item-status">
                      <PilulaStatus status={c.status} />
                      {atrasado && <span className="texto-pequeno sd-atrasado">atrasado</span>}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <PainelConsulta consultaId={aberta} hoje={hoje} aoFechar={() => setAberta(null)} />
    </div>
  )
}

function CartaoCadeira({ consulta, agora, hoje, aoChamar, aoConcluir }: {
  consulta: Consulta
  agora: boolean
  hoje: string
  aoChamar: () => void
  aoConcluir: () => void
}) {
  const { state } = useStore()
  const pac = state.pacientes.find((p) => p.id === consulta.pacienteId)
  const proc = state.procedimentos.find((p) => p.id === consulta.procedimentoId)
  const faltas = faltasDoPaciente(state.consultas, consulta.pacienteId)
  const fim = minParaHora(horaParaMin(consulta.hora) + consulta.duracao)
  const ultimaEvolucao = state.evolucoes
    .filter((e) => e.pacienteId === consulta.pacienteId)
    .sort((a, b) => b.em.localeCompare(a.em))[0]

  return (
    <section className="sd-cartao" aria-labelledby="sd-cadeira">
      <p className="sd-cartao-rotulo">
        {agora ? <><span className="sd-pulso" aria-hidden="true" /> Na cadeira agora</> : 'Próximo paciente'}
      </p>
      <h2 id="sd-cadeira">{pac?.nome}</h2>
      <p className="sd-cartao-info">
        {pac?.nascimento ? `${idade(pac.nascimento, hoje)} anos · ` : ''}{proc?.nome} · {consulta.hora} às {fim}
      </p>
      {consulta.observacao && <p className="sd-cartao-obs">{consulta.observacao}</p>}

      {(pac && pac.alertas.length > 0) || faltas >= 2 ? (
        <div className="sd-cartao-alertas">
          {pac && <AlertasSaude alertas={pac.alertas} />}
          {faltas >= 2 && <span className="pilula">{faltas} faltas</span>}
        </div>
      ) : (
        <p className="sd-cartao-semalerta">Sem alertas de saúde.</p>
      )}

      {ultimaEvolucao && (
        <p className="sd-cartao-evolucao">
          <span>Última evolução:</span> {ultimaEvolucao.texto}
        </p>
      )}

      <div className="sd-cartao-acoes">
        {agora ? (
          <button type="button" className="botao sd-botao-claro" onClick={aoConcluir}>
            <Icone nome="check" tamanho={18} /> Concluir
          </button>
        ) : (
          <button type="button" className="botao sd-botao-claro" onClick={aoChamar}>
            <Icone nome="cadeira" tamanho={18} /> Chamar para a cadeira
          </button>
        )}
        <Link to={`/pacientes/${consulta.pacienteId}`} className="botao sd-botao-contorno">Prontuário</Link>
      </div>
      <span className="visualmente-oculto">Status: {STATUS_LABEL[consulta.status]}</span>
    </section>
  )
}
