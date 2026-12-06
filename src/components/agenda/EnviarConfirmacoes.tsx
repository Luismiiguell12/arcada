import { useState } from 'react'
import type { Consulta } from '../../data/types'
import { useStore } from '../../data/store'
import { formatarDataCurta, formatarHoraMomento, nomeDiaLongo } from '../../lib/datas'
import { primeiroNome } from '../../lib/formato'
import { Painel } from '../Painel'
import { Icone } from '../Icone'
import { useNotificacao } from '../Notificacao'

/** Texto do pedido de confirmação que vai para o WhatsApp do paciente. */
export function mensagemConfirmacao(opcoes: {
  paciente: string
  clinica: { nome: string; endereco: string; telefone: string }
  procedimento: string
  dentista: string
  data: string
  hora: string
  hoje: string
}): string {
  const { paciente, clinica, procedimento, dentista, data, hora, hoje } = opcoes
  const quando = data === hoje ? `hoje (${formatarDataCurta(data)})` : `${nomeDiaLongo(data)}, ${formatarDataCurta(data)}`
  return [
    `Olá, ${primeiroNome(paciente)}! Aqui é da ${clinica.nome}.`,
    `Sua consulta de ${procedimento.toLowerCase()} com ${dentista} está marcada para ${quando} às ${hora}.`,
    'Você confirma a presença? Responda SIM para confirmar ou nos avise se precisar remarcar.',
    `${clinica.endereco} · ${clinica.telefone}`,
  ].join('\n\n')
}

/** Link do WhatsApp (wa.me) com a mensagem pronta. Telefones brasileiros sem o 55 ganham o código do país. */
export function linkWhatsApp(telefone: string, texto: string): string | null {
  const digitos = telefone.replace(/\D/g, '')
  if (digitos.length < 10) return null
  const numero = digitos.length <= 11 ? `55${digitos}` : digitos
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`
}

interface Props {
  aberto: boolean
  dia: string
  hoje: string
  aoFechar: () => void
}

/** Lista os pacientes que ainda não confirmaram, com a mensagem pronta para enviar pelo WhatsApp. */
export function EnviarConfirmacoes({ aberto, dia, hoje, aoFechar }: Props) {
  const { state, acoes } = useStore()
  const avisar = useNotificacao()
  const [copiada, setCopiada] = useState<string | null>(null)

  const pendentes = state.consultas
    .filter((c) => c.data === dia && c.status === 'aguardando')
    .sort((a, b) => a.hora.localeCompare(b.hora))
  const enviadas = pendentes.filter((c) => c.confirmacaoReenviadaEm).length

  function textoDe(c: Consulta): string {
    const pac = state.pacientes.find((p) => p.id === c.pacienteId)
    const proc = state.procedimentos.find((p) => p.id === c.procedimentoId)
    const den = state.dentistas.find((d) => d.id === c.dentistaId)
    return mensagemConfirmacao({
      paciente: pac?.nome ?? '', clinica: state.clinica, procedimento: proc?.nome ?? 'consulta', dentista: den?.nome ?? 'o dentista',
      data: c.data, hora: c.hora, hoje,
    })
  }

  async function copiar(c: Consulta) {
    const texto = textoDe(c)
    try {
      await navigator.clipboard.writeText(texto)
    } catch {
      window.prompt('Copie a mensagem:', texto)
    }
    acoes.marcarConfirmacaoEnviada(c.id)
    setCopiada(c.id)
    avisar('Mensagem copiada')
  }

  return (
    <Painel
      aberto={aberto}
      titulo="Pedir confirmação"
      subtitulo={pendentes.length ? `${pendentes.length} ${pendentes.length === 1 ? 'paciente ainda não confirmou' : 'pacientes ainda não confirmaram'} · ${enviadas} já ${enviadas === 1 ? 'recebeu' : 'receberam'} a mensagem` : undefined}
      aoFechar={aoFechar}
    >
      {pendentes.length === 0 ? (
        <p className="texto-pequeno texto-suave">Todos os pacientes deste dia já confirmaram.</p>
      ) : (
        <>
          <p className="texto-pequeno texto-suave env-ajuda">
            "Enviar no WhatsApp" abre a conversa com a mensagem pronta; é só apertar enviar. Quando o paciente responder, marque como confirmado.
          </p>
          <ul className="env-lista">
            {pendentes.map((c) => {
              const pac = state.pacientes.find((p) => p.id === c.pacienteId)
              const texto = textoDe(c)
              const link = pac ? linkWhatsApp(pac.telefone, texto) : null
              return (
                <li key={c.id} className="env-item">
                  <div className="env-cab">
                    <span className="numero env-hora">{c.hora}</span>
                    <strong>{pac?.nome}</strong>
                    {c.confirmacaoReenviadaEm && (
                      <span className="pilula pilula--menta">
                        <Icone nome="check" tamanho={12} /> Enviada às {formatarHoraMomento(c.confirmacaoReenviadaEm)}
                      </span>
                    )}
                  </div>
                  <p className="texto-pequeno texto-suave">{pac?.telefone}</p>
                  <details className="env-mensagem">
                    <summary className="texto-pequeno">Ver mensagem</summary>
                    <p className="texto-pequeno">{texto}</p>
                  </details>
                  <div className="linha-acoes env-acoes">
                    {link ? (
                      <a
                        className="botao botao--primario botao--pequeno"
                        href={link}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => acoes.marcarConfirmacaoEnviada(c.id)}
                      >
                        <Icone nome="enviar" tamanho={16} /> {c.confirmacaoReenviadaEm ? 'Enviar de novo' : 'Enviar no WhatsApp'}
                      </a>
                    ) : (
                      <span className="texto-pequeno env-sem-telefone">Telefone inválido</span>
                    )}
                    <button type="button" className="botao botao--pequeno" onClick={() => copiar(c)}>
                      <Icone nome={copiada === c.id ? 'check' : 'copiar'} tamanho={16} /> {copiada === c.id ? 'Copiada' : 'Copiar'}
                    </button>
                    <button
                      type="button"
                      className="botao botao--pequeno botao--fantasma"
                      onClick={() => {
                        acoes.mudarStatusConsulta(c.id, 'confirmado')
                        avisar(`${pac?.nome ?? 'Paciente'}: confirmado`)
                      }}
                    >
                      <Icone nome="check" tamanho={16} /> Confirmou
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </Painel>
  )
}
