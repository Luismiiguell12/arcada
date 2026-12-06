// Listas prontas para o CampoBusca.
import type { Paciente, Procedimento } from '../data/types'
import { nomeDente, TODOS_DENTES } from '../data/regras'
import { brl } from '../lib/formato'
import type { OpcaoBusca } from './CampoBusca'

export function opcoesPacientes(pacientes: Paciente[]): OpcaoBusca[] {
  return [...pacientes]
    .sort((a, b) => a.nome.localeCompare(b.nome))
    .map((p) => ({
      valor: p.id,
      rotulo: p.nome,
      detalhe: p.cpf ? `CPF ${p.cpf}` : undefined,
      busca: p.telefone,
    }))
}

export function opcoesProcedimentos(procedimentos: Procedimento[], mostrar: 'duracao' | 'preco' = 'duracao'): OpcaoBusca[] {
  return procedimentos.map((p) => ({
    valor: p.id,
    rotulo: p.nome,
    detalhe: mostrar === 'duracao' ? `${p.duracao} min` : brl(p.preco),
  }))
}

export function opcoesDentes(rotuloGeral: string): OpcaoBusca[] {
  return [
    { valor: '', rotulo: rotuloGeral },
    ...TODOS_DENTES.slice()
      .sort((a, b) => a - b)
      .map((n) => ({ valor: String(n), rotulo: `${n} · ${nomeDente(n)}` })),
  ]
}
