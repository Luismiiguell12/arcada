import { linkWhatsApp } from '../lib/whatsapp'
import { formatarHoraMomento } from '../lib/datas'
import { Icone } from './Icone'

interface Props {
  telefone: string
  mensagem: string
  /** Momento do último envio, para mostrar "Enviado às…" e deixar reenviar. */
  enviadoEm?: string
  rotulo?: string
  /** Chamado ao clicar (antes de abrir o WhatsApp), para anotar o envio. */
  aoEnviar?: () => void
  pequeno?: boolean
  primario?: boolean
  /** Nome de quem recebe, para o leitor de tela. */
  para?: string
}

/** Abre o WhatsApp do paciente com a mensagem pronta (link wa.me). */
export function BotaoWhatsApp({ telefone, mensagem, enviadoEm, rotulo = 'Enviar no WhatsApp', aoEnviar, pequeno = true, primario = false, para }: Props) {
  const link = linkWhatsApp(telefone, mensagem)
  if (!link) return <span className="texto-pequeno botao-whatsapp-erro">Telefone inválido</span>
  const classe = `botao ${pequeno ? 'botao--pequeno' : ''} ${enviadoEm ? 'botao--enviado' : primario ? 'botao--primario' : ''}`
  return (
    <a
      className={classe}
      href={link}
      target="_blank"
      rel="noopener noreferrer"
      onClick={aoEnviar}
      title={enviadoEm ? 'Enviar de novo pelo WhatsApp' : 'Abre o WhatsApp com a mensagem pronta'}
      aria-label={`${enviadoEm ? `Enviado às ${formatarHoraMomento(enviadoEm)}. Enviar de novo` : rotulo}${para ? ` para ${para}` : ''} pelo WhatsApp`}
    >
      {enviadoEm
        ? <><Icone nome="check" tamanho={16} /> Enviado às {formatarHoraMomento(enviadoEm)}</>
        : <><Icone nome="enviar" tamanho={16} /> {rotulo}</>}
    </a>
  )
}
