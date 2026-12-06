import { useState, type FormEvent } from 'react'
import { useStore } from '../../data/store'
import { diaDaSemana, horaParaMin } from '../../lib/datas'
import { Icone } from '../Icone'

const SUGESTOES = ['Qualquer horário', 'Qualquer manhã', 'Qualquer tarde', 'Encaixe se alguém desmarcar']
const DIAS_PLURAL = ['Domingos', 'Segundas', 'Terças', 'Quartas', 'Quintas', 'Sextas', 'Sábados']

/** Sugere a preferência a partir do horário que a pessoa queria, ex.: "Terças à tarde". */
export function preferenciaDoHorario(data: string, hora: string): string {
  const periodo = horaParaMin(hora) < 12 * 60 ? 'de manhã' : 'à tarde'
  return `${DIAS_PLURAL[diaDaSemana(data)]} ${periodo}`
}

export interface ValoresEspera {
  pacienteId?: string
  procedimentoId?: string
  preferencia?: string
}

interface Props {
  iniciais: ValoresEspera
  aoSalvar: (nomePaciente: string) => void
  aoCancelar: () => void
  rotuloCancelar?: string
}

export function FormEspera({ iniciais, aoSalvar, aoCancelar, rotuloCancelar = 'Cancelar' }: Props) {
  const { state, acoes } = useStore()
  const [pacienteId, setPacienteId] = useState(iniciais.pacienteId ?? '')
  const [procedimentoId, setProcedimentoId] = useState(iniciais.procedimentoId ?? '')
  const [preferencia, setPreferencia] = useState(iniciais.preferencia ?? '')
  const [erro, setErro] = useState('')

  const pacientes = [...state.pacientes].sort((a, b) => a.nome.localeCompare(b.nome))
  const limpar = () => setErro('')

  function enviar(e: FormEvent) {
    e.preventDefault()
    const r = acoes.adicionarEspera({ pacienteId, procedimentoId, preferencia })
    if (!r.ok) {
      setErro(r.erro)
      return
    }
    aoSalvar(state.pacientes.find((p) => p.id === pacienteId)?.nome ?? 'Paciente')
  }

  return (
    <form className="grade-form" onSubmit={enviar} noValidate>
      <div className="campo inteiro">
        <label htmlFor="esp-paciente">Paciente</label>
        <select id="esp-paciente" value={pacienteId} onChange={(e) => { setPacienteId(e.target.value); limpar() }} required>
          <option value="">Escolha o paciente</option>
          {pacientes.map((p) => <option key={p.id} value={p.id}>{p.nome}{p.cpf ? ` · CPF ${p.cpf}` : ''}</option>)}
        </select>
      </div>
      <div className="campo inteiro">
        <label htmlFor="esp-proc">Procedimento</label>
        <select id="esp-proc" value={procedimentoId} onChange={(e) => { setProcedimentoId(e.target.value); limpar() }} required>
          <option value="">Escolha o procedimento</option>
          {state.procedimentos.map((p) => <option key={p.id} value={p.id}>{p.nome} ({p.duracao} min)</option>)}
        </select>
      </div>
      <div className="campo inteiro">
        <label htmlFor="esp-pref">Preferência de horário</label>
        <input
          id="esp-pref"
          placeholder="Ex.: terças à tarde, só com Dr. Ramon"
          value={preferencia}
          onChange={(e) => { setPreferencia(e.target.value); limpar() }}
          autoComplete="off"
          required
        />
        <div className="espera-sugestoes" role="group" aria-label="Sugestões de preferência">
          {SUGESTOES.map((s) => (
            <button key={s} type="button" className="pilula espera-sugestao" aria-pressed={preferencia === s} onClick={() => { setPreferencia(s); limpar() }}>
              {s}
            </button>
          ))}
        </div>
      </div>

      {erro && (
        <div className="erro inteiro" role="alert">
          <Icone nome="alerta" tamanho={18} />
          <span>{erro}</span>
        </div>
      )}

      <div className="inteiro linha-acoes">
        <button type="submit" className="botao botao--primario">Adicionar à lista de espera</button>
        <button type="button" className="botao" onClick={aoCancelar}>{rotuloCancelar}</button>
      </div>
    </form>
  )
}
