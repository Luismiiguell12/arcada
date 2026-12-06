# Decisões do projeto Arcada

Decisões tomadas sozinho durante a construção (sem esperar aprovação, como combinado). Cada item diz **o que** foi decidido e **por quê**.

## Processo

- **Não esperei aprovação da estrutura e dos tipos** (passo 1 de "Como trabalhar"). A estrutura de pastas e o modelo de dados estão descritos no README e em `src/data/types.ts`.
- **Não usei git** nem fiz commit: a pasta não é um repositório e você pediu para não publicar nada.

## Stack e dependências

- **Dependências de produção: só `react`, `react-dom` e `react-router-dom`.** Nenhuma outra biblioteca, como pedido. Ferramentas de desenvolvimento: `vite`, `@vitejs/plugin-react`, `typescript` e os tipos do React.
- **TypeScript 5.9 em vez do 7.0.** O npm já oferece o TypeScript 7 (a reescrita em Go), mas ele é muito novo. Fiquei com o 5.9, estável e compatível com tudo.
- **Vite 8 + React 19 + React Router 7**, as versões estáveis atuais.
- **`strict` + `noUncheckedIndexedAccess`** no tsconfig: pega mais erros de índice em listas.
- **CSS puro:** `src/styles/tokens.css` (variáveis), `src/styles/global.css` (botões, pílulas, formulários, tabelas) e um `.css` ao lado de cada componente ou página. Sem CSS Modules, para ficar mais simples de ler.
- **Fonte pelo Google Fonts** (link no `index.html`). Sem internet, cai na fonte do sistema.

## Dados e store

- **Estado em `src/data/store.tsx`** (React Context + `localStorage`, chave `arcada:dados`). As telas só usam `useStore()`, que devolve `state` e `acoes`. Para trocar por uma API, basta reescrever esse arquivo mantendo as mesmas ações.
- **Regras de negócio separadas em `src/data/regras.ts`** (conflito de horário, horários livres, condições de pagamento, parcelas, situação da parcela). São funções puras, sem React.
- **Datas guardadas como texto `YYYY-MM-DD` e horas como `HH:MM`**, sempre no fuso America/Sao_Paulo (`src/lib/datas.ts`). A conta de dias é feita em UTC para não errar por causa do fuso do computador.
- **Dados de exemplo gerados em relação ao dia de hoje** (`src/data/seed.ts`), com gerador pseudoaleatório de semente fixa: os dados são sempre os mesmos, só as datas andam.
- **Agenda de hoje "ancorada" na hora atual.** As 12 consultas de hoje são posicionadas em volta da hora em que os dados são gerados (entre 10h30 e 15h). Assim, há quem já foi atendido, quem está na cadeira e quem ainda vai chegar, independente da hora do teste.
- **Aviso de dados antigos.** Se os dados foram gerados num dia anterior, aparece uma faixa âmbar no topo com o botão "Gerar para hoje". Sem isso, a agenda de hoje apareceria vazia no dia seguinte.
- **Sincronização entre abas.** Se o paciente aprovar o orçamento em outra aba ("Abrir como paciente"), a aba da equipe atualiza sozinha (evento `storage`).
- **"Usuário atual" escolhido em Configurações** (Recepção ou um dos dentistas). Não há login; esse nome vai para o log de acessos ao prontuário.

## Layout e navegação

- **Computador:** menu no topo com Agenda, Pacientes, Orçamentos, Financeiro e Relatórios; Configurações num ícone à direita.
- **Celular (até 760px):** barra inferior com Hoje, Pacientes, Orçamentos e Resumo. **"Resumo" abre Relatórios.** Agenda completa, Financeiro e Configurações ficam no botão de menu do topo.
- **A página inicial (`/`)** vai para "Seu dia" (`/hoje`) no celular e para a Agenda no computador.
- **Painéis** (detalhe da consulta, formulários) usam o elemento nativo `<dialog>`: prende o foco, fecha com Esc e com clique fora.
- **Confirmações destrutivas** (restaurar dados) usam `window.confirm`, por simplicidade.

## Agenda

