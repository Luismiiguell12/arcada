import type { CSSProperties } from 'react'
import type { EstadoDente, Odontograma as OdontogramaDados } from '../../data/types'
import { ARCADA_INFERIOR, ARCADA_SUPERIOR, ESTADO_DENTE_LABEL, nomeDente, tipoDente, type TipoDente } from '../../data/regras'
import './Odontograma.css'

interface Props {
  registros: OdontogramaDados
  selecionado: number | null
  aoSelecionar: (dente: number) => void
  /** Versão menor para o celular: dentes mais baixos e arco mais suave. */
  compacto?: boolean
  /** Texto do rótulo acessível do grupo. */
  rotulo?: string
}

/** Largura relativa por tipo de dente (molar maior, incisivo lateral menor). */
const LARGURA: Record<TipoDente, number> = {
  molar: 1.32,
  pre_molar: 1.0,
  canino: 0.98,
  incisivo_lateral: 0.84,
  incisivo_central: 1.0,
}

/** Altura relativa da coroa por tipo (caninos e incisivos um pouco mais longos). */
const ALTURA: Record<TipoDente, number> = {
  molar: 0.86,
  pre_molar: 0.9,
  canino: 1.0,
  incisivo_lateral: 0.94,
  incisivo_central: 0.98,
}

/**
 * Deslocamento vertical (0 a 1) que desenha o arco: os dentes da frente ficam
 * mais deslocados que os molares. Posição 1 = incisivo central, 8 = terceiro molar.
 */
function curvaArco(posicao: number): number {
  const t = (posicao - 1) / 7
  return 1 - Math.pow(t, 1.7)
}

export function Odontograma({ registros, selecionado, aoSelecionar, compacto = false, rotulo = 'Odontograma' }: Props) {
  return (
    <div className={`odontograma ${compacto ? 'odontograma--compacto' : ''}`} role="group" aria-label={rotulo}>
      <Arcada dentes={ARCADA_SUPERIOR} superior registros={registros} selecionado={selecionado} aoSelecionar={aoSelecionar} />
      <div className="odontograma-divisoria" aria-hidden="true">
        <span>Direito do paciente</span>
        <span>Esquerdo do paciente</span>
      </div>
      <Arcada dentes={ARCADA_INFERIOR} superior={false} registros={registros} selecionado={selecionado} aoSelecionar={aoSelecionar} />
    </div>
  )
}

function Arcada({ dentes, superior, registros, selecionado, aoSelecionar }: {
  dentes: number[]
  superior: boolean
  registros: OdontogramaDados
  selecionado: number | null
  aoSelecionar: (dente: number) => void
}) {
  return (
    <ul className={`arcada ${superior ? 'arcada--superior' : 'arcada--inferior'}`} aria-label={superior ? 'Arcada superior' : 'Arcada inferior'}>
      {dentes.map((n, i) => {
        const tipo = tipoDente(n)
        const reg = registros[String(n)]
        const estado: EstadoDente = reg?.estado ?? 'higido'
        const curva = curvaArco(n % 10)
        // Superior: frente sobe (menos deslocamento no topo). Inferior: frente desce.
        const deslocamento = superior ? 1 - curva : curva
        const estilo = {
          '--largura': LARGURA[tipo],
          '--altura': ALTURA[tipo],
          '--deslocamento': deslocamento,
        } as CSSProperties
        const meio = i === 7
        const descricao = `Dente ${n}, ${nomeDente(n)}: ${ESTADO_DENTE_LABEL[estado]}${reg?.titulo ? `, ${reg.titulo}` : ''}`
        return (
          <li key={n} className={`dente-item ${meio ? 'dente-item--meio' : ''}`} style={estilo}>
            <button
              type="button"
              className={`dente dente--${estado} dente--${tipo}`}
              aria-pressed={selecionado === n}
              aria-label={descricao}
              title={descricao}
              onClick={() => aoSelecionar(n)}
            >
              <span className="dente-numero">{n}</span>
              <span className="dente-coroa" />
            </button>
          </li>
        )
      })}
    </ul>
  )
}

export function LegendaOdontograma() {
  const estados: EstadoDente[] = ['higido', 'restaurado', 'canal', 'a_fazer', 'ausente']
  return (
    <ul className="odontograma-legenda" aria-label="Legenda do odontograma">
      {estados.map((e) => (
        <li key={e}>
          <span className={`legenda-dente dente--${e}`} aria-hidden="true"><span className="dente-coroa" /></span>
          {ESTADO_DENTE_LABEL[e]}
        </li>
      ))}
    </ul>
  )
}
