// Regras de negócio puras (sem React). Usadas pelo store e pelas telas.
import type {
  AppState, Consulta, EtapaOrcamento, EstadoDente, FormaPagamento, FormaParcela, FormaVenda, Hora, ID, ItemVenda,
  MotivoOnline, OpcaoOrcamento, Orcamento, Parcela, StatusConsulta, TipoAlerta,
} from './types'
import { diasEntre, horaParaMin, minParaHora, somarMeses } from '../lib/datas'
import { centavos, normalizar } from '../lib/formato'

// ---------- Agenda ----------

export const AGENDA_INICIO = 8 * 60
export const AGENDA_FIM = 18 * 60
export const AGENDA_PASSO = 30

export const STATUS_LABEL: Record<StatusConsulta, string> = {
  aguardando: 'Aguardando',
  confirmado: 'Confirmado',
  na_cadeira: 'Na cadeira',
  concluido: 'Concluído',
  faltou: 'Faltou',
  cancelado: 'Cancelado',
}

export const ALERTA_LABEL: Record<TipoAlerta, string> = {
  alergia: 'Alergia',
  anticoagulante: 'Anticoagulante',
  hipertensao: 'Hipertensão',
  gestante: 'Gestante',
  marcapasso: 'Marcapasso',
  outro: 'Atenção',
}

/** Consultas que ocupam a cadeira (canceladas liberam o horário). */
export function ocupaHorario(c: Consulta): boolean {
  return c.status !== 'cancelado'
}

export interface Intervalo {
  dentistaId: ID
  data: string
  hora: Hora
  duracao: number
}

function sobrepoe(a: Intervalo, b: Intervalo): boolean {
  if (a.dentistaId !== b.dentistaId || a.data !== b.data) return false
  const ai = horaParaMin(a.hora)
  const bi = horaParaMin(b.hora)
  return ai < bi + b.duracao && bi < ai + a.duracao
}

export function encontrarConflito(consultas: Consulta[], alvo: Intervalo, ignorarId?: ID): Consulta | undefined {
  return consultas.find((c) => c.id !== ignorarId && ocupaHorario(c) && sobrepoe(c, alvo))
}

/** Valida um novo agendamento. Retorna a mensagem de erro ou null. */
export function validarAgendamento(state: AppState, alvo: Intervalo, ignorarId?: ID): string | null {
  const ini = horaParaMin(alvo.hora)
  if (ini < AGENDA_INICIO || ini + alvo.duracao > AGENDA_FIM) {
    return `O horário precisa caber entre 8h e 18h (este termina às ${minParaHora(ini + alvo.duracao)}).`
  }
  const conflito = encontrarConflito(state.consultas, alvo, ignorarId)
  if (conflito) {
    const pac = state.pacientes.find((p) => p.id === conflito.pacienteId)
    const den = state.dentistas.find((d) => d.id === alvo.dentistaId)
    const fim = minParaHora(horaParaMin(conflito.hora) + conflito.duracao)
    return `Conflito de horário: ${den?.nome ?? 'o dentista'} já atende ${pac?.nome ?? 'outro paciente'} das ${conflito.hora} às ${fim}.`
  }
  return null
}

/** Horários de início livres para um dentista num dia, considerando consultas e pedidos online pendentes. */
export function horariosLivres(state: AppState, dentistaId: ID, data: string, duracao: number): Hora[] {
  const ocupados: Intervalo[] = [
    ...state.consultas.filter(ocupaHorario),
    ...state.pedidos
      .filter((p) => p.status === 'pendente')
      .map((p) => ({ dentistaId: p.dentistaId, data: p.data, hora: p.hora, duracao: duracaoMotivo(state, p.motivo) })),
  ]
  const livres: Hora[] = []
  for (let m = AGENDA_INICIO; m + duracao <= AGENDA_FIM; m += AGENDA_PASSO) {
    const alvo = { dentistaId, data, hora: minParaHora(m), duracao }
    if (!ocupados.some((o) => sobrepoe(o, alvo))) livres.push(alvo.hora)
  }
  return livres
}

export function faltasDoPaciente(consultas: Consulta[], pacienteId: ID): number {
  return consultas.filter((c) => c.pacienteId === pacienteId && c.status === 'faltou').length
}

