import type { AlertaSaude, EtapaOrcamento, StatusConsulta } from '../data/types'
import { ALERTA_LABEL, ETAPA_LABEL, SITUACAO_LABEL, STATUS_LABEL, type SituacaoParcela } from '../data/regras'
import { Icone } from './Icone'

const CLASSE_STATUS: Record<StatusConsulta, string> = {
  aguardando: 'pilula--ambar',
  confirmado: 'pilula--menta',
  na_cadeira: 'pilula--grafite',
  concluido: '',
  faltou: 'pilula--riscada',
  cancelado: 'pilula--riscada',
}

export function PilulaStatus({ status }: { status: StatusConsulta }) {
  return <span className={`pilula ${CLASSE_STATUS[status]}`}>{STATUS_LABEL[status]}</span>
}

const CLASSE_ETAPA: Record<EtapaOrcamento, string> = {
  criado: '',
  enviado: 'pilula--ambar',
  aprovado: 'pilula--menta',
  em_execucao: 'pilula--filme',
  concluido: 'pilula--grafite',
}

export function PilulaEtapa({ etapa }: { etapa: EtapaOrcamento }) {
  return <span className={`pilula ${CLASSE_ETAPA[etapa]}`}>{ETAPA_LABEL[etapa]}</span>
}

const CLASSE_SITUACAO: Record<SituacaoParcela, string> = {
  paga: 'pilula--menta',
  a_vencer: 'pilula--ambar',
  vencida: 'pilula--gengiva',
}

export function PilulaSituacao({ situacao }: { situacao: SituacaoParcela }) {
  return <span className={`pilula ${CLASSE_SITUACAO[situacao]}`}>{SITUACAO_LABEL[situacao]}</span>
}

/** Alertas de saúde do paciente, sempre em destaque gengiva. */
export function AlertasSaude({ alertas, compacto = false }: { alertas: AlertaSaude[]; compacto?: boolean }) {
  if (alertas.length === 0) return null
  return (
    <ul className="alertas-saude" aria-label="Alertas de saúde">
      {alertas.map((a, i) => (
        <li key={i} className="pilula pilula--gengiva">
          <Icone nome="alerta" tamanho={14} />
          {compacto ? ALERTA_LABEL[a.tipo] : a.descricao}
        </li>
      ))}
    </ul>
  )
}
