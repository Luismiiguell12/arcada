# Arcada — especificação do sistema

> Para o Claude Code: este arquivo descreve o projeto inteiro. Leia tudo antes de começar e siga a seção "Como trabalhar" no final.

Quero criar, nesta pasta, um sistema web de gestão para clínicas odontológicas chamado **Arcada**, em português do Brasil. É uma demonstração para apresentar à clínica **Odonto Sempre+** (Lagarto/SE).

## Restrições

- Sem banco de dados e sem hospedagem por enquanto. Tudo roda local com `npm run dev`.
- Os dados ficam num store em React Context, salvos no `localStorage` do navegador. Isole essa camada em `src/data/` para trocar por uma API real no futuro.
- Inclua um botão "Restaurar dados de exemplo" em Configurações.
- Estou no Windows. Use comandos que funcionem no PowerShell.

## Stack

- Vite + React + TypeScript (strict)
- CSS puro com variáveis (um arquivo de tokens + CSS por componente) ou CSS Modules. Sem Tailwind e sem bibliotecas de UI.
- Roteamento com `react-router-dom`
- Sem outras dependências, a não ser que você me pergunte antes
- Formatos: moeda em BRL (R$ 1.234,56), datas brasileiras, fuso America/Sao_Paulo

## Identidade visual

- Fonte única: **Schibsted Grotesk** (Google Fonts), com números tabulares
- Cores:

| Nome | Hex | Uso |
|---|---|---|
| Esmalte | `#F4F6F3` | fundo |
| Grafite | `#1D2A2E` | texto e botão principal |
| Gengiva | `#B83E5C` | alertas e hora atual (texto: `#9B2C47`) |
| Menta | `#D7EDE4` | confirmado (texto: `#17463C`) |
| Âmbar | `#FBEBC7` | pendente (texto: `#6B4A0B`) |
| Filme | `#0E2230` | azul de radiografia: cabeçalho das páginas do paciente e imagens |

- Superfície principal branca com cantos de 20px; elementos internos de 10 a 14px; status em pílulas
- Navegação no topo no computador; barra inferior com 4 abas no celular (Hoje, Pacientes, Orçamentos, Resumo)
- Visual calmo: sem gradientes decorativos e sem emojis; ícones SVG em traço
- Acessibilidade: contraste 4.5:1, foco visível, alvos de toque de 44px, botões e links de verdade (nada de div clicável)
- Tudo responsivo: as telas da equipe funcionam no computador e no celular; as páginas do paciente são pensadas primeiro para celular

## Dados de exemplo (gerados em relação à data de hoje)

- Clínica: Odonto Sempre+, Lagarto/SE
- Dentistas:
  - Dr. Ramon, reabilitação e estética, cadeira 1, repasse 50%
  - Dra. Mayara, ortodontia, cadeira 2, repasse 40%
  - Dra. Karolyni, canal, cadeira 3, repasse 40%
  - Dra. Evellyn, cirurgia oral, cadeira 4, repasse 40%
- Cerca de 14 pacientes com nomes fictícios, alguns com alertas de saúde (alergia a penicilina, anticoagulante, hipertensão, gestante, marcapasso)
- Agenda de hoje com 12 consultas em todos os status; consultas nos dias anteriores (para os indicadores) e nos próximos dias
- Odontogramas preenchidos para 2 pacientes
- 6 orçamentos em etapas diferentes (um enviado há 6 dias sem resposta)
- Parcelas pagas, a vencer e vencidas; contas a pagar
- Estoque com itens abaixo do mínimo; lista de espera; 2 pedidos de agendamento online pendentes
- Procedimentos com duração e preço (ex.: limpeza 40 min, manutenção do aparelho 30 min, canal 90 min, coroa em e.max 60 min)

## Telas da equipe

### 1. Agenda (`/agenda`)

- Seletor com os dias da semana; uma coluna por dentista/cadeira; faixas de 30 minutos das 8:00 às 18:00
- Blocos com cor por status: aguardando (âmbar), confirmado (menta), na cadeira (grafite com texto claro), concluído, faltou (cinza riscado)
- A altura do bloco segue a duração; uma linha rosa marca a hora atual quando o dia é hoje
- Alerta no bloco para paciente com 2 ou mais faltas
- Clicar no bloco abre um painel com o paciente, os alertas, botões de status (Confirmar, Na cadeira, Concluir, Faltou, Cancelar) e link para o prontuário
- "Agendar consulta" abre um formulário (paciente, dentista, data, hora, procedimento). A duração vem do procedimento e não pode haver conflito de horário para o mesmo dentista (mostre um erro claro)
- Lateral:
  - Confirmações do dia (X de Y, com barra e botão "Reenviar aos pendentes")
  - Lista de espera
  - Pedidos de agendamento online com botões Aprovar/Recusar (aprovar cria a consulta e cadastra o paciente se ele ainda não existir)

