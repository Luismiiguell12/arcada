// Store da aplicação: estado em React Context, persistido no localStorage.
// Esta é a única camada que sabe onde os dados ficam. Para usar uma API real,
// troque `carregar`/`salvar` e as ações abaixo por chamadas HTTP, mantendo a mesma interface.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type {
  AppState, Consulta, EstadoDente, FormaPagamento, ID, MotivoOnline, OpcaoLetra, Orcamento, OrigemPaciente, Paciente, PedidoAgendamento,
  StatusConsulta, AlertaSaude, EntradaEspera, FormaVenda, ItemVenda, Venda,
} from './types'
import { gerarDadosExemplo, vendasDeExemplo, VERSAO_DADOS } from './seed'
import {
  encontrarConflito, encontrarPacientePorNomeOuTelefone, totalItens, validarVenda, etapaAprovada, gerarParcelas, motivoInfo, proximaEtapa, validarAgendamento,
} from './regras'
import { hojeISO } from '../lib/datas'
import { novoId } from '../lib/formato'
import { cpfValido, mascaraCpf, soDigitosCpf } from '../lib/cpf'

const CHAVE = 'arcada:dados'

function carregar(): AppState {
  try {
    const bruto = localStorage.getItem(CHAVE)
    if (bruto) {
      const dados = JSON.parse(bruto) as AppState
      if (dados.versao === VERSAO_DADOS) return dados
      if (dados.versao === 1 || dados.versao === 2) {
        // Atualiza dados salvos por versões antigas sem perder o que a pessoa já fez:
        // v1 não tinha CPF; v1 e v2 não tinham o Caixa (ganham vendas de exemplo das consultas concluídas).
        const cpfs = new Map(gerarDadosExemplo().pacientes.map((p) => [p.id, p.cpf]))
        const pacientes = dados.pacientes.map((p) => ({ ...p, cpf: p.cpf ?? cpfs.get(p.id) }))
        return { ...dados, versao: VERSAO_DADOS, pacientes, vendas: vendasDeExemplo(dados.consultas, pacientes, hojeISO()) }
      }
    }
  } catch {
    // localStorage indisponível ou dados corrompidos: começa com os dados de exemplo
  }
  return gerarDadosExemplo()
}

function salvar(estado: AppState): string | null {
  try {
    const texto = JSON.stringify(estado)
    localStorage.setItem(CHAVE, texto)
    return texto
  } catch {
    return null
  }
}

/** `ocupado`: o erro é de horário já tomado (dá para oferecer a lista de espera). */
export type Resultado = { ok: true; id?: ID } | { ok: false; erro: string; ocupado?: boolean }

export interface NovaConsulta {
  pacienteId: ID
  dentistaId: ID
  procedimentoId: ID
  data: string
  hora: string
}

export interface NovoPaciente {
  nome: string
  cpf: string
  telefone: string
  /** '' quando não informado. */
  nascimento: string
  email: string
  /** '' = particular. */
  convenio: string
  origem: OrigemPaciente
  alertas: AlertaSaude[]
}

export interface NovaEspera {
  pacienteId: ID
  procedimentoId: ID
  preferencia: string
}

export interface NovaVenda {
  pacienteId: ID
  consultaId?: ID
  itens: Omit<ItemVenda, 'id'>[]
  forma: FormaVenda | ''
  parcelas: number
}

export interface NovoPedido {
  nome: string
  telefone: string
  motivo: MotivoOnline
  dentistaId: ID
  qualquerDentista: boolean
  data: string
  hora: string
}

