import { useStore, type NovaConsulta } from '../../data/store'
import { formatarDataCurta, nomeDiaCurto } from '../../lib/datas'
import { useNotificacao } from '../Notificacao'

/**
 * Remarca uma consulta (arrastando na grade ou pelo formulário) com as regras do agendamento
 * e avisa com a opção de desfazer.
 */
export function useRemarcar() {
  const { state, acoes } = useStore()
  const avisar = useNotificacao()

  return function remarcar(id: string, nova: Omit<NovaConsulta, 'pacienteId'>, { avisarErro = true } = {}) {
    const r = acoes.remarcarConsulta(id, nova)
    if (!r.ok) {
      if (avisarErro) avisar(r.erro, { tipo: 'erro' })
      return r
    }
    const anterior = r.anterior
    if (!anterior) return r
    const pac = state.pacientes.find((p) => p.id === anterior.pacienteId)
    const den = state.dentistas.find((d) => d.id === nova.dentistaId)
    const mudancas: string[] = []
    if (nova.data !== anterior.data) mudancas.push(`${nomeDiaCurto(nova.data)} ${formatarDataCurta(nova.data)}`)
    if (nova.hora !== anterior.hora || nova.data !== anterior.data) mudancas.push(`às ${nova.hora}`)
    if (nova.dentistaId !== anterior.dentistaId) mudancas.push(`com ${den?.nome ?? 'outro dentista'}`)
    const nome = pac?.nome.split(' ')[0] ?? 'Consulta'
    const texto = mudancas.length
      ? `Consulta de ${nome} remarcada: ${mudancas.join(' ')}${r.pedeConfirmacao ? '. Precisa confirmar de novo' : ''}`
      : `Consulta de ${nome} atualizada`
    avisar(texto, { acao: { rotulo: 'Desfazer', aoClicar: () => acoes.restaurarConsulta(anterior) } })
    return r
  }
}