/** Data da última consulta concluída até hoje, ou null. */
export function ultimaVisita(consultas: Consulta[], pacienteId: ID, hoje: string): string | null {
  let ultima: string | null = null
  for (const c of consultas) {
    if (c.pacienteId === pacienteId && c.status === 'concluido' && c.data <= hoje) {
      if (!ultima || c.data > ultima) ultima = c.data
    }
  }
  return ultima
}

// ---------- Agendamento online ----------

export interface MotivoInfo {
  id: MotivoOnline
  label: string
  descricao: string
  procedimentoId: ID
  /** Se definido, só esses dentistas atendem. */
  dentistas?: ID[]
}

export const MOTIVOS: MotivoInfo[] = [
  { id: 'limpeza', label: 'Limpeza', descricao: 'Profilaxia e avaliação de rotina', procedimentoId: 'proc_limpeza' },
  { id: 'primeira_consulta', label: 'Primeira consulta', descricao: 'Avaliação completa com o dentista', procedimentoId: 'proc_avaliacao' },
  { id: 'dor', label: 'Estou com dor', descricao: 'Atendimento de urgência', procedimentoId: 'proc_urgencia' },
  { id: 'manutencao_aparelho', label: 'Manutenção do aparelho', descricao: 'Para quem já usa aparelho', procedimentoId: 'proc_manutencao', dentistas: ['den_mayara'] },
  { id: 'clareamento', label: 'Clareamento', descricao: 'Sessão de clareamento em consultório', procedimentoId: 'proc_clareamento', dentistas: ['den_ramon'] },
]

export function motivoInfo(motivo: MotivoOnline): MotivoInfo {
  return MOTIVOS.find((m) => m.id === motivo) ?? MOTIVOS[0]!
}

export function duracaoMotivo(state: AppState, motivo: MotivoOnline): number {
  const proc = state.procedimentos.find((p) => p.id === motivoInfo(motivo).procedimentoId)
  return proc?.duracao ?? 30
}

// ---------- Odontograma ----------

export const ESTADO_DENTE_LABEL: Record<EstadoDente, string> = {
  higido: 'Hígido',
  restaurado: 'Restaurado',
  canal: 'Canal em andamento',
  a_fazer: 'A fazer',
  ausente: 'Ausente',
}

export const ARCADA_SUPERIOR = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28]
export const ARCADA_INFERIOR = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38]
export const TODOS_DENTES = [...ARCADA_SUPERIOR, ...ARCADA_INFERIOR]

export type TipoDente = 'molar' | 'pre_molar' | 'canino' | 'incisivo_lateral' | 'incisivo_central'

export function tipoDente(fdi: number): TipoDente {
  const pos = fdi % 10
  if (pos >= 6) return 'molar'
  if (pos >= 4) return 'pre_molar'
  if (pos === 3) return 'canino'
  if (pos === 2) return 'incisivo_lateral'
  return 'incisivo_central'
}

export function nomeDente(fdi: number): string {
  const quadrante = Math.floor(fdi / 10)
  const pos = fdi % 10
  const nomes: Record<number, string> = {
    1: 'Incisivo central', 2: 'Incisivo lateral', 3: 'Canino', 4: 'Primeiro pré-molar',
    5: 'Segundo pré-molar', 6: 'Primeiro molar', 7: 'Segundo molar', 8: 'Terceiro molar (siso)',
  }
  const arcada = quadrante <= 2 ? 'superior' : 'inferior'
  const lado = quadrante === 1 || quadrante === 4 ? 'direito' : 'esquerdo'
  return `${nomes[pos] ?? 'Dente'} ${arcada} ${lado}`
}

// ---------- Orçamentos ----------

export const ETAPAS: EtapaOrcamento[] = ['criado', 'enviado', 'aprovado', 'em_execucao', 'concluido']

export const ETAPA_LABEL: Record<EtapaOrcamento, string> = {
  criado: 'Criado',
  enviado: 'Enviado',
  aprovado: 'Aprovado',
  em_execucao: 'Em execução',
  concluido: 'Concluído',
}