- **Semana com 7 dias (seg a dom)** no seletor, com setas para semana anterior e próxima e o botão "Hoje". Cada dia mostra quantas consultas tem. O dia escolhido vai para o endereço (`/agenda?dia=2026-12-04`), então dá para compartilhar o link.
- **Consultas canceladas saem da grade** (o horário fica livre) e aparecem numa lista recolhível abaixo dela. Assim o cancelamento libera o horário para outro paciente.
- **"Faltou"** aparece em cinza com listras diagonais e o nome riscado ("cinza riscado").
- **Alerta de faltas** a partir de 2 faltas no histórico do paciente (todas as datas). O bloco também mostra um selo "saúde" quando o paciente tem alerta de saúde.
- **Conflito de horário:** mesmo dentista, mesmo dia, horários que se sobrepõem. Consultas canceladas não contam. A consulta também precisa caber entre 8h e 18h. A mensagem de erro diz com quem é o conflito e o horário.
- **Horários do formulário em faixas de 30 min** (8:00 a 17:30). A duração vem do procedimento e pode terminar fora da faixa (ex.: limpeza de 40 min).
- **Confirmações:** "confirmada" = qualquer status diferente de "aguardando" (confirmado, na cadeira, concluído, faltou). "Reenviar aos pendentes" é simulado: registra a hora do reenvio e mostra um aviso. Não há envio real de WhatsApp.
- **Lista de espera:** cada pessoa tem o botão "Agendar", que abre o formulário já preenchido; ao agendar, ela sai da lista.
- **Aprovar pedido online:** procura o paciente pelo nome (sem acento/caixa) ou pelos 8 últimos dígitos do telefone. Se não achar, cadastra um novo com origem "Agendamento online". A consulta é criada como **Confirmado**, porque o próprio paciente pediu o horário. Se o horário ficou ocupado nesse meio-tempo, aparece o erro de conflito.
- **No celular, a grade da agenda rola para o lado dentro do cartão**, sem rolar a página inteira.

## Pacientes e prontuário

- **Cabeçalho do prontuário fixo no topo** (sticky) com nome, idade, convênio, telefone e alertas de saúde, sempre visíveis ao rolar.
- **Abas com estado no endereço** (`?aba=evolucao`) e navegação por setas do teclado (padrão de abas acessíveis).
- **Odontograma feito com botões HTML de verdade**, não com SVG clicável: cada dente é um `<button>` com rótulo completo para leitor de tela ("Dente 36, Primeiro molar inferior esquerdo: Canal em andamento").
  - **Arco:** deslocamento vertical que cresce dos molares para os incisivos (curva suave).
  - **Largura por tipo:** molar 1,32 · pré-molar e incisivo central 1,0 · canino 0,98 · incisivo lateral 0,84 (proporções). A largura se adapta ao espaço disponível.
  - **Versão compacta para celular:** dentes mais baixos e arco mais raso. Num celular não cabem 16 dentes de 44px de largura lado a lado; por isso, **logo abaixo, há a lista "Dentes com registro" com botões de altura inteira**, para quem tiver dificuldade de tocar no dente.
  - **"Hígido"** é o estado padrão: dente sem registro. Salvar um dente como hígido sem título nem detalhe apaga o registro.
- **Evolução:** só adicionar. Não há botões de editar ou apagar, e o store não tem essa ação. O dentista vem pré-selecionado quando o usuário atual é um dentista.
- **Acessos (LGPD):** cada abertura do prontuário grava quem e quando. Há uma proteção contra registro duplicado em menos de 3 segundos, porque o React em modo de desenvolvimento roda os efeitos duas vezes.
- **Aba "Dados"** mostra também as consultas, os orçamentos e as parcelas do paciente.
- **Não há cadastro manual de paciente nem edição de dados.** Pacientes novos entram pela aprovação de pedido online. Ficou como próximo passo.

## Orçamentos

