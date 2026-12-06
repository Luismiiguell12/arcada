import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import type { Consulta, Dentista } from '../../data/types'
import { useStore } from '../../data/store'
import { AGENDA_FIM, AGENDA_INICIO, AGENDA_PASSO, faltasDoPaciente, STATUS_LABEL, validarAgendamento } from '../../data/regras'
import { horaParaMin, minParaHora, formatarHora, formatarDataCurta, nomeDiaCurto } from '../../lib/datas'
import { Icone } from '../Icone'
import { useRemarcar } from './useRemarcar'
import './GradeAgenda.css'

interface Props {
  dia: string
  hoje: string
  minutosAgora: number
  aoAbrirConsulta: (c: Consulta) => void
}

const ALTURA_FAIXA = 44 // px por 30 minutos
const DISTANCIA_PARA_ARRASTAR = 6 // px
const ESPERA_TOQUE = 350 // ms segurando o dedo para começar a arrastar no celular

/** Só dá para arrastar o que ainda não aconteceu. */
export function podeRemarcar(c: Consulta): boolean {
  return c.status === 'aguardando' || c.status === 'confirmado'
}

interface Alvo {
  dentistaId: string
  data: string
  hora: string
}

interface Arraste {
  id: string
  alvo: Alvo | null
  /** Solto sobre um dia da semana (muda só o dia). */
  sobreDia: boolean
  erro: string | null
  mesmoLugar: boolean
}

interface Inicio {
  id: string
  x: number
  y: number
  /** Distância entre o dedo/ponteiro e o topo do balão, para o balão não "pular". */
  deslocamentoY: number
  ativo: boolean
  pronto: boolean
  timer?: number
}

