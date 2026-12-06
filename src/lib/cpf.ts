// CPF: documento que identifica o paciente de forma única.

export function soDigitosCpf(cpf: string): string {
  return cpf.replace(/\D/g, '').slice(0, 11)
}

function digito(base: string): number {
  let soma = 0
  for (let i = 0; i < base.length; i++) soma += Number(base[i]) * (base.length + 1 - i)
  const resto = (soma * 10) % 11
  return resto === 10 ? 0 : resto
}

/** Confere os dois dígitos verificadores. */
export function cpfValido(cpf: string): boolean {
  const d = soDigitosCpf(cpf)
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false
  const d1 = digito(d.slice(0, 9))
  const d2 = digito(d.slice(0, 9) + d1)
  return d.endsWith(`${d1}${d2}`)
}

/** Formata enquanto digita: 000.000.000-00. */
export function mascaraCpf(valor: string): string {
  const d = soDigitosCpf(valor)
  let s = d.slice(0, 3)
  if (d.length > 3) s += `.${d.slice(3, 6)}`
  if (d.length > 6) s += `.${d.slice(6, 9)}`
  if (d.length > 9) s += `-${d.slice(9)}`
  return s
}

/** Completa 9 dígitos com os verificadores (usado nos dados de exemplo). */
export function completarCpf(nove: string): string {
  const d1 = digito(nove)
  const d2 = digito(nove + d1)
  return mascaraCpf(`${nove}${d1}${d2}`)
}
