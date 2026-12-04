# Resumo da noite: Arcada

## O que foi feito

O sistema inteiro da especificação, nas 8 etapas, na ordem pedida:

1. **Base:** layout com menu no topo (computador) e barra inferior de 4 abas (celular), tokens de cor e fonte, store em React Context com `localStorage`, dados de exemplo gerados em relação a hoje e o botão "Restaurar dados de exemplo".
2. **Agenda:** semana, uma coluna por dentista, faixas de 30 min das 8h às 18h, cores por status, linha rosa da hora atual, alerta de faltas, painel com os botões de status, formulário com checagem de conflito, confirmações do dia, lista de espera e pedidos online (aprovar/recusar).
3. **Pacientes e prontuário:** busca por nome, cabeçalho fixo com alertas, abas Odontograma / Evolução / Dados / Acessos. Odontograma em arco com 32 dentes FDI, largura por tipo, 5 estados, detalhe e formulário por dente, versão compacta no celular.
4. **Orçamentos:** lista com filtro por etapa, detalhe com opção A/B, itens com dentista por item e convênio/particular, Pix -5% / cartão 10x / boleto entrada + 3x, etapas com botão de avançar, aviso de mais de 5 dias sem resposta, "Copiar link" e "Abrir como paciente". Página do paciente com assinatura pelo nome completo.
5. **Financeiro:** 4 números do mês (em atraso em destaque), parcelas com "Registrar pagamento" e "Enviar cobrança", produção por dentista com repasse e contas a pagar.
6. **Agendamento online do paciente:** motivo → dentista ou "qualquer dentista" → próximos 5 dias úteis → horários realmente livres → resumo → "Pedir este horário" (cai como pedido pendente na Agenda).
7. **Relatórios:** taxa de aprovação, taxa de faltas, ocupação, ticket médio, origem dos pacientes, retornos para chamar (180+ dias e aniversário amanhã), estoque abaixo do mínimo com entrada e nota média de satisfação.
8. **Celular e "Seu dia":** cartão escuro com o paciente na cadeira e seus alertas, próximos horários; revisão de todas as telas em 375px de largura.

**Extras que não estavam na especificação:** criar orçamento e editar itens enquanto está em "Criado"; parcelas geradas automaticamente quando um orçamento é aprovado; sincronização entre abas; aviso quando os dados de exemplo são de outro dia.

## Verificação feita

- `npm run build` sem erros ao fim de cada etapa e uma última vez no final (TypeScript `strict`).
- `npm run dev` rodando: abri as 22 rotas (todas as telas, cada aba do prontuário, os 6 orçamentos, as páginas do paciente e uma rota inexistente). Todas renderizaram sem erro no console e sem erro no servidor.
- Testei no navegador: mudar status de consulta, erro de conflito de horário, aprovar pedido online (cria o paciente novo), selecionar e editar dente, aprovação pelo paciente (nome errado → erro; nome certo → aprovado e 10 parcelas geradas), pedir horário online, adicionar item com outro dentista e avançar etapa.
- Celular (375px): nenhuma tela tem rolagem horizontal da página.

## Como testar cada tela

Rode `npm install` (só da primeira vez) e `npm run dev`. Depois abra <http://localhost:5173>.

| Tela | O que testar |
|---|---|
| **Agenda** (`/agenda`) | Clique num bloco → painel com alertas e botões de status. Clique em "Agendar consulta", escolha Dr. Ramon no horário em que a Luiza está na cadeira → erro de conflito. Em "Pedidos online", clique em "Aprovar" no Marcos → consulta criada no próximo dia útil às 16h30 e paciente cadastrado. "Reenviar aos pendentes" → aviso. Na lista de espera, "Agendar". |
| **Pacientes** (`/pacientes`) | Digite "jos" na busca. Abra **Maria José Santos** ou **Antônio Carlos Andrade** (os 2 com odontograma preenchido). |
| **Prontuário** | Clique no dente 36 → detalhe → mude o estado e salve. Aba **Evolução**: adicione um registro (não há como editar nem apagar). Aba **Acessos**: cada abertura do prontuário aparece ali. Troque o "usuário atual" em Configurações e abra de novo. |
| **Orçamentos** (`/orcamentos`) | O nº 1002 (Luiza) mostra o aviso de 6 dias sem resposta. Alterne Opção A/B e veja o total mudar. Clique em "Abrir como paciente" → na aba nova, escolha uma opção e assine com **Luiza Fontes Barreto** → volte à aba da equipe: o orçamento aparece como Aprovado e as parcelas surgem no Financeiro. O nº 1001 está em "Criado": dá para adicionar e remover itens. |
| **Financeiro** (`/financeiro`) | "Registrar pagamento" numa parcela vencida → o valor "Em atraso" cai e o "Recebido" sobe. "Enviar cobrança" → o botão muda. "Marcar como paga" numa conta. |
| **Relatórios** (`/relatorios`) | "Enviar lembrete" → vira "Enviado". "Registrar entrada" no estoque → o item sai da lista quando passa do mínimo. |
| **Agendar online** (`/p/agendar`) | Escolha "Limpeza" → "Qualquer dentista" → um dia → um horário → nome e WhatsApp → "Pedir este horário". Volte à Agenda: o pedido aparece em "Pedidos online". |
| **Seu dia** (`/hoje`) | Abra no celular, ou no computador com a janela estreita (F12 → modo celular). Troque de dentista nos botões do topo. "Concluir" e "Chamar para a cadeira". |
| **Configurações** | "Restaurar dados de exemplo" volta tudo ao estado inicial. |

> Os horários de hoje são posicionados em volta da hora em que os dados foram gerados. Se abrir num dia diferente, use o botão **"Gerar para hoje"** da faixa amarela no topo.

## O que ficou faltando ou simplificado

- **Cadastro e edição de pacientes** pela equipe (hoje só entram por pedido online aprovado).
- **Envios reais** (WhatsApp, e-mail, cobrança, lembrete): todos são simulados, só registram a hora.
- **Login e permissões**: o "usuário atual" é escolhido num seletor em Configurações.
- **Página do paciente sem proteção**: qualquer pessoa com o link vê o orçamento.
- **Não dá para remarcar ou arrastar consultas** na agenda; para mudar, cancele e agende de novo.
- **Odontograma por dente inteiro**, sem faces (oclusal, mesial etc.).
- **Edição de dentistas, procedimentos e dados da clínica** só pelo arquivo `src/data/seed.ts`.
- **Sem testes automatizados**: a especificação não permitia outras dependências (como Vitest) sem perguntar antes.
- **Fonte pelo Google Fonts**: sem internet, cai na fonte do sistema.

## Próximos passos sugeridos

1. **Backend e banco de dados** (por exemplo, Supabase ou uma API Node + Postgres), reescrevendo só `src/data/store.tsx`.
2. **Login da equipe** com perfis (recepção, dentista, administrador). O log de acessos passa a usar o usuário real.
3. **Link seguro para o paciente** (token na URL e validade) e assinatura com confirmação por SMS ou WhatsApp.
4. **Integração com WhatsApp** (confirmações, cobranças e lembretes de retorno).
5. **Cadastro completo de pacientes** (CPF, endereço, anamnese) e edição de dados.
6. **Odontograma por face** e histórico de mudanças por dente.
7. **Remarcar arrastando** blocos na agenda e bloqueio de horários (almoço, folgas).
8. **Testes automatizados** das regras em `src/data/regras.ts` (com Vitest), se você aprovar a dependência.
9. **Hospedagem** (Vercel ou Netlify) para mostrar à clínica pelo celular.