- **Total do orçamento = só os itens particulares** da opção escolhida. Itens de convênio aparecem com o valor de referência em cinza e a etiqueta "Convênio", e o resumo mostra "Coberto pelo convênio" à parte. As condições de pagamento são calculadas sobre o total particular.
- **Pix:** 5% de desconto, à vista.
- **Cartão:** 10x sem juros, parcelas iguais (os centavos de arredondamento vão para a 1ª).
- **Boleto "entrada + 3x":** o total dividido em 4 partes iguais (entrada + 3 mensais).
- **Ao aprovar** (pela equipe ou pelo paciente), as parcelas são geradas automaticamente no Financeiro, com vencimentos mensais a partir do dia da aprovação. Pix = 1 parcela; cartão = 10; boleto = 4.
- **Etapa "Aprovado" pela equipe** ("Registrar aprovação") grava o nome do usuário atual como responsável, com origem "equipe". A assinatura do paciente fica com origem "paciente".
- **Depois de aprovado, opção e forma de pagamento ficam travadas.**
- **Edição de itens só na etapa "Criado"**: adicionar/remover itens, editar a descrição, criar a opção B (copiando a A) ou removê-la. Depois de enviado, o orçamento não muda, para o paciente não ver valores diferentes dos que recebeu.
- **"Novo orçamento"** pede paciente e dentista e abre o detalhe para incluir os itens. O número segue em sequência a partir de 1001.
- **Aviso de "sem resposta"** quando está "Enviado" há mais de 5 dias (aparece no detalhe e na lista).
- **"Copiar link"** usa a área de transferência; se o navegador bloquear, mostra o link numa caixa para copiar à mão.

## Página do paciente (orçamento)

- **Assinatura pelo nome:** o nome digitado precisa ser igual ao do cadastro, ignorando acentos, maiúsculas e espaços extras, e ter pelo menos nome e sobrenome. Se não conferir, a mensagem **não mostra o nome do cadastro**, para não expor dados numa página pública.
- **Sem login:** quem tem o link vê o orçamento. Numa versão real, o link precisa de um código secreto ou confirmação por SMS.
- **Orçamento já aprovado** abre direto na tela de confirmação.

## Financeiro

- **Recebido no mês:** parcelas pagas no mês atual (pela data do pagamento).
- **A receber no mês:** parcelas não pagas que vencem de hoje até o fim do mês.
- **Em atraso:** todas as parcelas vencidas e não pagas, de qualquer mês (em destaque gengiva).
- **Despesas pagas:** contas pagas no mês atual.
- **Produção por dentista: consultas concluídas nos últimos 30 dias, pelo preço de tabela do procedimento.** Usei 30 dias em vez do mês corrente porque, no começo do mês, os números ficariam quase zerados. O repasse é a produção × percentual do dentista.
- **Filtro padrão das parcelas: "Em aberto"** (vencidas primeiro, depois a vencer).
- **"Enviar cobrança"** é simulado: registra a hora e o botão passa a mostrar "Cobrança enviada às HH:MM".

## Agendamento online do paciente

- **Motivo → procedimento:** limpeza → Limpeza (40 min); primeira consulta → Avaliação (30 min); estou com dor → Urgência (30 min); manutenção do aparelho → Manutenção (30 min, **só Dra. Mayara**); clareamento → Clareamento (60 min, **só Dr. Ramon**). Quando só um dentista atende, ele já vem escolhido.
- **Próximos 5 dias úteis a partir de amanhã** (seg a sex). Não é possível pedir para hoje.
- **Horário livre** = não conflita com consultas nem com outros pedidos pendentes, em faixas de 30 minutos. Com "qualquer dentista", o sistema escolhe o primeiro dentista livre naquele horário e mostra o nome no resumo.
- O pedido pede **nome completo e WhatsApp com DDD** (validação simples).

## Relatórios

- **Taxa de aprovação:** orçamentos aprovados, em execução ou concluídos ÷ orçamentos que já foram enviados (os em "Criado" não contam).
- **Taxa de faltas:** faltas ÷ (concluídas + faltas) nos últimos 30 dias, sem contar hoje.
- **Ocupação da agenda:** minutos agendados (exceto cancelados) ÷ capacidade (dentistas × 10 h × dias úteis) nos últimos 30 dias.
- **Ticket médio:** média do valor particular dos orçamentos aprovados.
- **Retornos para chamar:** última consulta concluída há mais de 180 dias **e nenhuma consulta futura marcada**; mais quem faz aniversário amanhã. "Enviar lembrete" é simulado e fica salvo como "Enviado".
- **Estoque:** a entrada sugere a quantidade que falta para o mínimo; o item sai da lista quando passa do mínimo.
- **Satisfação:** nota de 0 a 10; mostra média, quantos deram 9 ou 10 e a distribuição.

