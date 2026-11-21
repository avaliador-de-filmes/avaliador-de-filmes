# AGENTS.md

## Stack e entrypoints (fonte real)
- React 19 + Vite 8, JavaScript (sem TypeScript).
- Node obrigatório: `>=20.19` (`package.json`).
- Entrada da aplicação: `src/main.jsx` → `src/app/index.jsx` → `src/app/routes/router.jsx`.
- Rotas e paths centralizados em `src/app/routes/paths.js` (ao criar rota, atualize `paths.js` e `router.jsx`).

## Comandos que evitam erro comum
- Instalação: `npm install`
- Ambiente completo (recomendado): `npm run dev`
  - Reseta `mocks/db.runtime.json` a partir de `mocks/db.json`
  - Sobe JSON Server + Vite
  - Falha se a porta `3001` estiver em uso
- Só UI: `npm run dev:ui` (exige API mock já rodando)
- Só API mock: `npm run mocks`
- Reset de dados mock sem subir processos: `npm run mocks:reset`
- Lint: `npm run lint` (usa **oxlint**, não ESLint)

## Banco mock e dados (importante)
- Fonte canônica de dados locais: `mocks/db.json`.
- `mocks/db.runtime.json` é arquivo de execução (resetado no `npm run dev` e ignorado no Git).  
  **Não use `db.runtime.json` como fonte de verdade.**
- `VITE_API_BASE_URL` padrão: `http://localhost:3001`.

## Arquitetura prática (FSD no código atual)
- `entities/` e `features/`: regras de domínio e casos de uso.
- `pages/`: composição de tela/fluxo.
- `widgets/`: blocos de UI reutilizáveis.
- `shared/api/json-server/*`: gateway de persistência local.
- `shared/api/omdb/*`: adapter da OMDb.

## Sessão/autenticação
- Sessão depende de `GET /users/:id` no JSON Server.
- A sessão inicia como visitante e é autenticada no login.
- Chaves de sessão no `localStorage`:
  - `avaliador.auth-session.mode`
  - `avaliador.auth-session.user-id`
- Credenciais **não** ficam no recurso `/users`; ficam no recurso `authCredentials` no JSON Server.
- Rota admin (`/admin/users`) exige `role: operator` (seed inclui `u_op_1`).

## Dados de demo vs dados persistidos
- Feed/Explore/Listas usam dados de `src/shared/data/demo-content.js`.
- Perfil, catálogo, avaliações, resenhas e usuários usam JSON Server
  (`jsonServerResources`); o perfil agrega o catálogo e as avaliações do usuário autenticado.
- Fallback da OMDb usa catálogo demo em `src/shared/data/omdb-media.js` quando a API externa falha.

## Padrão visual da plataforma
As telas novas e alterações de UI devem seguir o design visual abaixo. A referência
visual está implementada em `src/styles/tokens.css`, `src/styles/base.css`,
`src/styles/components.css` e `src/styles/pages.css`.

### Paleta 60-30-10
- **60% — grafite profundo estrutural**
  - `--bg-primary: #0F1014`
  - `--text-primary: #F3F4F6`
- **30% — superfícies e hierarquia**
  - `--bg-surface: #181A20`
  - `--bg-elevated: #22252E`
  - `--border-subtle: #2D313D`
  - `--text-secondary: #9CA3AF`
- **10% — ações, foco e semântica**
  - `--accent-primary: #BB2649`
  - `--accent-hover: #D63358`
  - `--accent-muted: rgba(187, 38, 73, 0.16)`
  - Estados de lista: Assistindo `#3B82F6`, Concluído `#10B981`,
    Pausado `#F59E0B`, Dropado `#EF4444`, Planejado `#6B7280`.
- Use sempre os tokens CSS existentes; não introduza cores ad hoc nas telas.
- Não use preto puro `#000000` como fundo principal nem tons azuis/verdes
  genéricos como destaque de interação.

### Tipografia
- Títulos de obras e cabeçalhos: `Outfit` ou `Plus Jakarta Sans`,
  via `--font-display`.
- Interface, metadados e resenhas: `Inter`, via `--font-body`.
- Preserve legibilidade, hierarquia editorial e `tabular-nums` para notas,
  contadores e episódios.

### Layout global
- Top navbar fixa: 64px de altura, glassmorphism com `backdrop-filter: blur(12px)`
  e fundo baseado em `--bg-primary` em até 85% de opacidade.
- Desktop: organizar a Home em duas colunas, aproximadamente 70% de conteúdo
  principal e 30% de sidebar.
- Mobile: substituir a navbar superior por Bottom Tab Bar com quatro ícones e um
  CTA central `+` em `--accent-primary`.
- Priorizar pôsteres limpos, escaneabilidade rápida e dados compactos no padrão
  híbrido Letterboxd/MAL.

### Padrões por área
- **Home / Feed**
  - carrossel horizontal de pôsteres na proporção 2:3 e bordas de 8px;
  - cards de resenha em `--bg-surface`, com pôster pequeno à esquerda;
  - avatar, ação, nota/destaque, status e spoiler blur antes do corpo;
  - rodapé compacto com curtir, comentários e tags;
  - sidebar para "Assistindo Agora", progresso e ranking/listas populares.
- **Detalhes da obra**
  - backdrop em largura total com gradiente vertical para `--bg-primary`;
  - composição assimétrica: identidade/ações 25%, conteúdo/críticas 50% e
    contexto social 25%;
  - pôster sobreposto ao hero, CTA principal em `--accent-primary`, ficha técnica,
    distribuição de notas, elenco, abas de resenhas e atividade dos amigos.
- **Perfil**
  - capa, avatar, bio, links e métricas rápidas;
  - grid de mídias salvas no catálogo, sem conteúdo demo para contas novas;
  - dashboard de status segmentado com as cores semânticas e dados persistidos.

### Interações e estados
- Em pôsteres focados, usar elevação visual: `transform: scale(1.03)` e borda
  iluminada em `--accent-primary`.
- Estados de hover devem usar `--accent-hover` ou elevação em `--bg-elevated`,
  com transições coerentes com `--transition`.
- Usar o modal de Log Rápido para data, nota, rewatch, resenha e spoiler.
- Manter estados de foco, desabilitado, carregamento, vazio e erro visualmente
  consistentes com os tokens e acessíveis por teclado.
- Manter limites de toque e navegação responsiva; não quebrar layouts entre
  desktop e mobile.

## Testes e gates
- Setup global do Vitest: `tests/setupTests.js` (jsdom + MSW).
- Suites:
  - `npm run test:unit`
  - `npm run test:contract`
  - `npm run test:integration`
  - `npm run test:performance`
  - `npm run test:a11y`
  - `npm run test:coverage` (thresholds: linhas 80%, branches 70%)
- Gate completo oficial: `npm run validate`  
  (ordem: lint → unit → contract → integration → performance → a11y → coverage).
- Teste único: `npm run test -- tests/integration/login.integration.test.jsx`

## Armadilha de UI que quebra teste
- `tests/a11y/user-flows.a11y.test.jsx` verifica tokens/estilos em arquivo:
  - `src/styles/tokens.css`
  - `src/styles/base.css`
  - `src/styles/components.css`
- Se refatorar CSS base, ajuste esse teste junto.
