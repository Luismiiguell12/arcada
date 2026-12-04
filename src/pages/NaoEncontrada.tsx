import { Link } from 'react-router-dom'
import { useTitulo } from '../lib/useTitulo'

export function NaoEncontrada() {
  useTitulo('Página não encontrada')
  return (
    <div className="pagina">
      <div className="superficie vazio">
        <h1>Página não encontrada</h1>
        <p style={{ margin: '8px 0 16px' }}>O endereço pode ter mudado ou o registro foi removido.</p>
        <Link className="botao botao--primario" to="/">Voltar ao início</Link>
      </div>
    </div>
  )
}