export function GradeAgenda({ dia, hoje, minutosAgora, aoAbrirConsulta }: Props) {
  const { state } = useStore()
  const remarcar = useRemarcar()
  const faixas: number[] = []
  for (let m = AGENDA_INICIO; m < AGENDA_FIM; m += AGENDA_PASSO) faixas.push(m)
  const alturaTotal = faixas.length * ALTURA_FAIXA
  const consultasDia = state.consultas.filter((c) => c.data === dia)
  const mostrarAgora = dia === hoje && minutosAgora >= AGENDA_INICIO && minutosAgora <= AGENDA_FIM
  const topoAgora = ((minutosAgora - AGENDA_INICIO) / AGENDA_PASSO) * ALTURA_FAIXA

  const [arraste, setArraste] = useState<Arraste | null>(null)
  const inicio = useRef<Inicio | null>(null)
  const ignorarClique = useRef(false)
  const rolagem = useRef<HTMLDivElement>(null)
  // Valores sempre atuais para os eventos da janela
  const atual = useRef({ state, dia, arraste, remarcar })
  atual.current = { state, dia, arraste, remarcar }

  function marcarDia(el: HTMLElement | null) {
    document.querySelectorAll('[data-soltar-dia]').forEach((d) => d.classList.toggle('semana-dia--alvo', d === el))
  }

  function encerrar() {
    if (inicio.current?.timer) window.clearTimeout(inicio.current.timer)
    inicio.current = null
    marcarDia(null)
    document.body.classList.remove('arrastando-consulta')
    setArraste(null)
  }

  function calcular(x: number, y: number) {
    const ini = inicio.current
    const { state: s, dia: d } = atual.current
    const c = ini && s.consultas.find((k) => k.id === ini.id)
    if (!ini || !c) return

    const elementos = document.elementsFromPoint(x, y).filter((el): el is HTMLElement => el instanceof HTMLElement)
    const elDia = elementos.find((el) => el.dataset.soltarDia) ?? null
    const elColuna = elementos.find((el) => el.dataset.dentista)
    marcarDia(elDia)

    let alvo: Alvo | null = null
    if (elDia?.dataset.soltarDia) {
      alvo = { dentistaId: c.dentistaId, hora: c.hora, data: elDia.dataset.soltarDia }
    } else if (elColuna?.dataset.dentista) {
      const caixa = elColuna.getBoundingClientRect()
      const passos = Math.round((y - ini.deslocamentoY - caixa.top) / ALTURA_FAIXA)
      const ultimo = AGENDA_FIM - Math.ceil(c.duracao / AGENDA_PASSO) * AGENDA_PASSO
      const minutos = Math.min(Math.max(AGENDA_INICIO + passos * AGENDA_PASSO, AGENDA_INICIO), Math.max(ultimo, AGENDA_INICIO))
      alvo = { dentistaId: elColuna.dataset.dentista, hora: minParaHora(minutos), data: d }
    }

    const mesmoLugar = Boolean(alvo && alvo.dentistaId === c.dentistaId && alvo.hora === c.hora && alvo.data === c.data)
    const erro = alvo && !mesmoLugar ? validarAgendamento(s, { ...alvo, duracao: c.duracao }, c.id) : null
    setArraste({ id: c.id, alvo, sobreDia: Boolean(elDia), erro, mesmoLugar })

    // Rola a página e a grade quando o balão chega perto da borda
    if (y < 70) window.scrollBy(0, -16)
    else if (y > window.innerHeight - 70) window.scrollBy(0, 16)
    const r = rolagem.current
    if (r) {
      const caixa = r.getBoundingClientRect()
      if (x < caixa.left + 40) r.scrollLeft -= 16
      else if (x > caixa.right - 40) r.scrollLeft += 16
    }
  }

  function comecar(x: number, y: number) {
    if (!inicio.current) return
    inicio.current.ativo = true
    document.body.classList.add('arrastando-consulta')
    calcular(x, y)
  }

  useEffect(() => {
    function mover(e: PointerEvent) {
      const ini = inicio.current
      if (!ini) return
      if (!ini.ativo) {
        const dist = Math.hypot(e.clientX - ini.x, e.clientY - ini.y)
        if (dist < DISTANCIA_PARA_ARRASTAR) return
        if (!ini.pronto) {
          // No celular, mexer o dedo antes do tempo é rolar a tela, não arrastar
          encerrar()
          return
        }
        comecar(e.clientX, e.clientY)
        return
      }
      calcular(e.clientX, e.clientY)
    }

    function soltar() {
      const ini = inicio.current
      if (!ini) return
      if (!ini.ativo) {
        encerrar()
        return
      }
      ignorarClique.current = true
      window.setTimeout(() => { ignorarClique.current = false }, 0)
      const { arraste: a, state: s, remarcar: rem } = atual.current
      const c = s.consultas.find((k) => k.id === ini.id)
      encerrar()
      if (!a?.alvo || !c || a.mesmoLugar) return
      rem(c.id, { ...a.alvo, procedimentoId: c.procedimentoId })
    }

    function teclado(e: KeyboardEvent) {
      if (e.key === 'Escape' && inicio.current?.ativo) {
        e.preventDefault()
        ignorarClique.current = true
        window.setTimeout(() => { ignorarClique.current = false }, 0)
        encerrar()
      }
    }

    // Enquanto arrasta com o dedo, a tela não rola sozinha
    function toque(e: TouchEvent) {
      if (inicio.current?.ativo) e.preventDefault()
    }

    window.addEventListener('pointermove', mover)
    window.addEventListener('pointerup', soltar)
    window.addEventListener('pointercancel', encerrar)
    window.addEventListener('keydown', teclado)
    window.addEventListener('touchmove', toque, { passive: false })
    return () => {
      window.removeEventListener('pointermove', mover)
      window.removeEventListener('pointerup', soltar)
      window.removeEventListener('pointercancel', encerrar)
      window.removeEventListener('keydown', teclado)
      window.removeEventListener('touchmove', toque)
      encerrar()
    }
    // Os eventos leem tudo por refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function aoPressionar(e: ReactPointerEvent<HTMLButtonElement>, c: Consulta) {
    if (!podeRemarcar(c) || e.button !== 0) return
    const caixa = e.currentTarget.getBoundingClientRect()
    const toqueNaTela = e.pointerType === 'touch'
    const novo: Inicio = { id: c.id, x: e.clientX, y: e.clientY, deslocamentoY: e.clientY - caixa.top, ativo: false, pronto: !toqueNaTela }
    if (toqueNaTela) {
      const { clientX, clientY } = e
      novo.timer = window.setTimeout(() => {
        if (inicio.current !== novo) return
        novo.pronto = true
        navigator.vibrate?.(15)
        comecar(clientX, clientY)
      }, ESPERA_TOQUE)
    }
    inicio.current = novo
  }

  function aoClicar(c: Consulta) {
    if (ignorarClique.current) return
    aoAbrirConsulta(c)
  }

  const consultaArrastada = arraste ? state.consultas.find((c) => c.id === arraste.id) : undefined

  return (
    <div className="grade-rolagem" role="region" aria-label="Agenda do dia por dentista" tabIndex={0} ref={rolagem}>
      <div className={`grade ${arraste ? 'grade--arrastando' : ''}`} style={{ ['--colunas' as string]: state.dentistas.length }}>
        <div className="grade-linha grade-topo">
        <div className="grade-canto" aria-hidden="true" />
        {state.dentistas.map((d) => (
          <div key={d.id} className={`grade-cabecalho-coluna ${arraste?.alvo && !arraste.sobreDia && arraste.alvo.dentistaId === d.id ? 'grade-cabecalho-coluna--alvo' : ''}`}>
            <strong>{d.nome}</strong>
            <span>Cadeira {d.cadeira}</span>
          </div>
        ))}
        </div>

        <div className="grade-linha grade-corpo">
        <div className="grade-horas" style={{ height: alturaTotal }} aria-hidden="true">
          {faixas.map((m) => (
            <span key={m} style={{ height: ALTURA_FAIXA }}>{m % 60 === 0 ? formatarHora(minParaHora(m)) : ''}</span>
          ))}
        </div>

        {state.dentistas.map((d) => (
          <ColunaDentista
            key={d.id}
            dentista={d}
            consultas={consultasDia.filter((c) => c.dentistaId === d.id)}
            altura={alturaTotal}
            arrastandoId={arraste?.id ?? null}
            aoPressionar={aoPressionar}
            aoClicar={aoClicar}
            previa={
              arraste?.alvo && !arraste.sobreDia && arraste.alvo.dentistaId === d.id && consultaArrastada
                ? { hora: arraste.alvo.hora, duracao: consultaArrastada.duracao, erro: arraste.erro }
                : null
            }
          />
        ))}

        {mostrarAgora && (
          <div className="grade-agora" style={{ top: topoAgora }} aria-hidden="true">
            <span>{minParaHora(minutosAgora)}</span>
          </div>
        )}
        </div>
      </div>

      {arraste && consultaArrastada && (
        <div className={`arraste-dica ${arraste.erro ? 'arraste-dica--erro' : ''}`} aria-hidden="true">
          {!arraste.alvo
            ? 'Solte numa coluna ou num dia da semana · Esc cancela'
            : arraste.mesmoLugar
              ? 'Mesmo horário'
              : arraste.erro
                ? arraste.erro
                : arraste.sobreDia
                  ? `Mudar para ${nomeDiaCurto(arraste.alvo.data)} ${formatarDataCurta(arraste.alvo.data)} às ${arraste.alvo.hora}`
                  : `${arraste.alvo.hora} com ${state.dentistas.find((x) => x.id === arraste.alvo?.dentistaId)?.nome ?? ''}`}
        </div>
      )}
    </div>
  )
}

function ColunaDentista({ dentista, consultas, altura, arrastandoId, aoPressionar, aoClicar, previa }: {
  dentista: Dentista
  consultas: Consulta[]
  altura: number
  arrastandoId: string | null
  aoPressionar: (e: ReactPointerEvent<HTMLButtonElement>, c: Consulta) => void
  aoClicar: (c: Consulta) => void
  previa: { hora: string; duracao: number; erro: string | null } | null
}) {
  const { state } = useStore()
  // Canceladas ficam de fora da grade (liberam o horário); aparecem só na lista do dia.
  const visiveis = consultas.filter((c) => c.status !== 'cancelado').sort((a, b) => a.hora.localeCompare(b.hora))
  return (
    <div className="grade-coluna" style={{ height: altura }} data-dentista={dentista.id}>
      <ul aria-label={`Consultas de ${dentista.nome}`}>
        {visiveis.length === 0 && <li className="visualmente-oculto">Nenhuma consulta</li>}
        {visiveis.map((c) => {
          const pac = state.pacientes.find((p) => p.id === c.pacienteId)
          const proc = state.procedimentos.find((p) => p.id === c.procedimentoId)
          const faltas = faltasDoPaciente(state.consultas, c.pacienteId)
          const inicio = horaParaMin(c.hora)
          const top = ((inicio - AGENDA_INICIO) / AGENDA_PASSO) * ALTURA_FAIXA
          const height = (c.duracao / AGENDA_PASSO) * ALTURA_FAIXA
          const curto = c.duracao <= 30
          const fim = minParaHora(inicio + c.duracao)
          const movel = podeRemarcar(c)
          return (
            <li key={c.id} className="grade-item" style={{ top: top + 1, height: height - 2 }}>
              <button
                type="button"
                className={`bloco bloco--${c.status} ${curto ? 'bloco--curto' : ''} ${movel ? 'bloco--movel' : ''} ${arrastandoId === c.id ? 'bloco--origem' : ''}`}
                onPointerDown={(e) => aoPressionar(e, c)}
                onClick={() => aoClicar(c)}
                onContextMenu={(e) => { if (movel) e.preventDefault() }}
                aria-label={`${c.hora} a ${fim}, ${pac?.nome ?? 'Paciente'}, ${proc?.nome ?? ''}, ${STATUS_LABEL[c.status]}${faltas >= 2 ? `, atenção: ${faltas} faltas` : ''}${pac?.alertas.length ? ', tem alerta de saúde' : ''}`}
                title={movel ? 'Clique para abrir · arraste para remarcar' : undefined}
              >
                <span className="bloco-linha1">
                  <span className="bloco-hora">{c.hora}</span>
                  <span className="bloco-nome">{pac?.nome ?? 'Paciente'}</span>
                </span>
                {!curto && <span className="bloco-proc">{proc?.nome}</span>}
                {(faltas >= 2 || (pac?.alertas.length ?? 0) > 0) && (
                  <span className="bloco-alertas">
                    {faltas >= 2 && (
                      <span className="bloco-alerta" title={`${faltas} faltas`}>
                        <Icone nome="alerta" tamanho={12} /> {faltas} faltas
                      </span>
                    )}
                    {(pac?.alertas.length ?? 0) > 0 && !curto && (
                      <span className="bloco-alerta bloco-alerta--saude" title="Alerta de saúde">
                        <Icone nome="escudo" tamanho={12} /> saúde
                      </span>
                    )}
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
      {previa && (
        <div
          className={`grade-previa ${previa.erro ? 'grade-previa--erro' : ''}`}
          style={{
            top: ((horaParaMin(previa.hora) - AGENDA_INICIO) / AGENDA_PASSO) * ALTURA_FAIXA + 1,
            height: (previa.duracao / AGENDA_PASSO) * ALTURA_FAIXA - 2,
          }}
          aria-hidden="true"
        >
          <strong>{previa.hora} – {minParaHora(horaParaMin(previa.hora) + previa.duracao)}</strong>
          {previa.erro && <span>{previa.erro.startsWith('Conflito') ? 'Horário ocupado' : 'Fora do horário'}</span>}
        </div>
      )}
    </div>
  )
}
