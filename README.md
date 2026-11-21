# Avaliador de Filmes

Aplicação React + Vite para buscar mídias na OMDb, salvar no catálogo pessoal,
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
VITE_TEST_USER_ID=u_1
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
| `npm run dev:full` | Mesmo comportamento de `npm run dev` |
| `npm run dev:ui` | Sobe somente o Vite, exigindo a API já em execução |
| `npm run mocks` | Sobe somente o JSON Server |
| `npm run mocks:reset` | Restaura `mocks/db.runtime.json` sem subir processos |

A porta `3001` precisa estar livre. Se estiver em uso, encerre o processo antes
de executar o comando.

## Sessão simulada

O padrão é autenticado como `u_1` (Usuário Teste). Para alternar para visitante
no console do navegador:

```js
// entrar como visitante
localStorage.setItem('avaliador.auth-session.mode', 'visitor')
location.reload()

// voltar ao modo autenticado
localStorage.removeItem('avaliador.auth-session.mode')
location.reload()
```

## Testes e quality gates

```bash
npm run lint
npm test
npm run test:coverage
npm run test:a11y
npm run validate
```

## Solução de problemas

### "Não foi possível carregar o usuário da sessão simulada"

Essa mensagem aparece quando a sessão simulada não consegue consultar
`GET /users/u_1` na API local.

1. Confirme que o ambiente completo está rodando com `npm run dev`.
2. Abra `http://localhost:3001/users/u_1` no navegador; deve retornar o JSON do
   usuário.
3. Se necessário, restaure o banco com `npm run mocks:reset` e suba novamente.
4. Confira `VITE_API_BASE_URL` e `VITE_TEST_USER_ID` em `.env.local`.