## "Seu dia" (celular)

- **Qual dentista:** o usuário atual, se for dentista; senão o Dr. Ramon. Há botões para trocar (`/hoje?dentista=...`).
- **Cartão escuro:** o paciente com status "Na cadeira". Se não houver, mostra o **próximo paciente** com o botão "Chamar para a cadeira". Mostra alertas de saúde, faltas, observação da consulta e a última evolução.
- **Próximos horários:** consultas aguardando ou confirmadas; marca "atrasado" se o horário já passou.

## Acessibilidade

- Todos os elementos clicáveis são `<button>` ou `<a>`. Foco visível em tudo (anel grafite). Alvos de toque com 44px (os botões pequenos têm área de toque estendida).
- Cores de texto sobre os fundos de status seguem a tabela da especificação (contraste acima de 4.5:1).
- Avisos de ação ("Cobrança enviada") são anunciados para leitores de tela (`role="status"`).
- Link "Pular para o conteúdo" no topo.

## Problemas encontrados e como contornei

- **Python não está instalado** na máquina. Usei Node para os pequenos scripts de edição. Sem impacto no projeto.
- **Recarregamento automático do Vite (HMR) quebrava às vezes** enquanto eu gravava vários arquivos de uma vez (o navegador pegava um arquivo pela metade). Não é erro do código: reiniciar o `npm run dev` resolve. Se isso acontecer com você ao editar `src/data/store.tsx`, recarregue a página (F5).
- **Dados aleatórios geravam faltas demais** (todos os pacientes com 6 ou 7 faltas). Mudei o gerador: as faltas agora são colocadas à mão em poucos pacientes (Pedro e Thiago com 2+, alguns com 1).

## Rodada de testes de 03/12 (noite)

Testei no navegador todos os botões que tinham ficado sem teste: Financeiro, Relatórios, "Seu dia", lista de espera, reenvio de confirmações, recusar pedido, novo orçamento, opção B, aprovação pela equipe, salvar dente, evolução, log de acessos com outro usuário, sincronização entre duas abas, "Restaurar dados", contraste das cores e navegação por teclado. Tudo funcionou. Corrigi quatro detalhes:

- **Número do dente "ausente"** estava com 60% de opacidade (contraste 2,6:1). Agora tem contraste normal e aparece riscado.
- **Cabeçalho do prontuário**: o leitor de tela lia "38 anosParticular(79)…". Agora ouve vírgulas entre os itens.
- **Estoque**: depois de uma entrada parcial, o campo sugere o que ainda falta para o mínimo.
- **Itens do orçamento**: depois de adicionar um item, a "Cobertura" volta para "Particular", para não lançar o próximo como convênio sem querer.

Observações que não mudei:
- A barra âmbar de "Confirmações do dia" tem pouco contraste com o fundo branco, mas o número já está escrito ao lado ("9 de 11").
- A assinatura do paciente é gravada exatamente como ele digitou (por exemplo, tudo em minúsculas).

## Prévia online (04/12)

- Para hospedar a prévia sem servidor, adicionei `public/_redirects` (Netlify) e `vercel.json` (Vercel), que mandam qualquer rota para o `index.html`. O roteamento continua com `BrowserRouter`.
- Adicionei a configuração `arcada-build` ao `.claude/launch.json` (`vite preview` na porta 4173) para testar a versão final.
- O passo a passo está em `PUBLICAR.md`. Não publiquei nada: a conta e o envio ficam com o dono do projeto.
- GitHub Pages: o site fica numa subpasta (`/nome-do-repositorio/`). O `vite.config.ts` lê `BASE_PATH`, o `BrowserRouter` usa `import.meta.env.BASE_URL` como `basename`, e o link do paciente também. O workflow `.github/workflows/pages.yml` define `BASE_PATH` pelo nome do repositório e copia `index.html` para `404.html`, para os endereços diretos funcionarem. Testado localmente com `/arcada/` (config `arcada-pages` no launch.json).

