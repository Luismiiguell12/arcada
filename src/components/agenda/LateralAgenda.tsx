import { useState } from 'react'
import { useStore } from '../../data/store'
import { motivoInfo } from '../../data/regras'
import { formatarDataCurta, formatarHoraMomento, nomeDiaCurto, diasEntre } from '../../lib/datas'
import { primeiroNome } from '../../lib/formato'
import { Icone } from '../Icone'
import { useNotificacao } from '../Notificacao'
import type { ValoresIniciais } from './FormAgendar'
import { FormEspera } from './FormEspera'
import { Painel } from '../Painel'
import { EnviarConfirmacoes } from './EnviarConfirmacoes'
import { abrirWhatsApp, enderecoDoSistema, mensagens } from '../../lib/whatsapp'
import { hojeISO } from '../../lib/datas'
import './LateralAgenda.css'

interface Props {
  dia: string
  hoje: string
  aoAgendarDaEspera: (v: ValoresIniciais) => void
}

export function LateralAgenda({ dia, hoje, aoAgendarDaEspera }: Props) {
  return (
    <aside className="lateral-agenda" aria-label="Painéis da agenda">
      <Confirmacoes dia={dia} hoje={hoje} />
      <PedidosOnline />
      <ListaEspera hoje={hoje} aoAgendar={aoAgendarDaEspera} />
    </aside>
  )
}

function Confirmacoes({ dia, hoje }: { dia: string; hoje: string }) {
  const { state } = useStore()
  const [enviando, setEnviando] = useState(false)
  const doDia = state.consultas.filter((c) => c.data === dia && c.status !== 'cancelado')
  const confirmadas = doDia.filter((c) => c.status !== 'aguardando').length
  const pendentes = doDia.filter((c) => c.status === 'aguardando')
  const total = doDia.length
  const fracao = total ? confirmadas / total : 0
  const ultimoReenvio = pendentes.map((c) => c.confirmacaoReenviadaEm).filter(Boolean).sort().pop()
  const jaEnviadas = pendentes.filter((c) => c.confirmacaoReenviadaEm).length
  const titulo = dia === hoje ? 'Confirmações de hoje' : `Confirmações de ${nomeDiaCurto(dia)}, ${formatarDataCurta(dia)}`

  return (
    <section className="superficie lateral-cartao" aria-labelledby="lat-conf">
      <h2 id="lat-conf" className="lateral-titulo">{titulo}</h2>
      <p className="conf-numero">
        <strong>{confirmadas}</strong> de {total}
        <span className="texto-suave texto-pequeno"> confirmadas</span>
      </p>
      <div
        className="conf-barra"
        role="progressbar"
        aria-label="Consultas confirmadas"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={confirmadas}
      >
        <span style={{ width: `${fracao * 100}%` }} />
      </div>
      {pendentes.length > 0 ? (
        <>
          <ul className="conf-pendentes texto-pequeno">
            {pendentes.map((c) => {
              const pac = state.pacientes.find((p) => p.id === c.pacienteId)
              return (
                <li key={c.id}>
                  <span className="numero">{c.hora}</span> {pac?.nome}
                  {c.confirmacaoReenviadaEm && <span className="conf-enviada" title={`Mensagem enviada às ${formatarHoraMomento(c.confirmacaoReenviadaEm)}`}><Icone nome="check" tamanho={12} /><span className="visualmente-oculto">mensagem enviada</span></span>}
                </li>
              )
            })}
          </ul>
          <button
            type="button"
            className="botao botao--bloco"
            onClick={() => setEnviando(true)}
          >
            <Icone nome="enviar" tamanho={18} />
            Pedir confirmação no WhatsApp
          </button>
          {ultimoReenvio && (
            <p className="texto-pequeno texto-suave conf-reenvio">
              {jaEnviadas} de {pendentes.length} já {jaEnviadas === 1 ? 'recebeu' : 'receberam'} a mensagem · último envio às {formatarHoraMomento(ultimoReenvio)}
            </p>
          )}
          <EnviarConfirmacoes aberto={enviando} dia={dia} hoje={hoje} aoFechar={() => setEnviando(false)} />
        </>
      ) : (
        total > 0 && <p className="texto-pequeno texto-suave">Todos os pacientes confirmaram.</p>
      )}
    </section>
  )
}

