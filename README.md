# Arcada

Sistema web de gestão para clínicas odontológicas, em português do Brasil. Esta é uma **demonstração** preparada para a clínica **Odonto Sempre+** (Lagarto/SE).

Não há banco de dados nem servidor: tudo roda no seu computador com `npm run dev`. Os dados ficam salvos no próprio navegador (`localStorage`).

## O que precisa estar instalado

- **Node.js 20.19 ou mais novo** (foi testado com o Node 24). Para conferir, rode no PowerShell:

```powershell
node -v
```

## Como instalar e rodar

Abra o PowerShell **dentro desta pasta** e rode:

```powershell
npm install
```

```powershell
npm run dev
```

Depois abra no navegador: <http://localhost:5173>

Para gerar a versão final (pasta `dist/`) e conferir se não há erros de TypeScript:

```powershell
npm run build
```

Para ver a versão final rodando localmente:

```powershell
npm run preview
```

## Telas

| Endereço | Tela |
|---|---|
| `/agenda` | Agenda da semana por dentista, confirmações, lista de espera e pedidos online |
| `/hoje` | "Seu dia": visão do dentista no celular |
| `/pacientes` | Lista de pacientes com busca |
| `/pacientes/:id` | Prontuário: odontograma, evolução, dados e log de acessos (LGPD) |
| `/orcamentos` e `/orcamentos/:id` | Orçamentos com opções A/B, etapas e condições de pagamento |
| `/financeiro` | Números do mês, parcelas, produção por dentista e contas a pagar |
| `/relatorios` | Indicadores, origem dos pacientes, retornos, estoque e satisfação |
| `/configuracoes` | Dados da clínica, usuário atual e "Restaurar dados de exemplo" |
| `/p/orcamento/:id` | Página do **paciente** para aprovar e assinar o orçamento |
| `/p/agendar` | Página do **paciente** para pedir um horário |

No computador, o menu fica no topo. No celular (até 760px de largura), aparece a barra inferior com **Hoje, Pacientes, Orçamentos e Resumo**; o resto fica no botão de menu do topo.

## Onde trocar os dados da clínica

Tudo está em **`src/data/seed.ts`**:

- `CLINICA`: nome, cidade, UF, endereço e telefone
- `DENTISTAS`: nome, especialidade, cadeira e percentual de repasse (`0.5` = 50%)
- `PROCEDIMENTOS`: nome, duração em minutos e preço
- Dentro de `gerarDadosExemplo()`: pacientes, consultas, orçamentos, parcelas, contas, estoque, lista de espera e pedidos online

Depois de editar, abra **Configurações** e clique em **"Restaurar dados de exemplo"**, porque o navegador guarda os dados antigos até você restaurar.

Os dados de exemplo são gerados **em relação à data de hoje**. Se você abrir o sistema num dia diferente do dia em que os dados foram gerados, aparece uma faixa amarela no topo com o botão **"Gerar para hoje"**.

## Como o código está organizado

```
src/
  data/                 camada de dados (a única que sabe onde os dados ficam)
    types.ts            modelo de dados (tipos TypeScript)
    seed.ts             dados de exemplo da clínica
    regras.ts           regras de negócio puras (conflito de horário, pagamentos, parcelas...)
    store.tsx           estado em React Context + localStorage, com todas as ações
  lib/                  datas no fuso America/Sao_Paulo, moeda BRL, hooks utilitários
  styles/
    tokens.css          cores, raios, espaços e fonte (identidade visual)
    global.css          botões, pílulas, formulários, tabelas
  components/           layout, ícones SVG, painel lateral, odontograma, agenda, orçamento
  pages/                uma página por tela (cada uma com seu .css)
    paciente/           páginas públicas do paciente (sem o menu da equipe)
```

### Para trocar por uma API real no futuro

As telas só usam `useStore()`, que devolve `state` (os dados) e `acoes` (as operações). Para usar um servidor, reescreva `src/data/store.tsx` mantendo os mesmos nomes de ações. As regras de `regras.ts` podem ir para o servidor sem mudança.

## Stack

- Vite + React 19 + TypeScript (modo `strict`)
- `react-router-dom` para as rotas
- CSS puro com variáveis (sem Tailwind e sem biblioteca de componentes)
- Fonte Schibsted Grotesk (Google Fonts), com números tabulares
