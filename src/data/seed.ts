// Dados de exemplo da Odonto Sempre+ (Lagarto/SE), gerados em relação à data de hoje.
// Para trocar os dados da clínica, edite CLINICA, DENTISTAS e PROCEDIMENTOS abaixo.
import type {
  AppState, Consulta, Dentista, ItemOrcamento, Odontograma, Orcamento, Paciente, Parcela,
  Procedimento, RegistroDente, StatusConsulta, FormaVenda, ItemVenda, Venda,
} from './types'
import {
  ehDiaUtil, hojeISO, horaParaMin, inicioDoMes, minParaHora, minutosAgora, proximosDiasUteis, somarDias,
} from '../lib/datas'
import { gerarParcelas } from './regras'
import { completarCpf } from '../lib/cpf'

export const VERSAO_DADOS = 3

export const CLINICA = {
  nome: 'Odonto Sempre+',
  cidade: 'Lagarto',
  uf: 'SE',
  telefone: '(79) 3631-0000',
  endereco: 'Praça da Piedade, Centro',
}

export const DENTISTAS: Dentista[] = [
  { id: 'den_ramon', nome: 'Dr. Ramon', especialidade: 'Reabilitação e estética', cadeira: 1, repasse: 0.5 },
  { id: 'den_mayara', nome: 'Dra. Mayara', especialidade: 'Ortodontia', cadeira: 2, repasse: 0.4 },
  { id: 'den_karolyni', nome: 'Dra. Karolyni', especialidade: 'Endodontia (canal)', cadeira: 3, repasse: 0.4 },
  { id: 'den_evellyn', nome: 'Dra. Evellyn', especialidade: 'Cirurgia oral', cadeira: 4, repasse: 0.4 },
]

export const PROCEDIMENTOS: Procedimento[] = [
  { id: 'proc_avaliacao', nome: 'Avaliação / primeira consulta', duracao: 30, preco: 120 },
  { id: 'proc_limpeza', nome: 'Limpeza', duracao: 40, preco: 180 },
  { id: 'proc_urgencia', nome: 'Urgência (dor)', duracao: 30, preco: 150 },
  { id: 'proc_restauracao', nome: 'Restauração em resina', duracao: 45, preco: 250 },
  { id: 'proc_manutencao', nome: 'Manutenção do aparelho', duracao: 30, preco: 150 },
  { id: 'proc_instalacao', nome: 'Instalação de aparelho', duracao: 60, preco: 1800 },
  { id: 'proc_canal', nome: 'Tratamento de canal', duracao: 90, preco: 900 },
  { id: 'proc_coroa_emax', nome: 'Coroa em e.max', duracao: 60, preco: 2200 },
  { id: 'proc_coroa_metalo', nome: 'Coroa metalocerâmica', duracao: 60, preco: 1400 },
  { id: 'proc_clareamento', nome: 'Clareamento', duracao: 60, preco: 900 },
  { id: 'proc_extracao', nome: 'Extração simples', duracao: 45, preco: 250 },
  { id: 'proc_siso', nome: 'Extração de siso', duracao: 60, preco: 600 },
  { id: 'proc_implante', nome: 'Implante', duracao: 90, preco: 3500 },
]

