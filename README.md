# CineDeck

A plataforma CineDeck é uma aplicação React + Vite para buscar mídias na OMDb, salvar no catálogo pessoal,
avaliar, resenhar e ler resenhas públicas. A persistência local é feita com
JSON Server sobre os seeds de `mocks/db.json`.

## Pré-requisitos

- Node.js `>= 20.19`
- npm
- Chave da OMDb (gratuita em <https://www.omdbapi.com/apikey.aspx>)

## Configuração

```bash
npm install
```

Copie `.env.example` para `.env.local` e preencha a chave da OMDb:

```env
VITE_OMDB_API_KEY=sua-chave
VITE_OMDB_BASE_URL=https://www.omdbapi.com/
VITE_API_BASE_URL=http://localhost:3001
```

O arquivo `.env.local` não deve ser versionado.

## Ambiente local

O fluxo recomendado sobe a API local e o Vite juntos:

```bash
npm run dev
```

O script restaura `mocks/db.runtime.json` a partir de `mocks/db.json`, inicia o
JSON Server em `http://localhost:3001` e o Vite em `http://localhost:5173`.

| Comando | Efeito |
|---|---|
| `npm run dev` | Sobe JSON Server + Vite (fluxo completo) |
| `npm run dev:ui` | Sobe somente o Vite, exigindo a API já em execução |
| `npm run mocks` | Sobe somente o JSON Server |
| `npm run mocks:reset` | Restaura `mocks/db.runtime.json` sem subir processos |

A porta `3001` precisa estar livre. Se estiver em uso, encerre o processo antes
de executar o comando.

## Navegação

A interface usa um shell fixo com busca rápida (`Ctrl+K`), botão `+ Log` para
registro rápido e abas inferiores no mobile.

| Rota | Conteúdo |
|---|---|
| `/` | Feed social, destaques da comunidade, “Assistindo agora” e ranking |
| `/explore` | Busca OMDb e descoberta por gênero |
| `/lists` | Listas populares da comunidade |
| `/register` | Cadastro público |
| `/login` | Login por identificador ou e-mail |
| `/profile` | Perfil com métricas, catálogo salvo e dashboard de status |
| `/catalog` | Catálogo pessoal em grid com alteração de status e remoção |
| `/media/:mediaId` | Detalhes com hero, ficha técnica, avaliações e resenhas |
| `/public/media/:mediaId` | Página pública somente leitura |
| `/admin/users` | Gestão de usuários para operadores |

Feed, explorar e listas usam dados demonstrativos de
`src/shared/data/demo-content.js`. Perfil, catálogo, avaliações, resenhas e
usuários persistem no JSON Server; o perfil carrega as mídias salvas do catálogo
do usuário autenticado.

## Autenticação local

A sessão inicia como visitante. Para acessar o perfil:

1. Cadastre uma conta em `/register`; ou
2. Use uma conta seed em `/login`:
    - `cinefilo@example.com` / `credencial123`
    - `operador@example.com` / `operador123`

As credenciais não ficam no recurso `users`: são armazenadas separadamente no
recurso `authCredentials` como `credentialDigest`. Esse mecanismo é apenas uma
simulação local e não representa autenticação segura de produção.

## Testes e quality gates

```bash
npm run lint
npm test
npm run test:coverage
npm run test:a11y
npm run validate
```

## Solução de problemas

### "Não foi possível carregar o usuário da sessão"

Essa mensagem aparece quando a sessão autenticada não consegue consultar o
usuário atual na API local.

1. Confirme que o ambiente completo está rodando com `npm run dev`.
2. Abra `http://localhost:3001/users/u_1` no navegador; deve retornar o JSON do
   usuário.
3. Se necessário, restaure o banco com `npm run mocks:reset` e suba novamente.
4. Confira `VITE_API_BASE_URL` em `.env.local`.

## Projeto e integrantes
O tema do projeto é criar uma plataforma de avaliação e resenha de filmes e séries no mesmo estilo do Letterboxd e MyAnimeList.

Gleison Freitas, Leandro Almeida, Gustavo Henrique, Lucas Quevedo, Sabrina Silva, Giovana Branquinho 

## Framework utilizado
Utilizamos o Spec Kit pela facilidade de instalação e execução, tendo todos os passos bem definidos, o que facilita o uso.

## Como rodar
`npm run dev`

`npm ///`

## Onde estão os artefatos
Caminhos: 
C:\Users\gleis\Desktop\avaliador-de-filmes\specs\001-catalog-rate-review

Leandro: ficou responsável pela primeira fase do plano, focada na estrutura inicial do projeto. 

Gleison: ficou responsável pela segunda fase do plano, focada em implementar as rotas de API e as configurações do JSON Server.

Gustavo: ficou responsável pela fase três, focada no CRUD do catálogo.

Quevedo: ficou responsável pela fase quatro do plano, focada em implementar a feature de avaliação das mídias.

Sabrina: ficou responsável pela quinta fase do plano, focada em implementar a feature de resenha das mídias.

Giovana: ficou responsável pela implementação da sexta fase do plano, focada em implementar a parte de acessibilidade e testes do projeto.

## Reflexão
- Que decisão o agente teria tomado sozinho e a spec evitou?
Com a utilização do `/speckit.checklist`, nós fomos capazes de identificar diversos gaps não só no contexto da plataforma, mas também no plano gerado, principalmente nos fluxos de algumas features, como o CRUD de usuários e o uso da API do OMDb.

- Que inconsistência a validação encontrou? Estava na spec ou no código?
Durante a validação, foi identificada uma inconsistência no tratamento das credenciais: o código estava correto ao armazenar o `credentialDigest` no recurso `authCredentials` do JSON Server, porém a spec definia incorretamente que as credenciais deveriam permanecer apenas no navegador. Portanto, o erro estava na spec, que não refletia a implementação correta do projeto e precisava ser atualizada para documentar o armazenamento separado das credenciais no JSON Server.


- Como o framework ajudou (ou atrapalhou) a coordenação do grupo?
Como as skills do Spec Kit já vêm em um fluxo muito bem definido de desenvolvimento, isso tornou bem fácil a execução e a coordenação — ainda mais pela skill `/speckit.task` separar todas as tarefas em fases e entre as que podem ser desenvolvidas em paralelo e as que não podem. Isso permitiu uma separação clara das tarefas entre o grupo, com cada um em uma fase, e uma aplicação clara das sequências das tasks.

Porém, nós também sentimos que o Spec Kit deixa o desenvolvimento meio travado e burocrático, tendo sempre que seguir o fluxo correto.

- O que fariam diferente com outro framework?
Pelo que eu pude ler referente aos outros frameworks, alguns deles permitem um fluxo mais fluido de desenvolvimento e aplicação, porém a gestão das tarefas que o Spec Kit fornece me parece melhor, ainda mais na hora de dividir entre o grupo. Então, por mais que os outros tenham um fluxo mais livre, permitindo um desenvolvimento mais contínuo, acredito que a gestão seria bem mais complicada.

## Link Repositorio

https://github.com/avaliador-de-filmes/avaliador-de-filmes.git