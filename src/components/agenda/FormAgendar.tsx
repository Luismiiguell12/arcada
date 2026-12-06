import { useEffect, useState, type FormEvent } from 'react'
import { useStore } from '../../data/store'
import { AGENDA_FIM, AGENDA_INICIO, AGENDA_PASSO } from '../../data/regras'
import { horaParaMin, minParaHora } from '../../lib/datas'
import { brl } from '../../lib/formato'
import { Painel } from '../Painel'
import { Icone } from '../Icone'
import { useNotificacao } from '../Notificacao'
import { FormPaciente } from '../FormPaciente'
import { FormEspera, preferenciaDoHorario } from './FormEspera'
import { CampoBusca } from '../CampoBusca'
import { opcoesPacientes, opcoesProcedimentos } from '../opcoesBusca'
import { useRemarcar } from './useRemarcar'
import { abrirWhatsApp, mensagens } from '../../lib/whatsapp'
import { hojeISO } from '../../lib/datas'

export interface ValoresIniciais {
  pacienteId?: string
  procedimentoId?: string
  dentistaId?: string
  data: string
  hora?: string
  /** Entrada da lista de espera a remover quando agendar. */
  esperaId?: string
  /** Quando vem preenchido, o formulário remarca essa consulta em vez de criar outra. */
  consultaId?: string
}

interface Props {
  aberto: boolean
  iniciais: ValoresIniciais
  aoFechar: () => void
  aoAgendar?: (data: string) => void
}

const HORARIOS: string[] = []
for (let m = AGENDA_INICIO; m < AGENDA_FIM; m += AGENDA_PASSO) HORARIOS.push(minParaHora(m))

