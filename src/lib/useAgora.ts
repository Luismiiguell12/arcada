import { useEffect, useState } from 'react'
import { hojeISO, minutosAgora } from './datas'

/** Relógio que atualiza a cada 30 segundos (no fuso da clínica). */
export function useAgora(): { agora: Date; hoje: string; minutos: number } {
  const [agora, setAgora] = useState(() => new Date())
  useEffect(() => {
    const t = window.setInterval(() => setAgora(new Date()), 30_000)
    return () => window.clearInterval(t)
  }, [])
  return { agora, hoje: hojeISO(agora), minutos: minutosAgora(agora) }
}

/** true quando a largura da tela corresponde à consulta de mídia. */
export function useMidia(consulta: string): boolean {
  const [corresponde, setCorresponde] = useState(() => window.matchMedia(consulta).matches)
  useEffect(() => {
    const mq = window.matchMedia(consulta)
    const aoMudar = () => setCorresponde(mq.matches)
    aoMudar()
    mq.addEventListener('change', aoMudar)
    return () => mq.removeEventListener('change', aoMudar)
  }, [consulta])
  return corresponde
}

export const MIDIA_CELULAR = '(max-width: 760px)'