export const ACAO_AVANCAR: Partial<Record<EtapaOrcamento, string>> = {
  criado: 'Marcar como enviado',
  enviado: 'Registrar aprovação',
  aprovado: 'Iniciar execução',
  em_execucao: 'Concluir tratamento',
}

export function proximaEtapa(etapa: EtapaOrcamento): EtapaOrcamento | null {
  const i = ETAPAS.indexOf(etapa)
  return ETAPAS[i + 1] ?? null
}

export function etapaAprovada(etapa: EtapaOrcamento): boolean {
  return etapa === 'aprovado' || etapa === 'em_execucao' || etapa === 'concluido'
}

export const DIAS_ALERTA_SEM_RESPOSTA = 5

/** Dias desde o envio sem resposta (só para etapa "enviado"). */
export function diasSemResposta(orc: Orcamento, hoje: string): number | null {
  if (orc.etapa !== 'enviado' || !orc.enviadoEm) return null
  return diasEntre(orc.enviadoEm, hoje)
}

export interface TotaisOpcao {
  particular: number
  convenio: number
}

export function totaisOpcao(opcao: OpcaoOrcamento | null): TotaisOpcao {
  const t = { particular: 0, convenio: 0 }
  for (const item of opcao?.itens ?? []) {
    if (item.cobertura === 'convenio') t.convenio += item.valor
    else t.particular += item.valor
  }
  return { particular: centavos(t.particular), convenio: centavos(t.convenio) }
}

/** Valor que o paciente paga (itens particulares) na opção escolhida. */
export function totalOrcamento(orc: Orcamento): number {
  return totaisOpcao(orc.opcoes[orc.opcaoEscolhida]).particular
}

export const PIX_DESCONTO = 0.05
export const CARTAO_PARCELAS = 10
export const BOLETO_PARCELAS = 3

export const FORMA_LABEL: Record<FormaParcela, string> = {
  pix: 'Pix',
  cartao: 'Cartão',
  boleto: 'Boleto',
  dinheiro: 'Dinheiro',
}

export interface CondicaoPagamento {
  forma: FormaPagamento
  titulo: string
  resumo: string
  total: number
  /** Valores das parcelas em ordem (a primeira é a entrada, quando houver). */
  parcelas: number[]
}

/** Divide um valor em n parcelas de centavos exatos (a diferença vai para a primeira). */
export function dividir(total: number, n: number): number[] {
  const base = Math.floor((total * 100) / n) / 100
  const resto = centavos(total - base * n)
  return Array.from({ length: n }, (_, i) => centavos(i === 0 ? base + resto : base))
}

export function condicoesPagamento(total: number): CondicaoPagamento[] {
  const pix = centavos(total * (1 - PIX_DESCONTO))
  const cartao = dividir(total, CARTAO_PARCELAS)
  const boleto = dividir(total, BOLETO_PARCELAS + 1)
  return [
    { forma: 'pix', titulo: 'Pix à vista', resumo: '5% de desconto', total: pix, parcelas: [pix] },
    { forma: 'cartao', titulo: `Cartão em ${CARTAO_PARCELAS}x`, resumo: 'sem juros', total, parcelas: cartao },
    { forma: 'boleto', titulo: `Boleto: entrada + ${BOLETO_PARCELAS}x`, resumo: 'mensais', total, parcelas: boleto },
  ]
}

export function condicao(total: number, forma: FormaPagamento): CondicaoPagamento {
  return condicoesPagamento(total).find((c) => c.forma === forma)!
}

/** Gera as parcelas de um orçamento aprovado: vencimentos mensais a partir de hoje. */
export function gerarParcelas(orc: Orcamento, hoje: string, prefixoId: string): Parcela[] {
  const cond = condicao(totalOrcamento(orc), orc.formaPagamento)
  const n = cond.parcelas.length
  return cond.parcelas
    .filter((v) => v > 0)
    .map((valor, i) => ({
      id: `${prefixoId}_${i + 1}`,
      pacienteId: orc.pacienteId,
      orcamentoId: orc.id,
      descricao: `Orçamento nº ${orc.numero}`,
      numero: i + 1,
      total: n,
      vencimento: somarMeses(hoje, i),
      forma: orc.formaPagamento,
      valor,
    }))
}

