# Implementation Plan: CRUD de Usuários

**Branch**: `002-user-crud` | **Date**: 2026-11-21 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/002-user-crud/spec.md`

## Summary

Implementar cadastro público, login em tela própria, acesso ao perfil, consulta e edição do próprio
perfil, além de consulta, edição administrativa e desativação lógica por operadores autorizados. A
solução seguirá o FSD existente, ampliará o gateway de usuários do JSON Server e evoluirá a sessão
simulada para apontar para o usuário autenticado e bloquear contas desativadas.

A credencial será aceita e validada no cadastro e no login. Para permitir o fluxo local sem expor
segredos no JSON Server, seu vínculo será mantido apenas em um armazenamento de credenciais
simuladas no navegador, com escopo explícito de demonstração; não haverá autenticação de produção,
hash confiável, cookie, JWT ou recuperação de credencial. O ambiente exibirá essa limitação.

## Technical Context

**Language/Version**: JavaScript ES2023 com React 19 e Node.js `>=20.19`

**Primary Dependencies**: React, React DOM, React Router DOM 7.18.6, Vite 8.3.6, JSON Server
0.17.4, Vitest 5.1.1, React Testing Library, user-event, MSW, jest-axe e oxlint

**Storage**: `mocks/db.json`, copiado para `mocks/db.runtime.json` e servido pelo JSON Server
local em `http://localhost:3001`

**Testing**: Vitest para testes unitários, de contrato, integração e desempenho; React Testing
Library + user-event para UI; MSW para respostas de rede; jest-axe e fluxos de teclado para
acessibilidade; `npm run validate` como quality gate

**Target Platform**: SPA em navegadores modernos, com foco nas duas versões mais recentes de
Chrome, Edge, Firefox e Safari; ambiente local Node.js 20+

**Project Type**: Aplicação web SPA front-end em projeto único, organizada por Feature-Sliced
Design e integrada a serviços locais simulados

**Performance Goals**: Consultas e buscas de usuários devem exibir o conjunto correto de resultados
em até 3 segundos, medidos do envio explícito da busca até a apresentação da lista ou do estado
vazio, para pelo menos 95% das tentativas. Pelo menos 95% das operações locais válidas de cadastro,
atualização e desativação devem exibir feedback em até 3 segundos após a resposta do gateway, sem
bloquear a interface; carregamento e envio devem expor estado de progresso. Falhas de comunicação
devem preservar os dados válidos e oferecer nova tentativa. A busca deve ser parcial,
case-insensitive e ignorar espaços nas extremidades.

**Constraints**: Seguir FSD; manter chamadas de dados em `shared/api`; não persistir credenciais no
JSON Server, em logs, analytics, mensagens ou histórico existente; a feature não cria auditoria;
usar whitelist de campos por ator; manter
username e e-mail únicos inclusive em contas desativadas; usar desativação lógica para preservar
conteúdo sem metadados do perfil; não exigir confirmação de e-mail; invalidar sessões associadas
após desativação; separar as telas `/register`, `/login` e `/profile`; reutilizar tokens, padrões
visuais e componentes definidos em `src/styles/tokens.css`, `src/styles/base.css` e
`src/styles/components.css`; credencial transitória entre 8 e 128 caracteres com confirmação
idêntica, reset simulado somente por operador e somente para contas ativas; tornar credenciais de
contas desativadas inutilizáveis; rejeitar conflitos concorrentes sem alterações parciais; gerar
`updatedAt` exclusivamente no gateway; permitir operação por teclado, foco visível, mensagens
acessíveis e respostas genéricas quando a informação puder revelar outra conta.

**Scale/Scope**: MVP local para o beta existente, com até aproximadamente 5.000 usuários ativos
por mês; sem paginação ou importação em massa nesta etapa. O JSON Server não fornece autorização
de produção, portanto as regras de ator serão protegidas no domínio/UI e cobertas por testes, com
a limitação documentada. Disponibilidade formal, limitação de abuso, auditoria de segurança e
observabilidade operacional ficam fora do escopo desta feature; o tratamento de falhas de
comunicação e os estados de recuperação permanecem dentro do escopo.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Pre-Phase 0 Gate Evaluation

| Gate (Constitution) | Status | Evidence |
|---|---|---|
| I. Arquitetura FSD | PASS | Entidade `user`, features de cadastro/perfil/gestão, widgets de listagem e pages separadas; regras não ficarão em páginas |
| II. Stack Tecnológica Obrigatória | PASS | React + JavaScript + Vite existentes; JSON Server continua sendo o mock local |
| III. Qualidade e Cobertura | PASS | Testes de schema, permissões, gateway, fluxos de cadastro/perfil/gestão e acessibilidade; `npm run validate` |
| IV. Acessibilidade | PASS | Formulários com labels e erros associados, diálogo de desativação com foco, teclado, live regions e jest-axe |
| V. Integração resiliente | PASS | Gateway JSON Server dedicado reutiliza erros tipados, estados de loading, retry e respostas de conflito |