function criarAcoes(get: () => AppState, set: (fn: (s: AppState) => AppState) => void) {
  const agoraISO = () => new Date().toISOString()

  function agendar(s: AppState, nova: NovaConsulta, status: StatusConsulta = 'aguardando'): Resultado & { estado?: AppState } {
    const proc = s.procedimentos.find((p) => p.id === nova.procedimentoId)
    if (!proc) return { ok: false, erro: 'Escolha um procedimento.' }
    const erro = validarAgendamento(s, { ...nova, duracao: proc.duracao })
    if (erro) return { ok: false, erro, ocupado: Boolean(encontrarConflito(s.consultas, { ...nova, duracao: proc.duracao })) }
    const consulta: Consulta = { id: novoId('con'), ...nova, duracao: proc.duracao, status }
    return { ok: true, id: consulta.id, estado: { ...s, consultas: [...s.consultas, consulta] } }
  }

  return {
    // ---------- Agenda ----------
    mudarStatusConsulta(id: ID, status: StatusConsulta) {
      set((s) => ({ ...s, consultas: s.consultas.map((c) => (c.id === id ? { ...c, status } : c)) }))
    },
    /**
     * Muda dia, hora, dentista ou procedimento de uma consulta, com as mesmas regras do agendamento.
     * Se mudar o dia ou a hora de uma consulta confirmada, ela volta a "aguardando" (precisa confirmar de novo).
     */
    remarcarConsulta(id: ID, nova: Omit<NovaConsulta, 'pacienteId'>): Resultado & { anterior?: Consulta; pedeConfirmacao?: boolean } {
      const s = get()
      const atual = s.consultas.find((c) => c.id === id)
      if (!atual) return { ok: false, erro: 'Consulta não encontrada.' }
      if (atual.status !== 'aguardando' && atual.status !== 'confirmado') {
        return { ok: false, erro: 'Só dá para remarcar consultas aguardando ou confirmadas.' }
      }
      const proc = s.procedimentos.find((p) => p.id === nova.procedimentoId)
      if (!proc) return { ok: false, erro: 'Escolha um procedimento.' }
      const alvo = { ...nova, duracao: proc.duracao }
      const erro = validarAgendamento(s, alvo, id)
      if (erro) return { ok: false, erro, ocupado: Boolean(encontrarConflito(s.consultas, alvo, id)) }
      const mudouHorario = nova.data !== atual.data || nova.hora !== atual.hora
      const pedeConfirmacao = mudouHorario && atual.status === 'confirmado'
      const atualizada: Consulta = {
        ...atual, ...nova, duracao: proc.duracao,
        status: pedeConfirmacao ? 'aguardando' : atual.status,
        confirmacaoReenviadaEm: mudouHorario ? undefined : atual.confirmacaoReenviadaEm,
      }
      set((st) => ({ ...st, consultas: st.consultas.map((c) => (c.id === id ? atualizada : c)) }))
      return { ok: true, id, anterior: atual, pedeConfirmacao }
    },
    /** Desfaz uma remarcação devolvendo a consulta exatamente como estava. */
    restaurarConsulta(anterior: Consulta) {
      set((s) => ({ ...s, consultas: s.consultas.map((c) => (c.id === anterior.id ? anterior : c)) }))
    },
    agendarConsulta(nova: NovaConsulta): Resultado {
      const r = agendar(get(), nova)
      if (r.ok && r.estado) {
        const estado = r.estado
        set(() => estado)
        return { ok: true, id: r.id }
      }
      return r.ok ? { ok: true } : { ok: false, erro: r.erro, ocupado: r.ocupado }
    },
    reenviarConfirmacoes(data: string): number {
      const pendentes = get().consultas.filter((c) => c.data === data && c.status === 'aguardando')
      const em = agoraISO()
      set((s) => ({
        ...s,
        consultas: s.consultas.map((c) => (c.data === data && c.status === 'aguardando' ? { ...c, confirmacaoReenviadaEm: em } : c)),
      }))
      return pendentes.length
    },
    adicionarEspera(nova: NovaEspera): Resultado {
      const s = get()
      const preferencia = nova.preferencia.trim()
      if (!nova.pacienteId || !nova.procedimentoId) return { ok: false, erro: 'Escolha o paciente e o procedimento.' }
      if (!preferencia) return { ok: false, erro: 'Diga a preferência de horário, por exemplo "Qualquer manhã".' }
      const repetida = s.espera.find((e) => e.pacienteId === nova.pacienteId && e.procedimentoId === nova.procedimentoId)
      if (repetida) {
        const pac = s.pacientes.find((p) => p.id === nova.pacienteId)
        const proc = s.procedimentos.find((p) => p.id === nova.procedimentoId)
        return { ok: false, erro: `${pac?.nome ?? 'Este paciente'} já está na lista de espera para ${proc?.nome ?? 'este procedimento'} (${repetida.preferencia}).` }
      }
      const entrada: EntradaEspera = { id: novoId('esp'), pacienteId: nova.pacienteId, procedimentoId: nova.procedimentoId, preferencia, desde: hojeISO() }
      set((st) => ({ ...st, espera: [...st.espera, entrada] }))
      return { ok: true, id: entrada.id }
    },
    removerDaEspera(id: ID) {
      set((s) => ({ ...s, espera: s.espera.filter((e) => e.id !== id) }))
    },
    aprovarPedido(id: ID): Resultado {
      const s = get()
      const pedido = s.pedidos.find((p) => p.id === id)
      if (!pedido || pedido.status !== 'pendente') return { ok: false, erro: 'Pedido não encontrado.' }
      let estado = s
      let paciente = encontrarPacientePorNomeOuTelefone(s, pedido.nome, pedido.telefone)
      if (!paciente) {
        paciente = {
          id: novoId('pac'), nome: pedido.nome.trim(), nascimento: '', telefone: pedido.telefone, convenio: null,
          origem: 'Agendamento online', alertas: [], criadoEm: hojeISO(),
        } satisfies Paciente
        estado = { ...estado, pacientes: [...estado.pacientes, paciente] }
      }
      // O pedido ocupa o próprio horário; retira-o antes de validar.
      const semPedido = { ...estado, pedidos: estado.pedidos.filter((p) => p.id !== id) }
      const r = agendar(semPedido, {
        pacienteId: paciente.id, dentistaId: pedido.dentistaId, procedimentoId: motivoInfo(pedido.motivo).procedimentoId,
        data: pedido.data, hora: pedido.hora,
      }, 'confirmado')
      if (!r.ok || !r.estado) return { ok: false, erro: r.ok ? 'Erro ao agendar.' : r.erro }
      const final = { ...r.estado, pedidos: s.pedidos.map((p) => (p.id === id ? { ...p, status: 'aprovado' as const } : p)) }
      set(() => final)
      return { ok: true, id: r.id }
    },
    cadastrarPaciente(dados: NovoPaciente): Resultado {
      const nome = dados.nome.trim().replace(/\s+/g, ' ')
      const telefone = dados.telefone.trim()
      if (nome.split(' ').length < 2) return { ok: false, erro: 'Digite o nome completo (nome e sobrenome).' }
      if (!soDigitosCpf(dados.cpf)) return { ok: false, erro: 'Digite o CPF do paciente.' }
      if (!cpfValido(dados.cpf)) return { ok: false, erro: 'CPF inválido. Confira os números digitados.' }
      if (telefone.replace(/\D/g, '').length < 10) return { ok: false, erro: 'Digite o telefone com DDD, por exemplo (79) 99999-0000.' }
      // O CPF é a chave do paciente: dois cadastros nunca têm o mesmo.
      const cpf = mascaraCpf(dados.cpf)
      const repetido = get().pacientes.find((p) => p.cpf && soDigitosCpf(p.cpf) === soDigitosCpf(cpf))
      if (repetido) return { ok: false, erro: `Este CPF já está cadastrado para ${repetido.nome}.` }
      const paciente: Paciente = {
        id: novoId('pac'), nome, cpf, telefone, nascimento: dados.nascimento,
        email: dados.email.trim() || undefined,
        convenio: dados.convenio.trim() || null,
        origem: dados.origem, alertas: dados.alertas, criadoEm: hojeISO(),
      }
      set((s) => ({ ...s, pacientes: [...s.pacientes, paciente] }))
      return { ok: true, id: paciente.id }
    },
    recusarPedido(id: ID) {
      set((s) => ({ ...s, pedidos: s.pedidos.map((p) => (p.id === id ? { ...p, status: 'recusado' as const } : p)) }))
    },
    criarPedido(novo: NovoPedido): Resultado {
      const pedido: PedidoAgendamento = { id: novoId('ped'), ...novo, criadoEm: agoraISO(), status: 'pendente' }
      set((s) => ({ ...s, pedidos: [...s.pedidos, pedido] }))
      return { ok: true, id: pedido.id }
    },

    // ---------- Prontuário ----------
    registrarAcesso(pacienteId: ID) {
      const usuario = get().usuarioAtual
      const agora = Date.now()
      set((s) => {
        // Evita registro duplicado da mesma abertura (ex.: renderização dupla em desenvolvimento)
        const ultimo = s.acessos[s.acessos.length - 1]
        if (ultimo && ultimo.pacienteId === pacienteId && ultimo.usuario === usuario && agora - new Date(ultimo.em).getTime() < 3000) {
          return s
        }
        return { ...s, acessos: [...s.acessos, { id: novoId('ace'), pacienteId, usuario, em: new Date(agora).toISOString() }] }
      })
    },
    atualizarDente(pacienteId: ID, dente: number, dados: { estado: EstadoDente; titulo: string; detalhe: string }) {
      set((s) => {
        const atual = { ...(s.odontogramas[pacienteId] ?? {}) }
        if (dados.estado === 'higido' && !dados.titulo.trim() && !dados.detalhe.trim()) delete atual[String(dente)]
        else atual[String(dente)] = { ...dados, atualizadoEm: agoraISO() }
        return { ...s, odontogramas: { ...s.odontogramas, [pacienteId]: atual } }
      })
    },
    adicionarEvolucao(pacienteId: ID, dados: { dente: number | null; dentistaId: ID; texto: string }) {
      set((s) => ({ ...s, evolucoes: [...s.evolucoes, { id: novoId('evo'), pacienteId, em: agoraISO(), ...dados }] }))
    },

    // ---------- Orçamentos ----------
    criarOrcamento(pacienteId: ID, dentistaId: ID): ID {
      const id = novoId('orc')
      set((s) => {
        const numero = Math.max(1000, ...s.orcamentos.map((o) => o.numero)) + 1
        const novo: Orcamento = {
          id, numero, pacienteId, dentistaId, criadoEm: hojeISO(), etapa: 'criado', opcaoEscolhida: 'A',
          formaPagamento: 'pix', opcoes: { A: { descricao: 'Plano de tratamento', itens: [] }, B: null },
        }
        return { ...s, orcamentos: [...s.orcamentos, novo] }
      })
      return id
    },
    /** Altera as opções de um orçamento ainda em "criado" (itens, descrição, opção B). */
    editarOpcoes(orcamentoId: ID, fn: (opcoes: Orcamento['opcoes']) => Orcamento['opcoes']) {
      set((s) => ({
        ...s,
        orcamentos: s.orcamentos.map((o) => {
          if (o.id !== orcamentoId || o.etapa !== 'criado') return o
          const opcoes = fn(o.opcoes)
          return { ...o, opcoes, opcaoEscolhida: opcoes.B ? o.opcaoEscolhida : 'A' }
        }),
      }))
    },
    escolherOpcao(orcamentoId: ID, opcao: OpcaoLetra) {
      set((s) => ({ ...s, orcamentos: s.orcamentos.map((o) => (o.id === orcamentoId && !etapaAprovada(o.etapa) ? { ...o, opcaoEscolhida: opcao } : o)) }))
    },
    escolherForma(orcamentoId: ID, forma: FormaPagamento) {
      set((s) => ({ ...s, orcamentos: s.orcamentos.map((o) => (o.id === orcamentoId && !etapaAprovada(o.etapa) ? { ...o, formaPagamento: forma } : o)) }))
    },
    /** Avança uma etapa. Ao chegar em "aprovado", gera as parcelas. */
    avancarEtapa(orcamentoId: ID) {
      const hoje = hojeISO()
      set((s) => {
        const orc = s.orcamentos.find((o) => o.id === orcamentoId)
        const prox = orc && proximaEtapa(orc.etapa)
        if (!orc || !prox) return s
        let atualizado = { ...orc, etapa: prox }
        let parcelas = s.parcelas
        if (prox === 'enviado') atualizado = { ...atualizado, enviadoEm: hoje }
        if (prox === 'aprovado') {
          atualizado = { ...atualizado, aprovadoEm: hoje, assinatura: { nome: get().usuarioAtual, em: agoraISO(), origem: 'equipe' } }
          parcelas = [...parcelas, ...gerarParcelas(atualizado, hoje, novoId('par'))]
        }
        return { ...s, parcelas, orcamentos: s.orcamentos.map((o) => (o.id === orcamentoId ? atualizado : o)) }
      })
    },
    /** Aprovação feita pelo paciente na página pública, com assinatura pelo nome. */
    aprovarPeloPaciente(orcamentoId: ID, dados: { opcao: OpcaoLetra; forma: FormaPagamento; nome: string }): Resultado {
      const orc = get().orcamentos.find((o) => o.id === orcamentoId)
      if (!orc) return { ok: false, erro: 'Orçamento não encontrado.' }
      if (etapaAprovada(orc.etapa)) return { ok: false, erro: 'Este orçamento já foi aprovado.' }
      const hoje = hojeISO()
      const atualizado = {
        ...orc, etapa: 'aprovado' as const, opcaoEscolhida: dados.opcao, formaPagamento: dados.forma, aprovadoEm: hoje,
        enviadoEm: orc.enviadoEm ?? hoje, assinatura: { nome: dados.nome.trim(), em: agoraISO(), origem: 'paciente' as const },
      }
      set((s) => ({
        ...s,
        orcamentos: s.orcamentos.map((o) => (o.id === orcamentoId ? atualizado : o)),
        parcelas: [...s.parcelas, ...gerarParcelas(atualizado, hoje, novoId('par'))],
      }))
      return { ok: true }
    },

    // ---------- Financeiro ----------
    registrarPagamento(parcelaId: ID) {
      const hoje = hojeISO()
      set((s) => ({ ...s, parcelas: s.parcelas.map((p) => (p.id === parcelaId ? { ...p, pagoEm: hoje } : p)) }))
    },
    enviarCobranca(parcelaId: ID) {
      const em = agoraISO()
      set((s) => ({ ...s, parcelas: s.parcelas.map((p) => (p.id === parcelaId ? { ...p, cobrancaEnviadaEm: em } : p)) }))
    },
    pagarConta(contaId: ID) {
      const hoje = hojeISO()
      set((s) => ({ ...s, contas: s.contas.map((c) => (c.id === contaId ? { ...c, pagaEm: hoje } : c)) }))
    },

    // ---------- Relatórios ----------
    enviarLembrete(chave: string) {
      const em = agoraISO()
      set((s) => ({ ...s, lembretes: { ...s.lembretes, [chave]: em } }))
    },
    registrarEntradaEstoque(itemId: ID, quantidade: number) {
      set((s) => ({ ...s, estoque: s.estoque.map((i) => (i.id === itemId ? { ...i, quantidade: i.quantidade + quantidade } : i)) }))
    },

    // ---------- Configurações ----------
    definirUsuario(usuario: string) {
      set((s) => ({ ...s, usuarioAtual: usuario }))
    },
    // ---------- Caixa ----------
    /** Grava a venda com o usuário atual como quem recebeu. Data e hora são as do momento, no fuso da clínica. */
    registrarVenda(nova: NovaVenda): Resultado & { venda?: Venda } {
      const s = get()
      const erro = validarVenda(nova)
      if (erro || !nova.forma) return { ok: false, erro: erro ?? 'Escolha a forma de pagamento.' }
      if (!s.pacientes.some((p) => p.id === nova.pacienteId)) return { ok: false, erro: 'Paciente não encontrado.' }
      const id = novoId('ven')
      const itens: ItemVenda[] = nova.itens.map((i, n) => ({ ...i, descricao: i.descricao.trim(), id: `${id}_${n + 1}` }))
      const venda: Venda = {
        id,
        numero: s.vendas.reduce((m, v) => Math.max(m, v.numero), 0) + 1,
        pacienteId: nova.pacienteId,
        consultaId: nova.consultaId,
        itens,
        total: totalItens(itens),
        forma: nova.forma,
        parcelas: nova.forma === 'credito' ? nova.parcelas : 1,
        data: hojeISO(),
        em: agoraISO(),
        recebidoPor: s.usuarioAtual,
      }
      set((st) => ({ ...st, vendas: [...st.vendas, venda] }))
      return { ok: true, id, venda }
    },

    restaurarDadosExemplo() {
      set(() => gerarDadosExemplo())
    },
  }
}