function PedidosOnline() {
  const { state, acoes } = useStore()
  const avisar = useNotificacao()
  const [erros, setErros] = useState<Record<string, string>>({})
  const pendentes = state.pedidos.filter((p) => p.status === 'pendente').sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora))

  return (
    <section className="superficie lateral-cartao" aria-labelledby="lat-ped">
      <h2 id="lat-ped" className="lateral-titulo">
        Pedidos online
        {pendentes.length > 0 && <span className="pilula pilula--gengiva">{pendentes.length}</span>}
      </h2>
      {pendentes.length === 0 ? (
        <p className="texto-pequeno texto-suave">Nenhum pedido pendente.</p>
      ) : (
        <ul className="lista-separada">
          {pendentes.map((p) => {
            const den = state.dentistas.find((d) => d.id === p.dentistaId)
            const jaPaciente = state.pacientes.some((x) => x.nome.toLowerCase() === p.nome.toLowerCase())
            return (
              <li key={p.id} className="pedido">
                <div>
                  <strong>{p.nome}</strong>
                  <p className="texto-pequeno">{motivoInfo(p.motivo).label}</p>
                  <p className="texto-pequeno texto-suave">
                    {nomeDiaCurto(p.data)}, {formatarDataCurta(p.data)} às {p.hora} · {den?.nome}
                    {p.qualquerDentista ? ' (qualquer dentista)' : ''}
                  </p>
                  <p className="texto-pequeno texto-suave">{p.telefone} · {jaPaciente ? 'já é paciente' : 'paciente novo'}</p>
                </div>
                {erros[p.id] && <p className="erro" role="alert">{erros[p.id]}</p>}
                <div className="linha-acoes">
                  <button
                    type="button"
                    className="botao botao--primario botao--pequeno"
                    onClick={() => {
                      const r = acoes.aprovarPedido(p.id)
                      if (!r.ok) {
                        setErros((e) => ({ ...e, [p.id]: r.erro }))
                        return
                      }
                      const proc = state.procedimentos.find((x) => x.id === motivoInfo(p.motivo).procedimentoId)
                      const texto = mensagens.agendada({
                        paciente: p.nome, clinica: state.clinica, procedimento: proc?.nome ?? motivoInfo(p.motivo).label,
                        dentista: den?.nome ?? 'nossa equipe', data: p.data, hora: p.hora, hoje: hojeISO(),
                      })
                      avisar(`Consulta de ${primeiroNome(p.nome)} criada na agenda`, {
                        acao: { rotulo: 'Avisar no WhatsApp', aoClicar: () => abrirWhatsApp(p.telefone, texto) },
                      })
                    }}
                  >
                    <Icone nome="check" tamanho={16} /> Aprovar
                  </button>
                  <button
                    type="button"
                    className="botao botao--perigo botao--pequeno"
                    onClick={() => {
                      acoes.recusarPedido(p.id)
                      const texto = mensagens.pedidoRecusado({
                        paciente: p.nome, clinica: state.clinica, data: p.data, hora: p.hora, hoje: hojeISO(), linkAgendar: enderecoDoSistema('p/agendar'),
                      })
                      avisar(`Pedido de ${primeiroNome(p.nome)} recusado`, {
                        acao: { rotulo: 'Avisar no WhatsApp', aoClicar: () => abrirWhatsApp(p.telefone, texto) },
                      })
                    }}
                  >
                    Recusar
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

function ListaEspera({ hoje, aoAgendar }: { hoje: string; aoAgendar: (v: ValoresIniciais) => void }) {
  const { state } = useStore()
  const avisar = useNotificacao()
  const [adicionando, setAdicionando] = useState(false)
  return (
    <section className="superficie lateral-cartao" aria-labelledby="lat-esp">
      <h2 id="lat-esp" className="lateral-titulo">Lista de espera</h2>
      <Painel aberto={adicionando} titulo="Adicionar à lista de espera" aoFechar={() => setAdicionando(false)}>
        {adicionando && (
          <FormEspera
            iniciais={{}}
            aoCancelar={() => setAdicionando(false)}
            aoSalvar={(nome) => {
              setAdicionando(false)
              avisar(`${nome} entrou na lista de espera`)
            }}
          />
        )}
      </Painel>
      {state.espera.length === 0 ? (
        <p className="texto-pequeno texto-suave">Ninguém na lista de espera.</p>
      ) : (
        <ul className="lista-separada">
          {state.espera.map((e) => {
            const pac = state.pacientes.find((p) => p.id === e.pacienteId)
            const proc = state.procedimentos.find((p) => p.id === e.procedimentoId)
            const dias = diasEntre(e.desde, hoje)
            return (
              <li key={e.id} className="espera">
                <div>
                  <strong>{pac?.nome}</strong>
                  <p className="texto-pequeno">{proc?.nome}</p>
                  <p className="texto-pequeno texto-suave">{e.preferencia} · há {dias} {dias === 1 ? 'dia' : 'dias'}</p>
                </div>
                <button
                  type="button"
                  className="botao botao--pequeno"
                  onClick={() => aoAgendar({ pacienteId: e.pacienteId, procedimentoId: e.procedimentoId, data: hoje, esperaId: e.id })}
                  aria-label={`Agendar ${pac?.nome ?? ''}`}
                >
                  Agendar
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <button type="button" className="botao botao--pequeno espera-adicionar" onClick={() => setAdicionando(true)}>
        <Icone nome="mais" tamanho={16} /> Adicionar à lista de espera
      </button>
    </section>
  )
}
