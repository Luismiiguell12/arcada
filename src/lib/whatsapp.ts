// Envio pelo WhatsApp sem servidor: o link oficial wa.me abre a conversa
// (app ou WhatsApp Web) com a mensagem pronta; a pessoa só aperta enviar.
import type { Clinica } from '../data/types'
import { formatarData, formatarDataCurta, nomeDiaLongo } from './datas'
import { brl, primeiroNome } from './formato'

/** Link wa.me com a mensagem. Telefones brasileiros sem o 55 ganham o código do país. Null se o número for inválido. */
export function linkWhatsApp(telefone: string, texto: string): string | null {
  const digitos = telefone.replace(/\D/g, '')
  if (digitos.length < 10) return null
  const numero = digitos.length <= 11 ? `55${digitos}` : digitos
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`
}

/** Abre o WhatsApp numa nova aba. Devolve false se o telefone for inválido. */
export function abrirWhatsApp(telefone: string, texto: string): boolean {
  const link = linkWhatsApp(telefone, texto)
  if (!link) return false
  window.open(link, '_blank', 'noopener,noreferrer')
  return true
}

/** Endereço completo de uma página do sistema (funciona também dentro de subpasta, como no GitHub Pages). */
export function enderecoDoSistema(caminho: string): string {
  return `${window.location.origin}${import.meta.env.BASE_URL}${caminho.replace(/^\//, '')}`
}

type ClinicaMsg = Pick<Clinica, 'nome' | 'endereco' | 'telefone'>

const assinatura = (c: ClinicaMsg) => `${c.nome} · ${c.endereco} · ${c.telefone}`

function quando(data: string, hoje: string): string {
  return data === hoje ? `hoje (${formatarDataCurta(data)})` : `${nomeDiaLongo(data)}, ${formatarDataCurta(data)}`
}

// ---------- Mensagens ----------

export const mensagens = {
  confirmacao(o: { paciente: string; clinica: ClinicaMsg; procedimento: string; dentista: string; data: string; hora: string; hoje: string }) {
    return [
      `Olá, ${primeiroNome(o.paciente)}! Aqui é da ${o.clinica.nome}.`,
      `Sua consulta de ${o.procedimento.toLowerCase()} com ${o.dentista} está marcada para ${quando(o.data, o.hoje)} às ${o.hora}.`,
      'Você confirma a presença? Responda SIM para confirmar ou nos avise se precisar remarcar.',
      `${o.clinica.endereco} · ${o.clinica.telefone}`,
    ].join('\n\n')
  },

  agendada(o: { paciente: string; clinica: ClinicaMsg; procedimento: string; dentista: string; data: string; hora: string; hoje: string }) {
    return [
      `Olá, ${primeiroNome(o.paciente)}! Aqui é da ${o.clinica.nome}.`,
      `Sua consulta de ${o.procedimento.toLowerCase()} com ${o.dentista} ficou marcada para ${quando(o.data, o.hoje)} às ${o.hora}.`,
      'Se precisar remarcar, é só responder esta mensagem.',
      assinatura(o.clinica),
    ].join('\n\n')
  },

  pedidoRecusado(o: { paciente: string; clinica: ClinicaMsg; data: string; hora: string; hoje: string; linkAgendar: string }) {
    return [
      `Olá, ${primeiroNome(o.paciente)}! Aqui é da ${o.clinica.nome}.`,
      `Infelizmente não conseguimos atender no horário que você pediu (${quando(o.data, o.hoje)} às ${o.hora}).`,
      `Escolha outro horário por aqui: ${o.linkAgendar}`,
      'Ou responda esta mensagem que a gente encontra um horário com você.',
    ].join('\n\n')
  },

  retorno(o: { paciente: string; clinica: ClinicaMsg; ultimaVisita: string; linkAgendar: string }) {
    return [
      `Olá, ${primeiroNome(o.paciente)}! Aqui é da ${o.clinica.nome}.`,
      `Sua última visita foi em ${formatarData(o.ultimaVisita)}. Já está na hora da revisão, que ajuda a evitar problemas maiores.`,
      `Para agendar, é só escolher um horário por aqui: ${o.linkAgendar}`,
      'Ou responda esta mensagem que a gente marca para você.',
      assinatura(o.clinica),
    ].join('\n\n')
  },

  aniversario(o: { paciente: string; clinica: ClinicaMsg; amanha: boolean }) {
    return [
      `Olá, ${primeiroNome(o.paciente)}!`,
      `Toda a equipe da ${o.clinica.nome} deseja um feliz aniversário${o.amanha ? ' (amanhã é o seu dia!)' : ''}. Muita saúde e muitos sorrisos!`,
    ].join('\n\n')
  },

  cobranca(o: { paciente: string; clinica: ClinicaMsg; descricao: string; numero: number; total: number; valor: number; vencimento: string; hoje: string }) {
    const vencida = o.vencimento < o.hoje
    return [
      `Olá, ${primeiroNome(o.paciente)}! Aqui é da ${o.clinica.nome}.`,
      `${vencida ? 'Lembrete: a' : 'Passando para lembrar que a'} parcela ${o.numero}/${o.total} de ${o.descricao.toLowerCase()} (${brl(o.valor)}) ${vencida ? `venceu em ${formatarData(o.vencimento)}` : `vence em ${formatarData(o.vencimento)}`}.`,
      'Para pagar ou tirar dúvidas, é só responder esta mensagem. Se já pagou, desconsidere.',
      assinatura(o.clinica),
    ].join('\n\n')
  },

  orcamento(o: { paciente: string; clinica: ClinicaMsg; numero: number; link: string }) {
    return [
      `Olá, ${primeiroNome(o.paciente)}! Aqui é da ${o.clinica.nome}.`,
      `Seu orçamento nº ${o.numero} está pronto. Por este link você vê as opções, escolhe a forma de pagamento e aprova:`,
      o.link,
      'Qualquer dúvida, é só responder esta mensagem.',
    ].join('\n\n')
  },
}
