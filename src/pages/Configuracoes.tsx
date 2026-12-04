import { useStore } from '../data/store'
import { useNotificacao } from '../components/Notificacao'
import { useTitulo } from '../lib/useTitulo'
import { brl, pct } from '../lib/formato'
import { formatarData } from '../lib/datas'
import './Configuracoes.css'

export function Configuracoes() {
  useTitulo('Configurações')
  const { state, acoes } = useStore()
  const avisar = useNotificacao()
  const usuarios = ['Recepção (Júlia)', ...state.dentistas.map((d) => d.nome)]

  function restaurar() {
    const ok = window.confirm('Restaurar os dados de exemplo? Tudo o que foi alterado neste navegador será substituído.')
    if (!ok) return
    acoes.restaurarDadosExemplo()
    avisar('Dados de exemplo restaurados')
  }

  return (
    <div className="pagina">
      <div className="pagina-cabecalho">
        <div>
          <h1>Configurações</h1>
          <p>Dados da clínica, equipe e procedimentos.</p>
        </div>
      </div>

      <div className="config-grade">
        <section className="superficie" aria-labelledby="cfg-clinica">
          <div className="secao-titulo"><h2 id="cfg-clinica">Clínica</h2></div>
          <dl className="config-lista">
            <div><dt>Nome</dt><dd>{state.clinica.nome}</dd></div>
            <div><dt>Cidade</dt><dd>{state.clinica.cidade}/{state.clinica.uf}</dd></div>
            <div><dt>Endereço</dt><dd>{state.clinica.endereco}</dd></div>
            <div><dt>Telefone</dt><dd>{state.clinica.telefone}</dd></div>
          </dl>
          <p className="texto-pequeno texto-suave config-nota">
            Para mudar estes dados, edite <code>src/data/seed.ts</code> e use "Restaurar dados de exemplo".
          </p>
        </section>

        <section className="superficie" aria-labelledby="cfg-usuario">
          <div className="secao-titulo"><h2 id="cfg-usuario">Quem está usando</h2></div>
          <div className="campo">
            <label htmlFor="usuario-atual">Usuário atual</label>
            <select id="usuario-atual" value={state.usuarioAtual} onChange={(e) => acoes.definirUsuario(e.target.value)}>
              {usuarios.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
            <span className="campo-ajuda">Usado no registro de acessos ao prontuário (LGPD). Na versão com login, vem da conta.</span>
          </div>
        </section>

        <section className="superficie config-largo" aria-labelledby="cfg-dentistas">
          <div className="secao-titulo"><h2 id="cfg-dentistas">Dentistas</h2></div>
          <table className="tabela tabela--responsiva">
            <thead><tr><th>Nome</th><th>Especialidade</th><th>Cadeira</th><th className="direita">Repasse</th></tr></thead>
            <tbody>
              {state.dentistas.map((d) => (
                <tr key={d.id}>
                  <td><strong>{d.nome}</strong></td>
                  <td>{d.especialidade}</td>
                  <td data-rotulo="Cadeira">{d.cadeira}</td>
                  <td data-rotulo="Repasse" className="direita numero">{pct(d.repasse)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="superficie config-largo" aria-labelledby="cfg-proc">
          <div className="secao-titulo"><h2 id="cfg-proc">Procedimentos</h2></div>
          <table className="tabela tabela--responsiva">
            <thead><tr><th>Procedimento</th><th>Duração</th><th className="direita">Preço</th></tr></thead>
            <tbody>
              {state.procedimentos.map((p) => (
                <tr key={p.id}>
                  <td><strong>{p.nome}</strong></td>
                  <td data-rotulo="Duração">{p.duracao} min</td>
                  <td data-rotulo="Preço" className="direita numero">{brl(p.preco)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="superficie config-largo" aria-labelledby="cfg-dados">
          <div className="secao-titulo"><h2 id="cfg-dados">Dados de demonstração</h2></div>
          <p className="texto-suave">
            Os dados ficam salvos apenas neste navegador. Gerados em {formatarData(state.geradoEm)}.
            Restaurar recria pacientes, agenda, orçamentos e financeiro em relação à data de hoje.
          </p>
          <div className="linha-acoes" style={{ marginTop: 16 }}>
            <button type="button" className="botao botao--perigo" onClick={restaurar}>Restaurar dados de exemplo</button>
          </div>
        </section>
      </div>
    </div>
  )
}