export type Acoes = ReturnType<typeof criarAcoes>

interface StoreValor {
  state: AppState
  acoes: Acoes
}

const StoreContext = createContext<StoreValor | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(carregar)
  const ref = useRef(state)
  const ultimoSalvo = useRef<string | null>(null)

  const set = useCallback((fn: (s: AppState) => AppState) => {
    // Mantém a referência atualizada na hora, para ações seguidas lerem o estado novo.
    ref.current = fn(ref.current)
    setState(ref.current)
  }, [])
  const get = useCallback(() => ref.current, [])
  const acoes = useMemo(() => criarAcoes(get, set), [get, set])

  useEffect(() => {
    const texto = JSON.stringify(state)
    if (texto === ultimoSalvo.current) return
    ultimoSalvo.current = salvar(state)
  }, [state])

  // Sincroniza entre abas (ex.: paciente aprova o orçamento em outra aba).
  useEffect(() => {
    const aoMudar = (e: StorageEvent) => {
      if (e.key !== CHAVE || !e.newValue) return
      try {
        const dados = JSON.parse(e.newValue) as AppState
        ultimoSalvo.current = e.newValue
        ref.current = dados
        setState(dados)
      } catch {
        // ignora dados inválidos
      }
    }
    window.addEventListener('storage', aoMudar)
    return () => window.removeEventListener('storage', aoMudar)
  }, [])

  const valor = useMemo(() => ({ state, acoes }), [state, acoes])
  return <StoreContext.Provider value={valor}>{children}</StoreContext.Provider>
}

export function useStore(): StoreValor {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore precisa estar dentro de <StoreProvider>')
  return ctx
}
