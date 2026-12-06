// Modelo de dados do Arcada.
// Datas: 'YYYY-MM-DD' (dia no fuso America/Sao_Paulo). Horas: 'HH:MM'.
// Momentos (logs, assinaturas): ISO 8601 completo (UTC).

export type ID = string
export type DataISO = string
export type Hora = string
export type MomentoISO = string

export interface Clinica {
  nome: string
  cidade: string
  uf: string
  telefone: string
  endereco: string
}

export interface Dentista {
  id: ID
  nome: string
  especialidade: string
  cadeira: number
  /** Percentual de repasse, de 0 a 1 (0,5 = 50%). */
  repasse: number
}

export type TipoAlerta = 'alergia' | 'anticoagulante' | 'hipertensao' | 'gestante' | 'marcapasso' | 'outro'

export interface AlertaSaude {
  tipo: TipoAlerta
  descricao: string
}

export type OrigemPaciente =
  | 'Instagram'
  | 'Indicação'
  | 'Google'
  | 'Convênio'
  | 'Fachada'
  | 'Agendamento online'

export interface Paciente {
  id: ID
  nome: string
  /** 000.000.000-00. Identifica o paciente; pode faltar em quem veio do agendamento online. */
  cpf?: string
  nascimento: DataISO
  telefone: string
  email?: string
  /** Nome do convênio; null = particular. */
  convenio: string | null
  origem: OrigemPaciente
  alertas: AlertaSaude[]
  criadoEm: DataISO
  observacoes?: string
}

export interface Procedimento {
  id: ID
  nome: string
  /** Duração em minutos. */
  duracao: number
  preco: number
}

export type StatusConsulta = 'aguardando' | 'confirmado' | 'na_cadeira' | 'concluido' | 'faltou' | 'cancelado'

export interface Consulta {
  id: ID
  pacienteId: ID
  dentistaId: ID
  procedimentoId: ID
  data: DataISO
  hora: Hora
  duracao: number
  status: StatusConsulta
  observacao?: string
  confirmacaoReenviadaEm?: MomentoISO
}

export type EstadoDente = 'higido' | 'restaurado' | 'canal' | 'a_fazer' | 'ausente'

export interface RegistroDente {
  estado: EstadoDente
  titulo: string
  detalhe: string
  atualizadoEm: MomentoISO
}

/** Odontograma de um paciente: número FDI do dente -> registro. Dentes sem registro são hígidos. */
export type Odontograma = Record<string, RegistroDente>

export interface Evolucao {
  id: ID
  pacienteId: ID
  em: MomentoISO
  dente: number | null
  dentistaId: ID
  texto: string
}

export interface AcessoProntuario {
  id: ID
  pacienteId: ID
  usuario: string
  em: MomentoISO
}

export type EtapaOrcamento = 'criado' | 'enviado' | 'aprovado' | 'em_execucao' | 'concluido'
export type Cobertura = 'convenio' | 'particular'
export type OpcaoLetra = 'A' | 'B'
export type FormaPagamento = 'pix' | 'cartao' | 'boleto'

export interface ItemOrcamento {
  id: ID
  dente: number | null
  procedimentoId: ID
  dentistaId: ID
  cobertura: Cobertura
  valor: number
}

export interface OpcaoOrcamento {
  descricao: string
  itens: ItemOrcamento[]
}

export interface Orcamento {
  id: ID
  numero: number
  pacienteId: ID
  /** Dentista responsável pelo plano (cada item pode ter outro). */
  dentistaId: ID
  criadoEm: DataISO
  etapa: EtapaOrcamento
  enviadoEm?: DataISO
  aprovadoEm?: DataISO
  opcaoEscolhida: OpcaoLetra
  opcoes: { A: OpcaoOrcamento; B: OpcaoOrcamento | null }
  formaPagamento: FormaPagamento
  assinatura?: { nome: string; em: MomentoISO; origem: 'paciente' | 'equipe' }
}

export type FormaParcela = FormaPagamento | 'dinheiro'

export interface Parcela {
  id: ID
  pacienteId: ID
  orcamentoId?: ID
  descricao: string
  numero: number
  total: number
  vencimento: DataISO
  forma: FormaParcela
  valor: number
  pagoEm?: DataISO
  cobrancaEnviadaEm?: MomentoISO
}

export interface ContaPagar {
  id: ID
  descricao: string
  categoria: string
  vencimento: DataISO
  valor: number
  pagaEm?: DataISO
}

export interface ItemEstoque {
  id: ID
  nome: string
  unidade: string
  quantidade: number
  minimo: number
}

export interface EntradaEspera {
  id: ID
  pacienteId: ID
  procedimentoId: ID
  preferencia: string
  desde: DataISO
}

export type MotivoOnline = 'limpeza' | 'primeira_consulta' | 'dor' | 'manutencao_aparelho' | 'clareamento'

export interface PedidoAgendamento {
  id: ID
  nome: string
  telefone: string
  motivo: MotivoOnline
  dentistaId: ID
  /** true quando o paciente escolheu "qualquer dentista". */
  qualquerDentista: boolean
  data: DataISO
  hora: Hora
  criadoEm: MomentoISO
  status: 'pendente' | 'aprovado' | 'recusado'
}

export interface RespostaPesquisa {
  id: ID
  pacienteId: ID
  /** Nota de 0 a 10. */
  nota: number
  comentario?: string
  data: DataISO
}

// ---------- Caixa ----------

export type FormaVenda = 'pix' | 'debito' | 'credito' | 'dinheiro' | 'transferencia' | 'convenio'

export interface ItemVenda {
  id: ID
  /** Vazio quando é um item manual. */
  procedimentoId?: ID
  descricao: string
  quantidade: number
  /** Valor de uma unidade, em reais. */
  valorUnitario: number
  /** Dentista que recebe por este item. */
  dentistaId: ID
}

export interface Venda {
  id: ID
  /** Número sequencial para o recibo. */
  numero: number
  pacienteId: ID
  /** Consulta que originou a cobrança, quando houver. */
  consultaId?: ID
  itens: ItemVenda[]
  total: number
  forma: FormaVenda
  /** Só no crédito: em quantas vezes. */
  parcelas: number
  /** Dia da venda no fuso da clínica. */
  data: DataISO
  em: MomentoISO
  /** Usuário que recebeu (o usuário atual no momento da venda). */
  recebidoPor: string
}

export interface AppState {
  versao: number
  /** Dia em que os dados de exemplo foram gerados. */
  geradoEm: DataISO
  usuarioAtual: string
  clinica: Clinica
  dentistas: Dentista[]
  procedimentos: Procedimento[]
  pacientes: Paciente[]
  consultas: Consulta[]
  odontogramas: Record<ID, Odontograma>
  evolucoes: Evolucao[]
  acessos: AcessoProntuario[]
  orcamentos: Orcamento[]
  parcelas: Parcela[]
  contas: ContaPagar[]
  estoque: ItemEstoque[]
  espera: EntradaEspera[]
  pedidos: PedidoAgendamento[]
  /** Lembretes enviados, chave `${tipo}:${pacienteId}` -> momento. */
  lembretes: Record<string, MomentoISO>
  pesquisas: RespostaPesquisa[]
  vendas: Venda[]
}