### 2. Pacientes (`/pacientes`) e Prontuário (`/pacientes/:id`)

- Lista com busca por nome
- Prontuário: cabeçalho com nome, idade, convênio e alertas de saúde fixos no topo
- Abas: Odontograma, Evolução, Dados, Acessos
- **Odontograma** (peça principal do sistema):
  - 32 dentes na numeração FDI (18 a 11 e 21 a 28 em cima; 48 a 41 e 31 a 38 embaixo)
  - Dentes dispostos em arco: os da frente mais deslocados verticalmente que os molares
  - Largura do dente varia pelo tipo (molar maior, incisivo menor)
  - Estados: hígido; restaurado (azul claro `#CFE0EA`); canal em andamento (faixa roxa vertical `#6B4FA0`); a fazer (rosa `#F7DDE3` com borda gengiva); ausente (borda tracejada)
  - Clicar no dente mostra o detalhe e um formulário para mudar estado, título e detalhe
  - Componente reutilizável, com versão compacta para o celular
- **Evolução:** lista com data, dente, dentista e texto, mais formulário para adicionar. Depois de salva não pode ser editada nem apagada
- **Acessos:** registre cada abertura do prontuário (quem e quando), como log de LGPD

### 3. Orçamentos (`/orcamentos` e `/orcamentos/:id`)

- Lista com número, paciente, dentista, etapa e total
- Detalhe:
  - Alternar entre Opção A e Opção B, recalculando o total
  - Itens com dente, procedimento, dentista responsável (pode ser diferente por item) e se é convênio ou particular
  - Condições de pagamento calculadas: Pix com 5% de desconto, cartão em 10x, boleto com entrada + 3x
  - Etapas: Criado → Enviado → Aprovado → Em execução → Concluído, com botão para avançar
  - "Copiar link para o paciente" e "Abrir como paciente"
  - Aviso quando está "enviado" há mais de 5 dias sem resposta

### 4. Financeiro (`/financeiro`)

- Faixa com 4 números do mês: recebido, a receber, em atraso (em destaque) e despesas pagas
- Tabela de parcelas (paciente, parcela, vencimento, forma, situação, valor) com ações "Registrar pagamento" e "Enviar cobrança"
- Produção por dentista em barras horizontais, com o repasse calculado
- Contas a pagar com "Marcar como paga"

### 5. Relatórios (`/relatorios`)

- Indicadores calculados a partir dos dados: taxa de aprovação de orçamentos, taxa de faltas, ocupação da agenda e ticket médio
- Origem dos pacientes em barras
- Retornos para chamar (mais de 180 dias sem visita, aniversário amanhã), com botão "Enviar lembrete" que muda para "Enviado"
- Estoque abaixo do mínimo, com botão para registrar entrada
- Pesquisa de satisfação: nota média

### 6. "Seu dia" no celular

- Na largura de celular, a aba "Hoje" mostra a visão do dentista: um cartão escuro com o paciente na cadeira agora e seus alertas, e a lista dos próximos horários

## Páginas do paciente (sem o menu da equipe)

### `/p/orcamento/:id`

- Cabeçalho azul-escuro com o nome da clínica e do dentista
- Escolha entre a opção A e a B; itens e total; forma de pagamento
- Para "Aprovar e assinar", o paciente digita o nome completo
- Depois aparece a confirmação, e o orçamento muda para Aprovado na tela da equipe

### `/p/agendar`

- Escolher o que precisa (limpeza, primeira consulta, estou com dor, manutenção do aparelho, clareamento)
- Escolher o dentista ou "qualquer dentista", um dos próximos 5 dias úteis e um horário realmente livre na agenda
- Mostrar o resumo e o botão "Pedir este horário", que cria um pedido pendente na Agenda

## Como trabalhar

1. Antes de escrever código, me mostre a estrutura de pastas e o modelo de dados (os tipos TypeScript) e espere eu aprovar.
2. Construa nesta ordem, rodando `npm run dev` e conferindo no navegador ao fim de cada etapa:
   1. Base: layout, navegação, tokens, store com localStorage e dados de exemplo
   2. Agenda
   3. Pacientes e prontuário com odontograma
   4. Orçamentos e página de aprovação do paciente
   5. Financeiro
   6. Agendamento online do paciente
   7. Relatórios
   8. Ajustes para celular e a tela "Seu dia"
3. Ao terminar cada etapa, rode `npm run build` para garantir que não há erros de TypeScript, e me diga o que fazer para testar.
4. No fim, crie um `README.md` em português explicando como instalar, rodar e onde trocar os dados da clínica.
