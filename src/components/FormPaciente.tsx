import { useState, type FormEvent } from 'react'
import type { OrigemPaciente, TipoAlerta } from '../data/types'
import { useStore } from '../data/store'
import { ALERTA_LABEL } from '../data/regras'
import { useAgora } from '../lib/useAgora'
import { Icone } from './Icone'
import { cpfValido, mascaraCpf, soDigitosCpf } from '../lib/cpf'

const ORIGENS: OrigemPaciente[] = ['Indicação', 'Instagram', 'Google', 'Convênio', 'Fachada', 'Agendamento online']
const TIPOS_ALERTA = Object.keys(ALERTA_LABEL) as TipoAlerta[]

/** Formata enquanto digita: (79) 99999-0000. */
export function mascaraTelefone(valor: string): string {
  const d = valor.replace(/\D/g, '').slice(0, 11)
  if (d.length <= 2) return d.length ? `(${d}` : ''
  const ddd = d.slice(0, 2)
  const resto = d.slice(2)
  const corte = resto.length > 8 ? 5 : 4
  return resto.length > corte ? `(${ddd}) ${resto.slice(0, corte)}-${resto.slice(corte)}` : `(${ddd}) ${resto}`
}

interface Props {
  nomeInicial?: string
  cpfInicial?: string
  /** Prefixo dos ids dos campos, para não repetir quando há dois formulários na tela. */
  prefixo?: string
  rotuloSalvar?: string
  aoCadastrar: (id: string, nome: string) => void
  aoCancelar: () => void
}

export function FormPaciente({ nomeInicial = '', cpfInicial = '', prefixo = 'np', rotuloSalvar = 'Cadastrar paciente', aoCadastrar, aoCancelar }: Props) {
  const { acoes } = useStore()
  const { hoje } = useAgora()
  const [nome, setNome] = useState(nomeInicial)
  const [cpf, setCpf] = useState(mascaraCpf(cpfInicial))
  const [telefone, setTelefone] = useState('')
  const [nascimento, setNascimento] = useState('')
  const [email, setEmail] = useState('')
  const [convenio, setConvenio] = useState('')
  const [origem, setOrigem] = useState<OrigemPaciente>('Indicação')
  const [alertas, setAlertas] = useState<Partial<Record<TipoAlerta, string>>>({})
  const [erro, setErro] = useState('')

  const id = (campo: string) => `${prefixo}-${campo}`

  function alternarAlerta(tipo: TipoAlerta, marcado: boolean) {
    setAlertas((a) => {
      const novo = { ...a }
      if (marcado) novo[tipo] = ''
      else delete novo[tipo]
      return novo
    })
  }

  function enviar(e: FormEvent) {
    e.preventDefault()
    if (nascimento && nascimento > hoje) {
      setErro('A data de nascimento não pode ser no futuro.')
      return
    }
    const r = acoes.cadastrarPaciente({
      nome, cpf, telefone, nascimento, email, convenio, origem,
      alertas: (Object.entries(alertas) as [TipoAlerta, string][]).map(([tipo, descricao]) => ({
        tipo, descricao: descricao.trim() || ALERTA_LABEL[tipo],
      })),
    })
    if (!r.ok) {
      setErro(r.erro)
      return
    }
    aoCadastrar(r.id ?? '', nome.trim())
  }

  const limpar = () => setErro('')

  return (
    <form className="grade-form" onSubmit={enviar} noValidate>
      <div className="campo inteiro">
        <label htmlFor={id('nome')}>Nome completo</label>
        <input id={id('nome')} value={nome} onChange={(e) => { setNome(e.target.value); limpar() }} autoComplete="off" required />
      </div>
      <div className="campo">
        <label htmlFor={id('cpf')}>CPF</label>
        <input
          id={id('cpf')}
          inputMode="numeric"
          placeholder="000.000.000-00"
          value={cpf}
          onChange={(e) => { setCpf(mascaraCpf(e.target.value)); limpar() }}
          aria-invalid={soDigitosCpf(cpf).length === 11 && !cpfValido(cpf)}
          aria-describedby={id('cpf-ajuda')}
          required
        />
        <span id={id('cpf-ajuda')} className="campo-ajuda">
          {soDigitosCpf(cpf).length === 11 && !cpfValido(cpf) ? 'CPF inválido: confira os números.' : 'Identifica o paciente. Não se repete.'}
        </span>
      </div>
      <div className="campo">
        <label htmlFor={id('tel')}>Telefone (WhatsApp)</label>
        <input id={id('tel')} type="tel" inputMode="numeric" placeholder="(79) 99999-0000" value={telefone} onChange={(e) => { setTelefone(mascaraTelefone(e.target.value)); limpar() }} required />
      </div>
      <div className="campo">
        <label htmlFor={id('nasc')}>Nascimento <span className="texto-suave">(opcional)</span></label>
        <input id={id('nasc')} type="date" max={hoje} value={nascimento} onChange={(e) => { setNascimento(e.target.value); limpar() }} />
      </div>
      <div className="campo">
        <label htmlFor={id('conv')}>Convênio</label>
        <input id={id('conv')} list={id('conv-lista')} placeholder="Particular" value={convenio} onChange={(e) => setConvenio(e.target.value)} />
        <datalist id={id('conv-lista')}>
          <option value="Unimed Odonto" />
          <option value="Hapvida Odonto" />
          <option value="Amil Dental" />
        </datalist>
        <span className="campo-ajuda">Deixe em branco se for particular.</span>
      </div>
      <div className="campo">
        <label htmlFor={id('origem')}>Como conheceu a clínica</label>
        <select id={id('origem')} value={origem} onChange={(e) => setOrigem(e.target.value as OrigemPaciente)}>
          {ORIGENS.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      </div>
      <div className="campo inteiro">
        <label htmlFor={id('email')}>E-mail <span className="texto-suave">(opcional)</span></label>
        <input id={id('email')} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>

      <fieldset className="campo inteiro form-paciente-alertas">
        <legend>Alertas de saúde</legend>
        <div className="form-paciente-checks">
          {TIPOS_ALERTA.map((tipo) => (
            <label key={tipo} className="form-paciente-check">
              <input type="checkbox" checked={tipo in alertas} onChange={(e) => alternarAlerta(tipo, e.target.checked)} />
              {tipo === 'outro' ? 'Outro' : ALERTA_LABEL[tipo]}
            </label>
          ))}
        </div>
        {TIPOS_ALERTA.filter((t) => t in alertas).map((tipo) => (
          <div key={tipo} className="campo">
            <label htmlFor={id(`al-${tipo}`)}>Detalhe: {tipo === 'outro' ? 'outro alerta' : ALERTA_LABEL[tipo].toLowerCase()}</label>
            <input
              id={id(`al-${tipo}`)}
              placeholder={tipo === 'alergia' ? 'Ex.: alergia a penicilina' : 'Opcional'}
              value={alertas[tipo] ?? ''}
              onChange={(e) => setAlertas((a) => ({ ...a, [tipo]: e.target.value }))}
            />
          </div>
        ))}
      </fieldset>

      {erro && (
        <div className="erro inteiro" role="alert">
          <Icone nome="alerta" tamanho={18} />
          <span>{erro}</span>
        </div>
      )}

      <div className="inteiro linha-acoes">
        <button type="submit" className="botao botao--primario">{rotuloSalvar}</button>
        <button type="button" className="botao" onClick={aoCancelar}>Cancelar</button>
      </div>
    </form>
  )
}