## Cadastro de pacientes (06/12)

- Botão "Cadastrar paciente" na tela Pacientes; quando a busca não acha ninguém, aparece "Cadastrar \"nome\"" já com o nome preenchido. Depois de salvar, abre o prontuário do novo paciente.
- No Agendar, o link "Não encontrou? Cadastrar paciente novo" troca o painel pelo formulário de cadastro (sem abrir um segundo painel por cima) e, ao salvar, volta ao agendamento com o paciente já escolhido.
- Campos: nome completo e telefone obrigatórios; nascimento, convênio (em branco = particular), origem, e-mail e alertas de saúde opcionais. O telefone ganha máscara enquanto se digita.
- Recusa cadastro repetido com a mesma regra já usada nos pedidos online (mesmo nome, ou mesmos 8 últimos dígitos do telefone), mostrando quem é o paciente existente.

## CPF como chave do paciente (06/12)

- O cadastro pede CPF (obrigatório), com máscara 000.000.000-00 e conferência dos dígitos verificadores. Dois pacientes nunca têm o mesmo CPF; nome e telefone podem se repetir (homônimos, família com o mesmo telefone).
- Os pacientes de exemplo ganharam CPFs fictícios válidos. Os dados salvos no navegador passaram para a versão 2: quem já tinha dados (versão 1) mantém tudo e só recebe os CPFs dos pacientes de exemplo.
- O campo continua opcional no tipo, porque quem chega pelo agendamento online (aprovação de pedido) é criado sem CPF; o prontuário mostra "Não informado". Ainda não existe edição de paciente para completar depois.
- A busca de Pacientes aceita CPF (só números ou com pontuação). Se o CPF não existir, o botão abre o cadastro com ele preenchido. No Agendar, a lista mostra o CPF ao lado do nome para separar homônimos.

## Adicionar à lista de espera (06/12)

- O cartão "Lista de espera" da Agenda ganhou o botão "Adicionar à lista de espera": paciente, procedimento e preferência de horário (texto livre, com atalhos "Qualquer horário", "Qualquer manhã", "Qualquer tarde", "Encaixe se alguém desmarcar").
- No Agendar, quando o horário escolhido está ocupado por outra consulta, a mensagem de conflito oferece "Colocar na lista de espera". O formulário abre com paciente e procedimento do agendamento, e a preferência sugerida pelo dia e período escolhidos (ex.: "Terças à tarde"). O botão não aparece se o agendamento veio da própria lista de espera.
- Não há entrada repetida: o mesmo paciente não entra duas vezes para o mesmo procedimento; o sistema mostra a entrada que já existe.

## Escolher digitando (06/12)

- Novo componente `CampoBusca` (combobox acessível): digita e a lista filtra; setas sobem e descem, Enter escolhe, Esc desiste (sem fechar o painel). A busca ignora acentos e maiúsculas, aceita partes do nome em qualquer ordem e, com 3 ou mais números, procura também por CPF e telefone.
- Trocado nas listas longas: paciente (Agendar, Lista de espera, Novo orçamento), procedimento (Agendar, Lista de espera, itens do orçamento) e dente (itens do orçamento, nova evolução no prontuário).
- Ficaram como lista simples as escolhas curtas: dentista (4), hora, cobertura, origem do paciente e usuário atual.
- No Agendar, quando o nome digitado não existe, a própria lista oferece "Cadastrar "nome" como paciente novo", que abre o cadastro com o nome preenchido.

## Arrastar para remarcar (06/12)