Nenhuma violação constitucional bloqueia o início da pesquisa. A ausência de autenticação real é
uma limitação já delimitada pela especificação e será documentada, não apresentada como segurança
de produção.

### Post-Phase 1 Re-check

| Gate (Constitution) | Status | Evidence after design |
|---|---|---|
| I. Arquitetura FSD | PASS | Modelo/permissões em `entities/user`, casos de uso em `features`, composição em `pages/widgets` e transporte em `shared/api` |
| II. Stack Tecnológica Obrigatória | PASS | Design usa React, JavaScript, Vite e JSON Server sem dependências de stack novas |
| III. Qualidade e Cobertura | PASS | `quickstart.md` define unit, contract, integration, login, reset simulado, conflitos, a11y, lint e cobertura mínima |
| IV. Acessibilidade | PASS | Contrato e quickstart exigem teclado, foco, labels, erros associados, live regions, telas separadas e confirmação acessível |
| V. Integração resiliente | PASS | `contracts/users-contract.md` define erros, conflitos concorrentes, retry, optimistic check e preservação dos dados relacionados |

## Project Structure

### Documentation (this feature)

```text
specs/002-user-crud/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── users-contract.md
└── tasks.md              # Phase 2, gerado por /speckit.tasks
```

### Source Code (repository root)

```text
src/
├── app/
│   └── routes/
│       ├── paths.js
│       └── router.jsx
├── pages/
│   ├── register-page/
│   │   └── ui/register-page.jsx
│   ├── login-page/
│   │   └── ui/login-page.jsx
│   ├── profile-page/
│   │   └── ui/profile-page.jsx
│   └── user-management-page/
│       └── ui/user-management-page.jsx
├── widgets/
│   ├── profile-editor/
│   │   └── ui/profile-editor.jsx
│   ├── user-list/
│   │   └── ui/user-list.jsx
│   ├── user-search/
│   │   └── ui/user-search.jsx
│   └── user-details/
│       └── ui/user-details.jsx
├── features/
│   ├── register-user/
│   │   ├── model/register-user.js
│   │   └── ui/register-user-form.jsx
│   ├── login-user/
│   │   ├── model/login-user.js
│   │   └── ui/login-user-form.jsx
│   ├── update-own-profile/
│   │   ├── model/update-own-profile.js
│   │   └── ui/profile-editor.jsx
│   ├── manage-users/
│   │   ├── model/manage-users.js
│   │   └── ui/user-management-actions.jsx
│   └── deactivate-user/
│       ├── model/deactivate-user.js
│       └── ui/deactivate-user-dialog.jsx
├── entities/
│   └── user/
│       ├── model/
│       │   ├── user.schema.js
│       │   ├── user-status.js
│       │   ├── user-role.js
│       │   └── user-permissions.js
│       └── ui/
│           ├── user-avatar.jsx
│           └── user-status-badge.jsx
└── shared/
    ├── api/json-server/
    │   └── resources.js
    └── lib/
        ├── auth-session.js
        └── simulated-credentials.js

mocks/
└── db.json

tests/
├── unit/
│   ├── user-schema.test.js
│   ├── user-permissions.test.js
│   ├── register-user.test.js
│   ├── update-own-profile.test.js
│   ├── deactivate-user.test.js
│   └── auth-session.test.js
├── integration/
│   ├── public-registration.integration.test.jsx
│   ├── login.integration.test.jsx
│   ├── profile-edit.integration.test.jsx
│   ├── user-management.integration.test.jsx
│   ├── user-permissions.integration.test.jsx
│   └── user-deactivation.integration.test.jsx
├── contract/
│   └── users.contract.test.js
└── performance/
    └── user-management.performance.test.js
```

**Structure Decision**: Projeto web único com FSD, reutilizando a entidade `user` e o gateway
JSON Server já existentes. Cadastro, login, perfil e gestão são features/páginas separadas porque
possuem objetivos e permissões diferentes; páginas apenas compõem essas features. As rotas serão
`/register`, `/login`, `/profile`, `/admin/users` e `/admin/users/:userId`. A consistência visual
será obtida reutilizando tokens, componentes e padrões de mensagens já presentes no site.

## Complexity Tracking

Nenhuma violação constitucional ou dependência nova foi identificada. A sessão simulada e a
ausência de autorização no JSON Server são limitações explícitas do ambiente local, não uma
justificativa para introduzir um backend de autenticação nesta feature.