/** Gerador pseudoaleatório determinístico (mulberry32), para os dados serem sempre iguais. */
function criarAleatorio(semente: number) {
  let a = semente
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function proc(id: string): Procedimento {
  return PROCEDIMENTOS.find((p) => p.id === id)!
}

export function gerarDadosExemplo(agora: Date = new Date()): AppState {
  const hoje = hojeISO(agora)
  const d = (n: number) => somarDias(hoje, n)
  const momento = (dia: string, hora: string) => new Date(`${dia}T${hora}:00-03:00`).toISOString()
  const rnd = criarAleatorio(20261203)
  const escolher = <T,>(lista: readonly T[]): T => lista[Math.floor(rnd() * lista.length)]!

  // Aniversário amanhã para a Camila
  const amanha = d(1)
  const nascCamila = `1994-${amanha.slice(5)}`

  const pacientes: Paciente[] = [
    { id: 'pac_maria', nome: 'Maria José Santos', cpf: completarCpf('052318774'), nascimento: '1961-04-12', telefone: '(79) 99812-4410', convenio: 'Unimed Odonto', origem: 'Convênio', alertas: [{ tipo: 'hipertensao', descricao: 'Hipertensão controlada (losartana)' }], criadoEm: d(-420) },
    { id: 'pac_joao', nome: 'João Pedro Oliveira', cpf: completarCpf('318640295'), nascimento: '1988-09-30', telefone: '(79) 99654-2201', convenio: null, origem: 'Instagram', alertas: [{ tipo: 'alergia', descricao: 'Alergia a penicilina' }], criadoEm: d(-200) },
    { id: 'pac_ana', nome: 'Ana Clara Menezes', cpf: completarCpf('764209331'), nascimento: '1996-02-17', telefone: '(79) 99133-0987', convenio: 'Hapvida Odonto', origem: 'Indicação', alertas: [{ tipo: 'gestante', descricao: 'Gestante, 5º mês' }], criadoEm: d(-90) },
    { id: 'pac_antonio', nome: 'Antônio Carlos Andrade', cpf: completarCpf('021957468'), nascimento: '1955-11-03', telefone: '(79) 99877-5512', convenio: null, origem: 'Indicação', alertas: [{ tipo: 'anticoagulante', descricao: 'Usa varfarina (anticoagulante)' }, { tipo: 'hipertensao', descricao: 'Hipertensão' }], criadoEm: d(-300) },
    { id: 'pac_luiza', nome: 'Luiza Fontes Barreto', cpf: completarCpf('539712604'), nascimento: '1990-06-21', telefone: '(79) 99702-3345', convenio: null, origem: 'Instagram', alertas: [], criadoEm: d(-60) },
    { id: 'pac_francisco', nome: 'Francisco das Chagas Lima', cpf: completarCpf('004621873'), nascimento: '1949-01-08', telefone: '(79) 99611-7788', convenio: 'Unimed Odonto', origem: 'Fachada', alertas: [{ tipo: 'marcapasso', descricao: 'Usa marcapasso (evitar bisturi elétrico)' }], criadoEm: d(-500) },
    { id: 'pac_beatriz', nome: 'Beatriz Prado Teles', cpf: completarCpf('871245390'), nascimento: '2009-08-14', telefone: '(79) 99520-6634', convenio: null, origem: 'Google', alertas: [], criadoEm: d(-40) },
    { id: 'pac_gabriel', nome: 'Gabriel Souza Rocha', cpf: completarCpf('643018257'), nascimento: '1999-12-01', telefone: '(79) 99403-1120', convenio: null, origem: 'Instagram', alertas: [], criadoEm: d(-150) },
    { id: 'pac_josefa', nome: 'Josefa Nunes Cardoso', cpf: completarCpf('013578942'), nascimento: '1958-03-25', telefone: '(79) 99388-4501', convenio: 'Amil Dental', origem: 'Convênio', alertas: [{ tipo: 'hipertensao', descricao: 'Hipertensão' }], criadoEm: d(-700) },
    { id: 'pac_rafael', nome: 'Rafael Mendonça Góis', cpf: completarCpf('258036714'), nascimento: '1985-07-09', telefone: '(79) 99277-9032', convenio: null, origem: 'Google', alertas: [], criadoEm: d(-600) },
    { id: 'pac_camila', nome: 'Camila Vieira Dantas', cpf: completarCpf('417290586'), nascimento: nascCamila, telefone: '(79) 99165-2278', convenio: 'Hapvida Odonto', origem: 'Indicação', alertas: [], criadoEm: d(-250) },
    { id: 'pac_pedro', nome: 'Pedro Henrique Batista', cpf: completarCpf('905163428'), nascimento: '2001-05-19', telefone: '(79) 99054-6617', convenio: null, origem: 'Instagram', alertas: [], criadoEm: d(-120) },
    { id: 'pac_larissa', nome: 'Larissa Freitas Machado', cpf: completarCpf('386514027'), nascimento: '1992-10-11', telefone: '(79) 98943-2290', convenio: null, origem: 'Fachada', alertas: [{ tipo: 'alergia', descricao: 'Alergia a látex' }], criadoEm: d(-800) },
    { id: 'pac_thiago', nome: 'Thiago Alves Carvalho', cpf: completarCpf('172849365'), nascimento: '1979-04-02', telefone: '(79) 98832-7745', convenio: null, origem: 'Google', alertas: [], criadoEm: d(-30) },
  ]

  const consultas: Consulta[] = []
  let seq = 0
  const add = (pacienteId: string, dentistaId: string, procedimentoId: string, data: string, hora: string, status: StatusConsulta, observacao?: string) => {
    consultas.push({ id: `con_${++seq}`, pacienteId, dentistaId, procedimentoId, data, hora, duracao: proc(procedimentoId).duracao, status, observacao })
  }

  // ---- Agenda de hoje: 12 consultas em todos os status, ancoradas perto da hora atual ----
  const agoraMin = Math.floor(minutosAgora(agora) / 30) * 30
  const A = Math.min(Math.max(agoraMin, 10 * 60 + 30), 15 * 60)
  const h = (offset: number) => minParaHora(A + offset)
  add('pac_maria', 'den_ramon', 'proc_coroa_emax', hoje, h(-150), 'concluido')
  add('pac_pedro', 'den_ramon', 'proc_restauracao', hoje, h(-60), 'faltou')
  add('pac_luiza', 'den_ramon', 'proc_clareamento', hoje, h(0), 'na_cadeira', 'Segunda sessão de clareamento')
  add('pac_thiago', 'den_ramon', 'proc_avaliacao', hoje, h(90), 'confirmado')
  add('pac_beatriz', 'den_mayara', 'proc_manutencao', hoje, h(-120), 'concluido')
  add('pac_gabriel', 'den_mayara', 'proc_instalacao', hoje, h(30), 'confirmado')
  add('pac_camila', 'den_mayara', 'proc_manutencao', hoje, h(120), 'aguardando')
  add('pac_maria', 'den_karolyni', 'proc_canal', hoje, h(-90), 'concluido', 'Canal do 36, sessão 1')
  add('pac_antonio', 'den_karolyni', 'proc_canal', hoje, h(30), 'aguardando', 'Conferir INR antes')
  add('pac_ana', 'den_karolyni', 'proc_avaliacao', hoje, h(150), 'cancelado')
  add('pac_joao', 'den_evellyn', 'proc_siso', hoje, h(-30), 'na_cadeira', 'Siso 38 incluso')
  add('pac_francisco', 'den_evellyn', 'proc_extracao', hoje, h(60), 'confirmado')

  // ---- Faltas repetidas: Pedro e Thiago têm 2 ou mais faltas ----
  add('pac_pedro', 'den_ramon', 'proc_limpeza', d(-45), '17:00', 'faltou')
  add('pac_pedro', 'den_mayara', 'proc_avaliacao', d(-20), '17:30', 'faltou')
  add('pac_thiago', 'den_evellyn', 'proc_avaliacao', d(-25), '17:00', 'faltou')
  add('pac_thiago', 'den_evellyn', 'proc_avaliacao', d(-12), '17:30', 'faltou')
  // Faltas isoladas (1 por paciente), para a taxa de faltas não ficar zerada
  add('pac_joao', 'den_ramon', 'proc_limpeza', d(-27), '17:00', 'faltou')
  add('pac_luiza', 'den_karolyni', 'proc_avaliacao', d(-16), '17:00', 'faltou')
  add('pac_gabriel', 'den_mayara', 'proc_manutencao', d(-9), '17:00', 'faltou')
  add('pac_ana', 'den_ramon', 'proc_avaliacao', d(-5), '17:00', 'faltou')
  add('pac_beatriz', 'den_mayara', 'proc_manutencao', d(-3), '17:30', 'faltou')

  // ---- Pacientes sem visita há mais de 180 dias ----
  add('pac_josefa', 'den_ramon', 'proc_limpeza', d(-240), '09:00', 'concluido')
  add('pac_rafael', 'den_ramon', 'proc_restauracao', d(-310), '10:00', 'concluido')
  add('pac_larissa', 'den_mayara', 'proc_limpeza', d(-205), '14:00', 'concluido')
  add('pac_camila', 'den_ramon', 'proc_limpeza', d(-190), '15:00', 'concluido')

  // ---- Histórico dos últimos 30 dias e próximos 10 dias úteis ----
  const ativos = ['pac_maria', 'pac_joao', 'pac_ana', 'pac_antonio', 'pac_luiza', 'pac_francisco', 'pac_beatriz', 'pac_gabriel', 'pac_pedro', 'pac_thiago']
  const procsPorDentista: Record<string, string[]> = {
    den_ramon: ['proc_restauracao', 'proc_limpeza', 'proc_coroa_emax', 'proc_clareamento', 'proc_avaliacao'],
    den_mayara: ['proc_manutencao', 'proc_manutencao', 'proc_manutencao', 'proc_instalacao', 'proc_avaliacao'],
    den_karolyni: ['proc_canal', 'proc_canal', 'proc_restauracao', 'proc_avaliacao'],
    den_evellyn: ['proc_extracao', 'proc_siso', 'proc_implante', 'proc_avaliacao'],
  }
  const preencherDia = (dia: string, passado: boolean) => {
    for (const den of DENTISTAS) {
      let min = 8 * 60 + (rnd() < 0.5 ? 0 : 30)
      const limite = passado ? 16 * 60 + 30 : 14 * 60 // deixa as tardes futuras livres para o agendamento online
      const qtd = 2 + Math.floor(rnd() * 3)
      for (let i = 0; i < qtd; i++) {
        const procedimentoId = escolher(procsPorDentista[den.id]!)
        const dur = proc(procedimentoId).duracao
        if (min + dur > limite) break
        let status: StatusConsulta
        if (passado) {
          const r = rnd()
          status = r < 0.92 ? 'concluido' : 'cancelado'
        } else {
          status = rnd() < 0.55 ? 'confirmado' : 'aguardando'
        }
        add(escolher(ativos), den.id, procedimentoId, dia, minParaHora(min), status)
        min += Math.ceil(dur / 30) * 30 + (rnd() < 0.4 ? 30 : 0)
      }
    }
  }
  for (let i = 30; i >= 1; i--) {
    const dia = d(-i)
    if (ehDiaUtil(dia)) preencherDia(dia, true)
  }
  const futuros = proximosDiasUteis(hoje, 10)
  for (const dia of futuros) preencherDia(dia, false)

  // ---- Odontogramas de 2 pacientes ----
  const reg = (estado: RegistroDente['estado'], titulo: string, detalhe: string, dias: number): RegistroDente => ({
    estado, titulo, detalhe, atualizadoEm: momento(d(dias), '10:00'),
  })
  const odontoMaria: Odontograma = {
    '16': reg('restaurado', 'Restauração em resina', 'Faces oclusal e mesial. Sem sensibilidade.', -380),
    '17': reg('restaurado', 'Restauração em amálgama antiga', 'Avaliar troca futura.', -400),
    '26': reg('a_fazer', 'Coroa em e.max', 'Indicado após o canal. Ver orçamento nº 1004.', -15),
    '36': reg('canal', 'Canal em andamento', 'Sessão 1 feita hoje. Medicação intracanal; voltar em 7 dias.', 0),
    '37': reg('restaurado', 'Restauração em resina', 'Face oclusal.', -380),
    '46': reg('ausente', 'Extraído', 'Extraído há mais de 10 anos. Avaliar implante.', -420),
    '48': reg('ausente', 'Extraído', 'Siso removido.', -420),
    '18': reg('ausente', 'Extraído', 'Siso removido.', -420),
    '11': reg('restaurado', 'Faceta em resina', 'Fratura de borda incisal reparada.', -100),
  }
  const odontoAntonio: Odontograma = {
    '14': reg('a_fazer', 'Extração', 'Fratura radicular. Planejar com controle do INR.', -8),
    '15': reg('a_fazer', 'Implante', 'Após extração do 14 e cicatrização.', -8),
    '24': reg('restaurado', 'Coroa metalocerâmica', 'Coroa antiga, adaptação boa.', -290),
    '25': reg('canal', 'Canal em andamento', 'Pulpite. Sessão 2 marcada.', -6),
    '31': reg('ausente', 'Ausente', 'Perdido por doença periodontal.', -290),
    '41': reg('ausente', 'Ausente', 'Perdido por doença periodontal.', -290),
    '36': reg('restaurado', 'Restauração em resina', 'Oclusal e distal.', -200),
    '47': reg('a_fazer', 'Restauração', 'Cárie oclusal inicial.', -8),
  }

  const evolucoes = [
    { id: 'evo_1', pacienteId: 'pac_maria', em: momento(d(-380), '09:40'), dente: 16, dentistaId: 'den_ramon', texto: 'Restauração em resina A2, faces O e M. Paciente sem queixas.' },
    { id: 'evo_2', pacienteId: 'pac_maria', em: momento(d(-15), '10:20'), dente: 26, dentistaId: 'den_ramon', texto: 'Avaliação: indicada coroa em e.max no 26. Orçamento entregue com duas opções.' },
    { id: 'evo_3', pacienteId: 'pac_maria', em: momento(hoje, minParaHora(Math.max(A - 30, 8 * 60))), dente: 36, dentistaId: 'den_karolyni', texto: 'Canal do 36, sessão 1: abertura, odontometria e medicação intracanal com hidróxido de cálcio. PA aferida antes: 13x8.' },
    { id: 'evo_4', pacienteId: 'pac_antonio', em: momento(d(-8), '15:10'), dente: 14, dentistaId: 'den_evellyn', texto: 'Fratura radicular no 14. Solicitado INR atualizado ao cardiologista antes da extração.' },
    { id: 'evo_5', pacienteId: 'pac_antonio', em: momento(d(-6), '11:00'), dente: 25, dentistaId: 'den_karolyni', texto: 'Pulpite irreversível no 25. Pulpectomia e curativo de demora.' },
  ]

  // ---- Orçamentos ----
  const item = (n: number, dente: number | null, procedimentoId: string, dentistaId: string, cobertura: ItemOrcamento['cobertura'] = 'particular', valor?: number): ItemOrcamento => ({
    id: `itm_${n}`, dente, procedimentoId, dentistaId, cobertura, valor: valor ?? proc(procedimentoId).preco,
  })
  const orcamentos: Orcamento[] = [
    {
      id: 'orc_1001', numero: 1001, pacienteId: 'pac_joao', dentistaId: 'den_ramon', criadoEm: d(-1), etapa: 'criado', opcaoEscolhida: 'A', formaPagamento: 'pix',
      opcoes: {
        A: { descricao: 'Restaurações em resina', itens: [item(1, 15, 'proc_restauracao', 'den_ramon'), item(2, 24, 'proc_restauracao', 'den_ramon'), item(3, null, 'proc_limpeza', 'den_ramon')] },
        B: { descricao: 'Coroas em e.max', itens: [item(4, 15, 'proc_coroa_emax', 'den_ramon'), item(5, 24, 'proc_coroa_emax', 'den_ramon'), item(6, null, 'proc_limpeza', 'den_ramon')] },
      },
    },
    {
      id: 'orc_1002', numero: 1002, pacienteId: 'pac_luiza', dentistaId: 'den_ramon', criadoEm: d(-7), enviadoEm: d(-6), etapa: 'enviado', opcaoEscolhida: 'A', formaPagamento: 'cartao',
      opcoes: {
        A: { descricao: 'Coroas em e.max (estética superior)', itens: [item(7, 11, 'proc_coroa_emax', 'den_ramon'), item(8, 21, 'proc_coroa_emax', 'den_ramon'), item(9, null, 'proc_clareamento', 'den_ramon')] },
        B: { descricao: 'Coroas metalocerâmicas', itens: [item(10, 11, 'proc_coroa_metalo', 'den_ramon'), item(11, 21, 'proc_coroa_metalo', 'den_ramon'), item(12, null, 'proc_clareamento', 'den_ramon')] },
      },
    },
    {
      id: 'orc_1003', numero: 1003, pacienteId: 'pac_beatriz', dentistaId: 'den_mayara', criadoEm: d(-3), enviadoEm: d(-2), etapa: 'enviado', opcaoEscolhida: 'A', formaPagamento: 'boleto',
      opcoes: {
        A: { descricao: 'Aparelho fixo metálico + 12 manutenções', itens: [item(13, null, 'proc_instalacao', 'den_mayara'), item(14, null, 'proc_manutencao', 'den_mayara', 'particular', 1800)] },
        B: { descricao: 'Aparelho autoligado + 12 manutenções', itens: [item(15, null, 'proc_instalacao', 'den_mayara', 'particular', 3200), item(16, null, 'proc_manutencao', 'den_mayara', 'particular', 1800)] },
      },
    },
    {
      id: 'orc_1004', numero: 1004, pacienteId: 'pac_maria', dentistaId: 'den_ramon', criadoEm: d(-42), enviadoEm: d(-41), aprovadoEm: d(-40), etapa: 'aprovado', opcaoEscolhida: 'A', formaPagamento: 'boleto',
      assinatura: { nome: 'Maria José Santos', em: momento(d(-40), '18:12'), origem: 'paciente' },
      opcoes: {
        A: { descricao: 'Canal + coroa em e.max', itens: [item(17, 36, 'proc_canal', 'den_karolyni', 'convenio', 900), item(18, 26, 'proc_coroa_emax', 'den_ramon'), item(19, null, 'proc_limpeza', 'den_ramon', 'convenio')] },
        B: { descricao: 'Canal + coroa metalocerâmica', itens: [item(20, 36, 'proc_canal', 'den_karolyni', 'convenio', 900), item(21, 26, 'proc_coroa_metalo', 'den_ramon'), item(22, null, 'proc_limpeza', 'den_ramon', 'convenio')] },
      },
    },
    {
      id: 'orc_1005', numero: 1005, pacienteId: 'pac_antonio', dentistaId: 'den_evellyn', criadoEm: d(-75), enviadoEm: d(-74), aprovadoEm: d(-70), etapa: 'em_execucao', opcaoEscolhida: 'A', formaPagamento: 'cartao',
      assinatura: { nome: 'Antônio Carlos Andrade', em: momento(d(-70), '10:05'), origem: 'equipe' },
      opcoes: {
        A: { descricao: 'Extração + implante + canal', itens: [item(23, 14, 'proc_extracao', 'den_evellyn'), item(24, 15, 'proc_implante', 'den_evellyn'), item(25, 25, 'proc_canal', 'den_karolyni'), item(26, 47, 'proc_restauracao', 'den_ramon')] },
        B: null,
      },
    },
    {
      id: 'orc_1006', numero: 1006, pacienteId: 'pac_gabriel', dentistaId: 'den_ramon', criadoEm: d(-35), enviadoEm: d(-35), aprovadoEm: d(-33), etapa: 'concluido', opcaoEscolhida: 'B', formaPagamento: 'pix',
      assinatura: { nome: 'Gabriel Souza Rocha', em: momento(d(-33), '20:40'), origem: 'paciente' },
      opcoes: {
        A: { descricao: 'Clareamento caseiro', itens: [item(27, null, 'proc_limpeza', 'den_ramon'), item(28, null, 'proc_clareamento', 'den_ramon', 'particular', 600)] },
        B: { descricao: 'Clareamento em consultório', itens: [item(29, null, 'proc_limpeza', 'den_ramon'), item(30, null, 'proc_clareamento', 'den_ramon')] },
      },
    },
  ]

  // ---- Parcelas ----
  const inicioMes = inicioDoMes(hoje)
  const noMes = (diasAtras: number) => {
    const dia = d(-diasAtras)
    return dia < inicioMes ? hoje : dia
  }
  const parcelas: Parcela[] = []
  // 1004: boleto entrada + 3x, gerado há 40 dias. Entrada paga; 2ª vencida; 3ª e 4ª a vencer.
  for (const p of gerarParcelas(orcamentos[3]!, d(-40), 'par_1004')) {
    if (p.numero === 1) p.pagoEm = d(-40)
    parcelas.push(p)
  }
  // 1005: cartão 10x há 70 dias. As vencidas até hoje estão pagas, exceto a mais recente (paga no mês).
  for (const p of gerarParcelas(orcamentos[4]!, d(-70), 'par_1005')) {
    if (p.vencimento <= hoje) p.pagoEm = p.vencimento < inicioMes ? p.vencimento : noMes(0)
    parcelas.push(p)
  }
  // 1006: pix à vista, pago.
  for (const p of gerarParcelas(orcamentos[5]!, d(-33), 'par_1006')) {
    p.pagoEm = d(-33)
    parcelas.push(p)
  }
  const avulsa = (id: string, pacienteId: string, descricao: string, vencimento: string, forma: Parcela['forma'], valor: number, pagoEm?: string): Parcela => ({
    id, pacienteId, descricao, numero: 1, total: 1, vencimento, forma, valor, pagoEm,
  })
  parcelas.push(
    avulsa('par_a1', 'pac_pedro', 'Limpeza', d(-18), 'boleto', 180),
    avulsa('par_a2', 'pac_thiago', 'Avaliação', d(-9), 'pix', 120),
    avulsa('par_a3', 'pac_beatriz', 'Manutenção do aparelho', hoje, 'pix', 150, noMes(0)),
    avulsa('par_a4', 'pac_maria', 'Coroa em e.max (sinal)', d(-1), 'pix', 700, noMes(1)),
    avulsa('par_a5', 'pac_joao', 'Urgência', d(-2), 'dinheiro', 150, noMes(2)),
    avulsa('par_a6', 'pac_luiza', 'Clareamento (1ª sessão)', d(5), 'cartao', 450),
    avulsa('par_a7', 'pac_francisco', 'Extração simples', d(12), 'boleto', 250),
    avulsa('par_a8', 'pac_camila', 'Manutenção do aparelho', d(-4), 'pix', 150),
  )

  const contas = [
    { id: 'cta_1', descricao: 'Aluguel da sala', categoria: 'Estrutura', vencimento: inicioMes.slice(0, 8) + '05', valor: 3200 },
    { id: 'cta_2', descricao: 'Laboratório de prótese (coroas)', categoria: 'Laboratório', vencimento: d(-3), valor: 1450, pagaEm: noMes(1) },
    { id: 'cta_3', descricao: 'Dental Sergipe (materiais)', categoria: 'Materiais', vencimento: d(-6), valor: 2380 },
    { id: 'cta_4', descricao: 'Energia (Energisa)', categoria: 'Estrutura', vencimento: d(8), valor: 690 },
    { id: 'cta_5', descricao: 'Contabilidade', categoria: 'Serviços', vencimento: d(-2), valor: 800, pagaEm: noMes(2) },
    { id: 'cta_6', descricao: 'Internet e telefone', categoria: 'Estrutura', vencimento: d(15), valor: 230 },
    { id: 'cta_7', descricao: 'Esterilização (manutenção da autoclave)', categoria: 'Equipamentos', vencimento: d(20), valor: 540 },
  ]

  const estoque = [
    { id: 'est_luvas', nome: 'Luvas de procedimento (M)', unidade: 'caixas', quantidade: 3, minimo: 10 },
    { id: 'est_mascaras', nome: 'Máscaras descartáveis', unidade: 'caixas', quantidade: 12, minimo: 6 },
    { id: 'est_anestesico', nome: 'Anestésico lidocaína 2%', unidade: 'tubetes', quantidade: 18, minimo: 50 },
    { id: 'est_resina', nome: 'Resina composta A2', unidade: 'seringas', quantidade: 2, minimo: 4 },
    { id: 'est_sugador', nome: 'Sugador descartável', unidade: 'pacotes', quantidade: 9, minimo: 5 },
    { id: 'est_sutura', nome: 'Fio de sutura 4-0', unidade: 'unidades', quantidade: 4, minimo: 12 },
    { id: 'est_limas', nome: 'Limas endodônticas', unidade: 'kits', quantidade: 6, minimo: 4 },
    { id: 'est_gaze', nome: 'Gaze estéril', unidade: 'pacotes', quantidade: 25, minimo: 15 },
  ]

  const espera = [
    { id: 'esp_1', pacienteId: 'pac_rafael', procedimentoId: 'proc_limpeza', preferencia: 'Qualquer manhã', desde: d(-5) },
    { id: 'esp_2', pacienteId: 'pac_ana', procedimentoId: 'proc_avaliacao', preferencia: 'Terças à tarde', desde: d(-3) },
    { id: 'esp_3', pacienteId: 'pac_francisco', procedimentoId: 'proc_coroa_metalo', preferencia: 'Encaixe com Dr. Ramon', desde: d(-1) },
  ]

  const [dia1, dia2] = futuros
  const pedidos = [
    { id: 'ped_1', nome: 'Marcos Vinícius Teixeira', telefone: '(79) 99981-3321', motivo: 'dor' as const, dentistaId: 'den_evellyn', qualquerDentista: true, data: dia1!, hora: '16:30', criadoEm: momento(hoje, '07:12'), status: 'pendente' as const },
    { id: 'ped_2', nome: 'Rafael Mendonça Góis', telefone: '(79) 99277-9032', motivo: 'limpeza' as const, dentistaId: 'den_ramon', qualquerDentista: false, data: dia2!, hora: '15:00', criadoEm: momento(d(-1), '21:45'), status: 'pendente' as const },
  ]

  const notas = [10, 9, 10, 8, 10, 9, 7, 10, 9, 10, 10, 8]
  const pesquisas = notas.map((nota, i) => ({
    id: `pes_${i + 1}`,
    pacienteId: ativos[i % ativos.length]!,
    nota,
    comentario: nota <= 8 ? 'Atrasou um pouco para começar.' : undefined,
    data: d(-(i * 2 + 1)),
  }))

  return {
    versao: VERSAO_DADOS,
    geradoEm: hoje,
    usuarioAtual: 'Recepção (Júlia)',
    clinica: CLINICA,
    dentistas: DENTISTAS,
    procedimentos: PROCEDIMENTOS,
    pacientes,
    consultas: consultas.sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora)),
    odontogramas: { pac_maria: odontoMaria, pac_antonio: odontoAntonio },
    evolucoes,
    acessos: [
      { id: 'ace_1', pacienteId: 'pac_maria', usuario: 'Dra. Karolyni', em: momento(hoje, minParaHora(Math.max(A - 100, 8 * 60))) },
      { id: 'ace_2', pacienteId: 'pac_maria', usuario: 'Recepção (Júlia)', em: momento(d(-1), '16:02') },
      { id: 'ace_3', pacienteId: 'pac_antonio', usuario: 'Dra. Evellyn', em: momento(d(-8), '15:01') },
    ],
    orcamentos,
    parcelas,
    contas,
    estoque,
    espera,
    pedidos,
    lembretes: {},
    pesquisas,
    vendas: vendasDeExemplo(consultas, pacientes, hoje),
  }
}