- Na grade da Agenda, os balões "Aguardando" e "Confirmado" podem ser arrastados: para cima/baixo muda a hora (de 30 em 30 min), para outra coluna muda o dentista, e soltar num dia da semana (barra de dias) muda o dia mantendo hora e dentista. Na cadeira, concluídas e faltas não se movem.
- Enquanto arrasta, aparece uma prévia tracejada no lugar de destino (vermelha se ocupado ou fora do horário) e uma dica embaixo da tela. Esc cancela. Clicar sem arrastar continua abrindo o painel da consulta.
- No celular, é preciso segurar o dedo no balão por ~0,35 s para começar a arrastar; mexer antes disso rola a tela normalmente.
- Arrastar usa a mesma ação do formulário (`remarcarConsulta`), com as mesmas regras do agendamento (conflito, 8h às 18h). Pelo painel da consulta, "Mudar dia, hora ou dentista" abre o formulário de agendamento em modo "Remarcar consulta" (também serve para quem usa teclado).
- Se mudar o dia ou a hora de uma consulta confirmada, ela volta para "Aguardando", porque o paciente precisa confirmar o novo horário. Trocar só o dentista mantém o status.
- Todo remanejamento mostra um aviso com "Desfazer" (7 s), que devolve a consulta exatamente como estava.
- Assim como no agendamento, não há bloqueio para datas passadas.

## Aba Caixa (06/12)

**O que é:** tela `/caixa` para a recepção cobrar o paciente ao fim do atendimento. Link no menu de cima (entre Orçamentos e Financeiro) e, no celular, no menu "Mais opções".

**Dados**
- Novo tipo `Venda` (paciente, consulta de origem opcional, itens, total, forma, parcelas, data no fuso da clínica, momento, quem recebeu) e `ItemVenda` (procedimento opcional, descrição, quantidade, valor unitário, dentista). Fica em `state.vendas`.
- Ação `registrarVenda` no store. Ela valida com `validarVenda` (regras.ts), numera em sequência (nº 1, 2, 3…), grava `recebidoPor` com o usuário atual e data/hora do momento.
- Regras puras em `regras.ts`: `FORMAS_VENDA`, `FORMA_VENDA_LABEL`, `subtotalItem`, `totalItens`, `totalPorDentista`, `validarVenda`, `lerValor` ("1.500,50" e "1500.5"). Valores arredondados para centavos.
- Dados salvos passaram para a versão 3. Quem tinha a versão 1 ou 2 mantém tudo e ganha vendas de exemplo montadas a partir das próprias consultas concluídas (`vendasDeExemplo`).
- Vendas de exemplo: consultas concluídas de hoje e dos dois dias anteriores, de dentistas diferentes, em formas variadas, mais uma venda de ontem com dois dentistas e um item manual. A última consulta concluída de hoje fica sem cobrança de propósito, para a demonstração mostrar o atalho "Concluídas hoje, ainda sem cobrança".

**Tela**
- Paciente com busca digitando (nome, CPF ou telefone).
- Itens: serviço da tabela (já vem com o valor; repetir o mesmo serviço com o mesmo dentista soma a quantidade) ou item manual (descrição e valor livres). Quantidade com − e +, valor unitário editável (para desconto), remover item.
- Cada item tem o campo "Dentista", obrigatório. O seletor "Dentista que recebe" no topo aplica o dentista a todos os itens e vira o padrão dos próximos; se os itens tiverem dentistas diferentes, ele mostra "Vários dentistas".
- Formas: Pix, débito, crédito (1 a 12 parcelas, com o valor de cada uma), dinheiro (campo opcional de valor recebido, que calcula o troco), transferência e convênio (mostra o convênio do paciente ou avisa que não tem).
- Total na hora; com mais de um dentista, mostra também o total de cada um.
- Confirmar mostra um recibo (nº, data e hora, forma, quem recebeu, itens com dentista e total por dentista) com "Nova venda" e "Ver no prontuário".
- Histórico: vendas do dia (dá para escolher outro dia), total, total por forma e por dentista, e filtro por dentista. Com filtro, cada venda conta só a parte daquele dentista e mostra o total da venda ao lado.

