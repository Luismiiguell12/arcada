// Utilitários de data e hora no fuso da clínica (America/Sao_Paulo).
// Datas do dia são strings 'YYYY-MM-DD'; a aritmética é feita em UTC para não sofrer com fuso.

export const FUSO = 'America/Sao_Paulo'

const fmtDia = new Intl.DateTimeFormat('en-CA', { timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit' })
const fmtHora = new Intl.DateTimeFormat('en-GB', { timeZone: FUSO, hour: '2-digit', minute: '2-digit', hour12: false })

/** Dia de hoje (ou do momento informado) no fuso da clínica. */
export function hojeISO(agora: Date = new Date()): string {
  return fmtDia.format(agora)
}

/** Minutos desde a meia-noite no fuso da clínica. */
export function minutosAgora(agora: Date = new Date()): number {
  const [h, m] = fmtHora.format(agora).split(':').map(Number)
  return ((h ?? 0) % 24) * 60 + (m ?? 0)
}

function paraUTC(iso: string): Date {
  const [a, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(a ?? 1970, (m ?? 1) - 1, d ?? 1))
}

function deUTC(dt: Date): string {
  return dt.toISOString().slice(0, 10)
}

export function somarDias(iso: string, dias: number): string {
  const dt = paraUTC(iso)
  dt.setUTCDate(dt.getUTCDate() + dias)
  return deUTC(dt)
}

export function somarMeses(iso: string, meses: number): string {
  const dt = paraUTC(iso)
  const dia = dt.getUTCDate()
  dt.setUTCDate(1)
  dt.setUTCMonth(dt.getUTCMonth() + meses)
  const ultimo = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0)).getUTCDate()
  dt.setUTCDate(Math.min(dia, ultimo))
  return deUTC(dt)
}

/** Diferença em dias inteiros (b - a). */
export function diasEntre(a: string, b: string): number {
  return Math.round((paraUTC(b).getTime() - paraUTC(a).getTime()) / 86_400_000)
}

/** 0 = domingo ... 6 = sábado */
export function diaDaSemana(iso: string): number {
  return paraUTC(iso).getUTCDay()
}

export function ehDiaUtil(iso: string): boolean {
  const d = diaDaSemana(iso)
  return d !== 0 && d !== 6
}

/** Segunda-feira da semana do dia informado. */
export function inicioDaSemana(iso: string): string {
  const d = diaDaSemana(iso)
  return somarDias(iso, d === 0 ? -6 : 1 - d)
}

export function inicioDoMes(iso: string): string {
  return iso.slice(0, 8) + '01'
}

export function mesmoMes(a: string, b: string): boolean {
  return a.slice(0, 7) === b.slice(0, 7)
}

/** Próximos N dias úteis a partir de amanhã. */
export function proximosDiasUteis(iso: string, n: number): string[] {
  const dias: string[] = []
  let d = iso
  while (dias.length < n) {
    d = somarDias(d, 1)
    if (ehDiaUtil(d)) dias.push(d)
  }
  return dias
}

export function horaParaMin(hora: string): number {
  const [h, m] = hora.split(':').map(Number)
  return (h ?? 0) * 60 + (m ?? 0)
}

export function minParaHora(min: number): string {
  const h = Math.floor(min / 60)
  const m = min % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/** Idade em anos completos na data de referência. */
export function idade(nascimento: string, ref: string): number {
  const [an, mn, dn] = nascimento.split('-').map(Number)
  const [ar, mr, dr] = ref.split('-').map(Number)
  let anos = (ar ?? 0) - (an ?? 0)
  if ((mr ?? 0) < (mn ?? 0) || ((mr ?? 0) === (mn ?? 0) && (dr ?? 0) < (dn ?? 0))) anos--
  return anos
}

/** Dia e mês (MM-DD) de uma data. */
export function diaMes(iso: string): string {
  return iso.slice(5, 10)
}

const NOMES_DIA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
const NOMES_DIA_LONGO = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado']
const NOMES_MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const NOMES_MES_LONGO = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
]

export function nomeDiaCurto(iso: string): string {
  return NOMES_DIA[diaDaSemana(iso)] ?? ''
}

export function nomeDiaLongo(iso: string): string {
  return NOMES_DIA_LONGO[diaDaSemana(iso)] ?? ''
}

export function nomeMes(iso: string): string {
  return NOMES_MES_LONGO[Number(iso.slice(5, 7)) - 1] ?? ''
}

/** 03/12/2026 */
export function formatarData(iso: string): string {
  const [a, m, d] = iso.split('-')
  return `${d}/${m}/${a}`
}

/** 03/12 */
export function formatarDataCurta(iso: string): string {
  const [, m, d] = iso.split('-')
  return `${d}/${m}`
}

/** quinta-feira, 3 de dezembro */
export function formatarDataExtenso(iso: string): string {
  const d = Number(iso.slice(8, 10))
  return `${nomeDiaLongo(iso)}, ${d} de ${nomeMes(iso)}`
}

/** 3 dez */
export function formatarDiaMes(iso: string): string {
  return `${Number(iso.slice(8, 10))} ${NOMES_MES[Number(iso.slice(5, 7)) - 1] ?? ''}`
}

/** Momento ISO -> "03/12/2026 às 14:05" no fuso da clínica. */
export function formatarMomento(momento: string): string {
  const dt = new Date(momento)
  return `${formatarData(hojeISO(dt))} às ${fmtHora.format(dt)}`
}

export function formatarHoraMomento(momento: string): string {
  return fmtHora.format(new Date(momento))
}

/** Hora 'HH:MM' -> '9h' ou '9h30' */
export function formatarHora(hora: string): string {
  const [h, m] = hora.split(':')
  return m === '00' ? `${Number(h)}h` : `${Number(h)}h${m}`
}
