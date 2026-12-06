import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useStore } from '../data/store'
import { faltasDoPaciente, ultimaVisita } from '../data/regras'
import { useAgora } from '../lib/useAgora'
import { useTitulo } from '../lib/useTitulo'
import { formatarData, formatarDataCurta, idade } from '../lib/datas'
import { iniciais, normalizar } from '../lib/formato'
import { soDigitosCpf } from '../lib/cpf'
import { Icone } from '../components/Icone'
import { AlertasSaude } from '../components/Pilulas'
import { Painel } from '../components/Painel'
import { FormPaciente } from '../components/FormPaciente'
import { useNotificacao } from '../components/Notificacao'
import './Pacientes.css'

export function Pacientes() {
  useTitulo('Pacientes')
  const { state } = useStore()
  const { hoje } = useAgora()
  const [busca, setBusca] = useState('')
  const [cadastrando, setCadastrando] = useState(false)
  const navegar = useNavigate()
  const avisar = useNotificacao()

  // Só números (com ou sem pontuação): busca pelo CPF
  const buscaPorCpf = /^[\d.\-\s]+$/.test(busca.trim())

  const lista = useMemo(() => {
    const termo = normalizar(busca)
    const digitos = buscaPorCpf ? soDigitosCpf(busca) : ''
    return [...state.pacientes]
      .filter((p) => !termo || (digitos ? soDigitosCpf(p.cpf ?? '').includes(digitos) : normalizar(p.nome).includes(termo)))
      .sort((a, b) => a.nome.localeCompare(b.nome))
  }, [state.pacientes, busca, buscaPorCpf])

  return (
    <div className="pagina">
      <div className="pagina-cabecalho">
        <div>
          <h1>Pacientes</h1>
          <p>{state.pacientes.length} pacientes cadastrados</p>
        </div>
        <button type="button" className="botao botao--primario" onClick={() => setCadastrando(true)}>
          <Icone nome="mais" tamanho={18} /> Cadastrar paciente
        </button>
      </div>

      <Painel aberto={cadastrando} titulo="Cadastrar paciente" aoFechar={() => setCadastrando(false)}>
        {cadastrando && (
          <FormPaciente
            nomeInicial={lista.length === 0 && !buscaPorCpf ? busca : ''}
            cpfInicial={lista.length === 0 && buscaPorCpf ? busca : ''}
            aoCancelar={() => setCadastrando(false)}
            aoCadastrar={(id, nome) => {
              setCadastrando(false)
              avisar(`${nome} cadastrado`)
              navegar(`/pacientes/${id}`)
            }}
          />
        )}
      </Painel>

      <div className="superficie">
        <div className="busca">
          <Icone nome="busca" tamanho={20} />
          <label htmlFor="busca-paciente" className="visualmente-oculto">Buscar paciente por nome ou CPF</label>
          <input
            id="busca-paciente"
            type="search"
            placeholder="Buscar por nome ou CPF"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            autoComplete="off"
          />
        </div>
        <p className="visualmente-oculto" role="status">{lista.length} pacientes encontrados</p>

        {lista.length === 0 ? (
          <div className="vazio">
            <p>Nenhum paciente encontrado para "{busca}".</p>
            <button type="button" className="botao" onClick={() => setCadastrando(true)}>
              <Icone nome="mais" tamanho={18} /> {buscaPorCpf ? 'Cadastrar paciente com este CPF' : `Cadastrar "${busca.trim()}"`}
            </button>
          </div>
        ) : (
          <ul className="lista-pacientes lista-separada">
            {lista.map((p) => {
              const ultima = ultimaVisita(state.consultas, p.id, hoje)
              const proxima = state.consultas
                .filter((c) => c.pacienteId === p.id && c.data >= hoje && (c.status === 'aguardando' || c.status === 'confirmado'))
                .sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora))[0]
              const faltas = faltasDoPaciente(state.consultas, p.id)
              return (
                <li key={p.id}>
                  <Link to={`/pacientes/${p.id}`} className="paciente-linha">
                    <span className="avatar" aria-hidden="true">{iniciais(p.nome)}</span>
                    <span className="paciente-principal">
                      <strong>{p.nome}</strong>
                      <span className="texto-pequeno texto-suave">
                        {p.nascimento ? `${idade(p.nascimento, hoje)} anos · ` : ''}{p.convenio ?? 'Particular'} · {p.telefone}
                      </span>
                    </span>
                    <span className="paciente-visitas texto-pequeno">
                      <span><span className="texto-suave">Última visita </span>{ultima ? formatarData(ultima) : '—'}</span>
                      {proxima && <span><span className="texto-suave">Próxima </span>{formatarDataCurta(proxima.data)} às {proxima.hora}</span>}
                    </span>
                    <span className="paciente-alertas">
                      <AlertasSaude alertas={p.alertas} compacto />
                      {faltas >= 2 && <span className="pilula">{faltas} faltas</span>}
                    </span>
                    <Icone nome="direita" tamanho={18} className="paciente-seta" />
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