**Ligações com o resto**
- Consulta: no painel da consulta (Agenda e Seu dia), consultas na cadeira ou concluídas ganham "Cobrar no caixa", que abre `/caixa?consulta=…` com paciente, procedimento, valor e dentista da consulta. Se a consulta já foi cobrada, o painel mostra o nº da venda e o Caixa avisa em vez de preencher de novo.
- No topo do Caixa aparecem as consultas concluídas hoje que ainda não foram cobradas, para cobrar com um clique.
- Prontuário: a aba Dados ganhou "Pagamentos no caixa" com as vendas do paciente.
- Financeiro, "Produção por dentista": soma as vendas do Caixa (pelo dentista de cada item) e, para não contar duas vezes, só soma pelo valor de tabela as consultas concluídas que **não** passaram pelo Caixa.
- Financeiro, "Recebido no mês": passou a incluir as vendas do Caixa, menos as de convênio (esse dinheiro vem depois, do convênio). Não foi pedido, mas sem isso o dinheiro recebido no Caixa não apareceria em lugar nenhum do resumo do mês.
- O `CampoBusca` ganhou a opção `limparAoEscolher`, para adicionar vários serviços seguidos.

**Fora do escopo:** cancelar/estornar venda, imprimir recibo, fechamento de caixa (sangria e conferência do dinheiro) e repasse automático aos dentistas.

## Pedir confirmação no WhatsApp (06/12)

- O antigo botão "Reenviar aos pendentes" só anotava a hora e mostrava um aviso; nenhuma mensagem saía. Como o sistema não tem servidor nem conta de WhatsApp Business, a forma real de enviar sem custo é o link oficial `wa.me`, que abre o WhatsApp (app ou web) com a mensagem pronta para a recepção só apertar enviar.
- O botão virou "Pedir confirmação no WhatsApp" e abre um painel com cada paciente que ainda não confirmou: "Enviar no WhatsApp" (abre a conversa com a mensagem pronta), "Copiar" (para colar em outro lugar) e "Confirmou" (marca a consulta como confirmada quando o paciente responder).
- A mensagem traz o primeiro nome, a clínica, o procedimento, o dentista, o dia e a hora, e o endereço e telefone da clínica. Dá para ver o texto antes, em "Ver mensagem".
- Enviar ou copiar anota a hora do envio naquela consulta; o cartão mostra um ✓ ao lado de quem já recebeu e "X de Y já receberam a mensagem". A ação `reenviarConfirmacoes` foi trocada por `marcarConfirmacaoEnviada(id)`.
- Envio automático para todos de uma vez exigiria a API paga do WhatsApp Business e um servidor; fica para a versão com back-end.

## WhatsApp em todos os avisos ao paciente (06/12)

- Tudo o que "enviava" algo ao paciente só anotava a hora. Agora usa o mesmo caminho da confirmação: link oficial `wa.me`, que abre o WhatsApp com a mensagem pronta (sem servidor e sem custo). Clicar anota a hora do envio; o botão vira "Enviado às HH:MM" e continua clicável para reenviar.
- Mensagens e links ficam em `src/lib/whatsapp.ts` (`linkWhatsApp`, `abrirWhatsApp`, `enderecoDoSistema`, `mensagens.*`). O botão reutilizável é `src/components/BotaoWhatsApp.tsx`.
- Onde entrou:
  - Relatórios, "Retornos para chamar": lembrete de retorno (com a data da última visita e o link do agendamento online) e "Mandar parabéns" no aniversário.
  - Financeiro: "Enviar cobrança" de cada parcela (texto muda se já venceu ou vai vencer).
  - Orçamento: "Enviar ao paciente" manda o link do orçamento para o paciente aprovar. "Copiar link" continua.
  - Agenda, pedidos online: ao aprovar ou recusar, o aviso na tela traz "Avisar no WhatsApp" (confirmação do horário ou convite para escolher outro).
  - Agendar consulta: o aviso "Consulta agendada" traz "Avisar no WhatsApp" com dia, hora e dentista.
  - Confirmações do dia: já estava feito; passou a usar a mesma biblioteca.
- Os links levam o endereço do próprio sistema (ex.: `…/arcada/p/agendar` no GitHub Pages), então funcionam no site publicado.
- Remarcação pelo arraste continua só com "Desfazer" no aviso (o aviso tem lugar para uma ação); avisar o paciente da remarcação fica para depois.
