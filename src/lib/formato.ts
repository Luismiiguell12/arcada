const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const moedaSemCentavos = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
const porcento = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 0 })
const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })

/** R$ 1.234,56 */
export function brl(valor: number): string {
  return moeda.format(valor)
}

/** R$ 1.235 */
export function brlCurto(valor: number): string {
  return moedaSemCentavos.format(valor)
}

/** 0,42 -> 42% */
export function pct(fracao: number): string {
  return porcento.format(fracao)
}

export function num(valor: number): string {
  return numero.format(valor)
}

/** Arredonda para centavos. */
export function centavos(valor: number): number {
  return Math.round(valor * 100) / 100
}

/** Remove acentos e caixa para comparação/busca. */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

export function primeiroNome(nome: string): string {
  return nome.split(' ')[0] ?? nome
}

/** "Maria José Santos" -> "MJ" */
export function iniciais(nome: string): string {
  const partes = nome.replace(/^(Dra?\.)\s+/, '').split(' ').filter(Boolean)
  const p = partes[0]?.[0] ?? ''
  const u = partes.length > 1 ? (partes[partes.length - 1]?.[0] ?? '') : ''
  return (p + u).toUpperCase()
}

export function novoId(prefixo: string): string {
  const aleatorio = Math.random().toString(36).slice(2, 8)
  return `${prefixo}_${Date.now().toString(36)}${aleatorio}`
}
