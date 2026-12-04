import { useEffect } from 'react'

/** Define o título da aba do navegador. */
export function useTitulo(titulo: string) {
  useEffect(() => {
    document.title = titulo ? `${titulo} · Arcada` : 'Arcada'
  }, [titulo])
}