// ---------- Financeiro ----------

export type SituacaoParcela = 'paga' | 'a_vencer' | 'vencida'

export const SITUACAO_LABEL: Record<SituacaoParcela, string> = {
  paga: 'Paga',
  a_vencer: 'A vencer',
  vencida: 'Vencida',
}

export function situacaoParcela(p: Parcela, hoje: string): SituacaoParcela {
  if (p.pagoEm) return 'paga'
  return p.vencimento < hoje ? 'vencida' : 'a_vencer'
}

// ---------- Busca ----------

export function encontrarPacientePorNomeOuTelefone(state: AppState, nome: string, telefone: string) {
  const n = normalizar(nome)
  const tel = telefone.replace(/\D/g, '')
  return state.pacientes.find(
    (p) => normalizar(p.nome) === n || (tel.length >= 8 && p.telefone.replace(/\D/g, '').endsWith(tel.slice(-8))),
  )
}

// ---------- Caixa ----------

export const FORMAS_VENDA: FormaVenda[] = ['pix', 'debito', 'credito', 'dinheiro', 'transferencia', 'convenio']

export const FORMA_VENDA_LABEL: Record<FormaVenda, string> = {
  pix: 'Pix',
  debito: 'Cartão de débito',
  credito: 'Cartão de crédito',
  dinheiro: 'Dinheiro',
  transferencia: 'Transferência',
  convenio: 'Convênio',
}

export const MAX_PARCELAS_CREDITO = 12

export function subtotalItem(i: Pick<ItemVenda, 'quantidade' | 'valorUnitario'>): number {
  return centavos(i.quantidade * i.valorUnitario)
}

export function totalItens(itens: Pick<ItemVenda, 'quantidade' | 'valorUnitario'>[]): number {
  return centavos(itens.reduce((s, i) => s + subtotalItem(i), 0))
}

/** Soma por dentista (só os que têm valor), na ordem do maior para o menor. */
export function totalPorDentista(itens: Pick<ItemVenda, 'quantidade' | 'valorUnitario' | 'dentistaId'>[]): { dentistaId: ID; valor: number }[] {
  const mapa = new Map<ID, number>()
  for (const i of itens) {
    if (!i.dentistaId) continue
    mapa.set(i.dentistaId, centavos((mapa.get(i.dentistaId) ?? 0) + subtotalItem(i)))
  }
  return [...mapa.entries()].map(([dentistaId, valor]) => ({ dentistaId, valor })).sort((a, b) => b.valor - a.valor)
}

/** Confere uma venda antes de gravar. Devolve a mensagem de erro ou null. */
export function validarVenda(v: { pacienteId: ID; itens: Omit<ItemVenda, 'id'>[]; forma: FormaVenda | ''; parcelas: number }): string | null {
  if (!v.pacienteId) return 'Escolha o paciente.'
  if (v.itens.length === 0) return 'Adicione pelo menos um item.'
  for (const i of v.itens) {
    if (!i.descricao.trim()) return 'Todo item precisa de descrição.'
    if (!Number.isInteger(i.quantidade) || i.quantidade < 1) return `Quantidade inválida em "${i.descricao}".`
    if (!(i.valorUnitario > 0)) return `Valor inválido em "${i.descricao}".`
    if (!i.dentistaId) return `Escolha o dentista de "${i.descricao}".`
  }
  if (!v.forma) return 'Escolha a forma de pagamento.'
  if (v.forma === 'credito' && (!Number.isInteger(v.parcelas) || v.parcelas < 1 || v.parcelas > MAX_PARCELAS_CREDITO)) {
    return `No crédito, escolha de 1 a ${MAX_PARCELAS_CREDITO} parcelas.`
  }
  return null
}

/** "1.500,50" ou "1500.5" -> 1500.5; texto inválido -> NaN. */
export function lerValor(texto: string): number {
  const limpo = texto.trim().replace(/^R\$\s*/, '')
  if (!limpo) return NaN
  const normal = limpo.includes(',') ? limpo.replace(/\./g, '').replace(',', '.') : limpo
  return /^\d+(\.\d{1,2})?$/.test(normal) ? Number(normal) : NaN
}
