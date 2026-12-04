# Como colocar a prévia do Arcada no ar

O site não tem banco de dados nem servidor: é só um conjunto de arquivos estáticos
(a pasta `dist`). Os dados ficam guardados no navegador de cada visitante, então cada
pessoa que abrir o link vê os dados de exemplo e pode clicar em tudo à vontade,
sem afetar o que os outros veem.

## 1. Gerar a versão final

No PowerShell, dentro da pasta do projeto:

    npm run build

Isso cria (ou atualiza) a pasta `dist`. Repita esse passo sempre que mudar algo no código.

## 2. Publicar no Netlify (o jeito mais simples, grátis)

1. Acesse https://app.netlify.com/drop e entre (ou crie uma conta grátis).
2. Arraste a pasta `dist` inteira para a área indicada na página.
3. Em alguns segundos aparece um link do tipo `https://nome-aleatorio.netlify.app`.
4. Em "Site configuration" > "Change site name" dá para trocar o nome,
   por exemplo `arcada-demo.netlify.app`.

Para atualizar depois: rode `npm run build` de novo, abra o site no painel do Netlify,
vá em "Deploys" e arraste a nova pasta `dist`.

O arquivo `dist/_redirects` (já incluído) faz os links diretos funcionarem,
como `/agenda` ou a página do paciente.

## Alternativa: Vercel

O projeto também já tem `vercel.json`. Em https://vercel.com, importe a pasta
(ou o repositório, se você subir para o GitHub): ele detecta Vite sozinho.

## Dicas para a demonstração

- Se algum cliente bagunçar os dados, é só ir em Configurações > "Restaurar dados de exemplo".
- A agenda de hoje é gerada em volta do horário em que a pessoa abre o site,
  então a demonstração sempre parece "ao vivo".
- Nenhum dado digitado sai do navegador de quem está testando.