export function FormAgendar({ aberto, iniciais, aoFechar, aoAgendar }: Props) {
  const { state, acoes } = useStore()
  const avisar = useNotificacao()
  const remarcar = useRemarcar()
  const editando = Boolean(iniciais.consultaId)
  const [pacienteId, setPacienteId] = useState('')
  const [dentistaId, setDentistaId] = useState('')
  const [procedimentoId, setProcedimentoId] = useState('')
  const [data, setData] = useState('')
  const [hora, setHora] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [cadastrando, setCadastrando] = useState(false)
  const [nomeNovo, setNomeNovo] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [paraEspera, setParaEspera] = useState(false)

  useEffect(() => {
    if (!aberto) return
    setPacienteId(iniciais.pacienteId ?? '')
    setDentistaId(iniciais.dentistaId ?? state.dentistas[0]?.id ?? '')
    setProcedimentoId(iniciais.procedimentoId ?? '')
    setData(iniciais.data)
    setHora(iniciais.hora ?? '09:00')
    setErro(null)
    setCadastrando(false)
    setOcupado(false)
    setParaEspera(false)
    // Só reinicia ao abrir o formulário
  }, [aberto])

  const proc = state.procedimentos.find((p) => p.id === procedimentoId)

  function enviar(e: FormEvent) {
    e.preventDefault()
    setOcupado(false)
    if (!pacienteId || !procedimentoId || !dentistaId || !data || !hora) {
      setErro('Preencha paciente, dentista, procedimento, data e hora.')
      return
    }
    if (iniciais.consultaId) {
      const r = remarcar(iniciais.consultaId, { dentistaId, procedimentoId, data, hora }, { avisarErro: false })
      if (!r.ok) {
        setErro(r.erro)
        return
      }
      aoAgendar?.(data)
      aoFechar()
      return
    }
    const r = acoes.agendarConsulta({ pacienteId, dentistaId, procedimentoId, data, hora })
    if (!r.ok) {
      setErro(r.erro)
      setOcupado(Boolean(r.ocupado))
      return
    }
    if (iniciais.esperaId) acoes.removerDaEspera(iniciais.esperaId)
    const pac = state.pacientes.find((p) => p.id === pacienteId)
    const den = state.dentistas.find((d) => d.id === dentistaId)
    const texto = pac && mensagens.agendada({
      paciente: pac.nome, clinica: state.clinica, procedimento: proc?.nome ?? 'consulta', dentista: den?.nome ?? 'nossa equipe', data, hora, hoje: hojeISO(),
    })
    avisar(`Consulta agendada para ${pac?.nome ?? 'o paciente'}`, pac && texto
      ? { acao: { rotulo: 'Avisar no WhatsApp', aoClicar: () => abrirWhatsApp(pac.telefone, texto) } }
      : undefined)
    aoAgendar?.(data)
    aoFechar()
  }

  return (
    <Painel aberto={aberto} titulo={cadastrando ? 'Cadastrar paciente' : paraEspera ? 'Colocar na lista de espera' : editando ? 'Remarcar consulta' : 'Agendar consulta'} aoFechar={aoFechar}>
      {paraEspera ? (
        <FormEspera
          iniciais={{ pacienteId, procedimentoId, preferencia: preferenciaDoHorario(data, hora) }}
          rotuloCancelar="Voltar ao agendamento"
          aoCancelar={() => setParaEspera(false)}
          aoSalvar={(nome) => {
            if (iniciais.esperaId) acoes.removerDaEspera(iniciais.esperaId)
            avisar(`${nome} entrou na lista de espera`)
            aoFechar()
          }}
        />
      ) : cadastrando ? (
        <>
          <p className="texto-pequeno texto-suave form-agendar-aviso">Depois de cadastrar, você volta para o agendamento com o paciente já escolhido.</p>
          <FormPaciente
            prefixo="ag-np"
            nomeInicial={nomeNovo}
            rotuloSalvar="Cadastrar e continuar"
            aoCancelar={() => setCadastrando(false)}
            aoCadastrar={(id, nome) => {
              setPacienteId(id)
              setErro(null)
              setCadastrando(false)
              avisar(`${nome} cadastrado`)
            }}
          />
        </>
      ) : (
      <form className="grade-form" onSubmit={enviar} noValidate>
        <div className="campo inteiro">
          <label htmlFor="ag-paciente">Paciente</label>
          {editando ? (
            <input id="ag-paciente" value={state.pacientes.find((p) => p.id === pacienteId)?.nome ?? ''} readOnly aria-readonly="true" />
          ) : (<>
          <CampoBusca
            id="ag-paciente"
            valor={pacienteId}
            opcoes={opcoesPacientes(state.pacientes)}
            placeholder="Digite o nome, CPF ou telefone"
            aoEscolher={(v) => { setPacienteId(v); setErro(null) }}
            acaoExtra={{
              rotulo: (t) => (/\d/.test(t) ? 'Cadastrar paciente novo' : `Cadastrar "${t}" como paciente novo`),
              aoClicar: (t) => { setNomeNovo(/\d/.test(t) ? '' : t); setCadastrando(true) },
            }}
          />
          <button type="button" className="botao-link form-agendar-novo" onClick={() => { setNomeNovo(''); setCadastrando(true) }}>
            <Icone nome="mais" tamanho={16} /> Não encontrou? Cadastrar paciente novo
          </button>
          </>)}
        </div>
        <div className="campo inteiro">
          <label htmlFor="ag-proc">Procedimento</label>
          <CampoBusca
            id="ag-proc"
            valor={procedimentoId}
            opcoes={opcoesProcedimentos(state.procedimentos)}
            placeholder="Digite o procedimento"
            aoEscolher={(v) => { setProcedimentoId(v); setErro(null) }}
          />
          {proc && <span className="campo-ajuda">Duração: {proc.duracao} min · Valor de tabela: {brl(proc.preco)}</span>}
        </div>
        <div className="campo inteiro">
          <label htmlFor="ag-dentista">Dentista</label>
          <select id="ag-dentista" value={dentistaId} onChange={(e) => { setDentistaId(e.target.value); setErro(null) }} required>
            {state.dentistas.map((d) => <option key={d.id} value={d.id}>{d.nome}, cadeira {d.cadeira} ({d.especialidade})</option>)}
          </select>
        </div>
        <div className="campo">
          <label htmlFor="ag-data">Data</label>
          <input id="ag-data" type="date" value={data} onChange={(e) => { setData(e.target.value); setErro(null) }} required />
        </div>
        <div className="campo">
          <label htmlFor="ag-hora">Hora</label>
          <select id="ag-hora" value={hora} onChange={(e) => { setHora(e.target.value); setErro(null) }} required>
            {(HORARIOS.includes(hora) || !hora ? HORARIOS : [...HORARIOS, hora].sort()).map((h) => <option key={h} value={h}>{h}</option>)}
          </select>
          {proc && hora && <span className="campo-ajuda">Termina às {minParaHora(horaParaMin(hora) + proc.duracao)}</span>}
        </div>

        {erro && (
          <div className="erro inteiro" role="alert">
            <Icone nome="alerta" tamanho={18} />
            <span>{erro}</span>
            {ocupado && pacienteId && procedimentoId && !iniciais.esperaId && !editando && (
              <button type="button" className="botao botao--pequeno erro-acao" onClick={() => setParaEspera(true)}>
                Colocar na lista de espera
              </button>
            )}
          </div>
        )}

        <div className="inteiro linha-acoes">
          <button type="submit" className="botao botao--primario">{editando ? 'Salvar alterações' : 'Agendar'}</button>
          <button type="button" className="botao" onClick={aoFechar}>Cancelar</button>
        </div>
      </form>
      )}
    </Painel>
  )
}
