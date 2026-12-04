import type { FormaPagamento } from '../../data/types'
import { condicoesPagamento } from '../../data/regras'
import { brl } from '../../lib/formato'
import './CondicoesPagamento.css'

interface Props {
  total: number
  forma: FormaPagamento
  /** Sem esta função, as condições aparecem só para leitura. */
  aoEscolher?: (forma: FormaPagamento) => void
  nome?: string
  escuro?: boolean
}

/** As três condições calculadas: Pix com 5% de desconto, cartão em 10x e boleto com entrada + 3x. */
export function CondicoesPagamento({ total, forma, aoEscolher, nome = 'forma-pagamento', escuro = false }: Props) {
  const condicoes = condicoesPagamento(total)
  return (
    <fieldset className={`condicoes ${escuro ? 'condicoes--escuro' : ''}`} disabled={!aoEscolher}>
      <legend className="visualmente-oculto">Forma de pagamento</legend>
      {condicoes.map((c) => {
        const selecionada = c.forma === forma
        const parcelaPrincipal = c.parcelas[c.parcelas.length - 1] ?? 0
        return (
          <label key={c.forma} className={`condicao ${selecionada ? 'condicao--ativa' : ''}`}>
            <input
              type="radio"
              name={nome}
              value={c.forma}
              checked={selecionada}
              onChange={() => aoEscolher?.(c.forma)}
            />
            <span className="condicao-titulo">{c.titulo}</span>
            <span className="condicao-valor numero">
              {c.forma === 'pix' && brl(c.total)}
              {c.forma === 'cartao' && `${c.parcelas.length}x ${brl(parcelaPrincipal)}`}
              {c.forma === 'boleto' && `${brl(c.parcelas[0] ?? 0)} + ${c.parcelas.length - 1}x ${brl(parcelaPrincipal)}`}
            </span>
            <span className="condicao-resumo">
              {c.forma === 'pix' ? `${c.resumo}: economia de ${brl(total - c.total)}` : `${c.resumo} · total ${brl(c.total)}`}
            </span>
          </label>
        )
      })}
    </fieldset>
  )
}