/**
 * Vendas de exemplo do Caixa, montadas a partir das consultas concluídas
 * (hoje e nos dois dias anteriores) e de uma venda com dois dentistas.
 * Também é usada para completar dados salvos de versões antigas.
 */
export function vendasDeExemplo(consultas: Consulta[], pacientes: Paciente[], hoje: string): Venda[] {
  const momento = (dia: string, hora: string) => new Date(`${dia}T${hora}:00-03:00`).toISOString()
  const preco = (id: string) => PROCEDIMENTOS.find((p) => p.id === id)
  const formas: FormaVenda[] = ['pix', 'credito', 'debito', 'dinheiro', 'pix', 'transferencia']
  const vendas: Venda[] = []
  let n = 0

  const dias = [somarDias(hoje, -2), somarDias(hoje, -1), hoje]
  for (const dia of dias) {
    const doDia = consultas
      .filter((c) => c.data === dia && c.status === 'concluido')
      .sort((a, b) => a.hora.localeCompare(b.hora))
    // Hoje, a última consulta concluída fica sem cobrança, para aparecer em "Concluídas hoje, ainda sem cobrança"
    const concluidas = dia === hoje ? doDia.slice(0, Math.max(0, doDia.length - 1)) : doDia.slice(0, 3)
    for (const c of concluidas) {
      const proc = preco(c.procedimentoId)
      const pac = pacientes.find((p) => p.id === c.pacienteId)
      if (!proc || !pac) continue
      const forma: FormaVenda = pac.convenio && n % 3 === 0 ? 'convenio' : formas[n % formas.length]!
      n++
      const fim = minParaHora(Math.min(horaParaMin(c.hora) + c.duracao + 5, 18 * 60 + 30))
      vendas.push({
        id: `ven_${n}`,
        numero: n,
        pacienteId: c.pacienteId,
        consultaId: c.id,
        itens: [{ id: `ven_${n}_1`, procedimentoId: proc.id, descricao: proc.nome, quantidade: 1, valorUnitario: proc.preco, dentistaId: c.dentistaId }],
        total: proc.preco,
        forma,
        parcelas: forma === 'credito' ? 3 : 1,
        data: dia,
        em: momento(dia, fim),
        recebidoPor: 'Recepção (Júlia)',
      })
    }
  }

  // Uma venda com serviços de dois dentistas e um item manual
  if (pacientes.some((p) => p.id === 'pac_luiza')) {
    n++
    const itens: ItemVenda[] = [
      { id: `ven_${n}_1`, procedimentoId: 'proc_limpeza', descricao: 'Limpeza', quantidade: 1, valorUnitario: 180, dentistaId: 'den_karolyni' },
      { id: `ven_${n}_2`, procedimentoId: 'proc_restauracao', descricao: 'Restauração em resina', quantidade: 2, valorUnitario: 250, dentistaId: 'den_evellyn' },
      { id: `ven_${n}_3`, descricao: 'Kit de escovação (escova + fio)', quantidade: 1, valorUnitario: 35, dentistaId: 'den_karolyni' },
    ]
    vendas.push({
      id: `ven_${n}`,
      numero: n,
      pacienteId: 'pac_luiza',
      itens,
      total: itens.reduce((s, i) => s + i.quantidade * i.valorUnitario, 0),
      forma: 'credito',
      parcelas: 2,
      data: somarDias(hoje, -1),
      em: momento(somarDias(hoje, -1), '17:40'),
      recebidoPor: 'Recepção (Júlia)',
    })
  }

  return vendas.sort((a, b) => a.em.localeCompare(b.em)).map((v, i) => ({ ...v, numero: i + 1 }))
}
