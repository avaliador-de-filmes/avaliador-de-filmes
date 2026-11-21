# Phase 0 Research — CRUD de Usuários

## 1) Arquitetura Feature-Sliced Design

- **Decision**: Reutilizar a entidade `src/entities/user`, colocar regras de autorização e
  validação nela, separar os casos de uso em `features/register-user`, `features/update-own-profile`,
  `features/manage-users` e `features/deactivate-user`, e compor telas em `pages`/`widgets`.
- **Rationale**: O projeto já usa FSD e a diferença entre visitante, usuário autenticado e operador
  é uma fronteira de domínio importante. Uma feature genérica de CRUD misturaria permissões e
  aumentaria o risco de enviar campos administrativos pelo formulário de perfil.
- **Alternatives considered**:
  - Concentrar tudo em `profile-page`: rejeitado porque a gestão administrativa tem busca,
    listagem e autorização próprias.
  - Criar uma camada global `services/`: rejeitado porque duplicaria `shared/api` e conflitaria
    com a organização existente.

## 2) Credencial, cadastro e login no ambiente local

- **Decision**: Validar a credencial e sua confirmação no cadastro, criar a conta sem enviar segredo
  ao JSON Server, encaminhar para uma tela de login separada e comparar a credencial por meio de um
  armazenamento de credenciais simuladas no navegador. Depois de uma comparação válida, associar a
  sessão ao `userId` e encaminhar para `/profile`. A credencial terá entre 8 e 128 caracteres,
  confirmação idêntica e nenhuma exigência de símbolos. Operadores poderão substituir a credencial
  simulada de contas ativas pelo mesmo fluxo de validação, sem que o valor entre no recurso
  `users`; contas desativadas tornam qualquer vínculo local inutilizável. Não haverá hash confiável,
  cookie, JWT ou recuperação de credencial nesta etapa.
- **Rationale**: O JSON Server é acessível diretamente pelo navegador e não oferece proteção para
  segredo. Guardar a credencial no recurso `users` seria um vazamento imediato; mantê-la fora do
  contrato de dados limita o dano e permite validar o fluxo pedido de cadastro → login → perfil.
  O plano deve rotular a solução como simulação local, não como autenticação segura.
- **Alternatives considered**:
  - Persistir senha em texto puro: rejeitado por risco crítico.
  - Persistir senha ou hash no JSON Server: rejeitado porque o armazenamento e o cliente continuam
    expostos e o contrato público passaria a conter material sensível.
  - Remover o login: rejeitado porque diverge do fluxo explicitamente solicitado.
  - Persistir reset de credencial no usuário: rejeitado porque mistura segredo com dados públicos;
    o reset fica restrito ao armazenamento simulado local.

## 3) Sessão simulada e autorização por ator

- **Decision**: Evoluir `auth-session.js` para armazenar `mode` e `userId`, recarregar o usuário
  cadastrado, recusar status `disabled`, invalidar a sessão associada após desativação, expor uma
  verificação de operador e separar a sessão da credencial simulada. Centralizar regras em funções
  puras de permissão; construir payloads por whitelist e respostas genéricas para não revelar contas
  de terceiros.
- **Rationale**: A sessão atual sempre carrega `VITE_TEST_USER_ID`/`u_1` e só diferencia visitante
  de autenticado. Sem um `userId` configurável, o cadastro pareceria bem-sucedido mas manteria a
  sessão do usuário seed. A autorização precisa existir além de botões e rotas escondidas.
- **Alternatives considered**:
  - Confiar somente em rota ou botão oculto: rejeitado porque não protege casos de uso nem testes.
  - Implementar autenticação real: fora do escopo da spec e incompatível com o mock local atual.

## 4) Modelo de conta e desativação

- **Decision**: Adicionar `email`, `bio`, `status`, `role` e `updatedAt` ao usuário; usar
  `status: active | disabled`; representar “delete” como `PATCH` de desativação. `role` será
  `user | operator` e não será administrável nesta feature.
- **Rationale**: A spec exige unicidade de e-mail/identificador, proteção do último operador e
  preservação de catálogo, avaliações e resenhas. Desativação lógica preserva as relações e
  bloqueia novas ações sem apagar histórico.
- **Alternatives considered**:
  - `DELETE /users/:id`: rejeitado porque removeria a referência histórica e não atende SC-005.
  - Permitir reativação nesta etapa: rejeitado para manter o escopo mínimo; pode ser futura feature.

## 5) Unicidade, busca e gateway JSON Server

- **Decision**: Expandir `createUsersGateway` com listagem, busca, criação, atualização e
  desativação. Comparar username e e-mail de forma case-insensitive contra usuários ativos e
  desativados, canonicalizando trim/lowercase para criar, atualizar, buscar e autenticar.
  A busca `q` será parcial e case-insensitive em username, displayName e email.
- **Rationale**: O gateway existente já centraliza o acesso ao JSON Server e o client já normaliza
  `VALIDATION_ERROR`, `CONFLICT`, `UNAUTHORIZED`, `NOT_FOUND` e falhas de rede. O JSON Server não
  garante unicidade transacional; a limitação será documentada e coberta por testes.
- **Alternatives considered**:
  - Chamadas HTTP diretas nos componentes: rejeitado por violar FSD e dificultar testes.
  - Unicidade somente no formulário: rejeitado porque regras de domínio devem ser reutilizáveis.

### Concorrência e consistência

- **Decision**: Serializar mutações de usuários dentro do gateway local por uma fila de escrita.
  Criação e atualização repetem a verificação de unicidade dentro da seção serializada; atualizações
  e desativação recebem `expectedUpdatedAt` como pré-condição interna do gateway e retornam conflito
  quando o valor não corresponde; esse campo não entra no payload HTTP público.
  `updatedAt` nunca é aceito como valor autoritativo do formulário. A mesma revalidação protege
  contra auto-desativação e desativação concorrente do último operador.
- **Rationale**: O JSON Server não oferece unicidade transacional. A fila torna a garantia válida
  para as operações da aplicação e o controle otimista detecta edição concorrente; chamadas diretas
  ao JSON Server continuam fora da garantia de produção e isso fica documentado.
- **Alternatives considered**:
  - Aceitar a última gravação: rejeitado porque perde dados silenciosamente.
  - Prometer atomicidade sem mecanismo: rejeitado porque não é implementável com o mock atual.

## 6) Testes e acessibilidade

- **Decision**: Adicionar testes unitários de schema/permissões/casos de uso, contrato do gateway,
  integrações de cadastro/perfil/gestão/desativação, mensagens de privacidade e a11y/teclado para
  os fluxos críticos.
- **Rationale**: A constituição exige testes proporcionais, cobertura mínima de 80% de linhas e
  70% de branches, além de WCAG 2.1 AA. O projeto já possui Vitest, Testing Library, MSW,
  jest-axe e helpers de foco/live region.
- **Alternatives considered**:
  - Somente testes unitários: rejeitado porque não valida rotas, estados de rede e permissões na UI.
  - Somente teste manual de acessibilidade: rejeitado porque não detecta regressões.

## 7) Separação visual das telas

- **Decision**: Criar páginas distintas para `/register` e `/login`, com links explícitos entre elas,
  e reutilizar os tokens e padrões definidos em `src/styles/tokens.css`, `src/styles/base.css` e
  `src/styles/components.css`, além de componentes, hierarquia, feedback e padrões de acessibilidade
  já usados pelo site. O login válido encaminha para `/profile`.
- **Rationale**: Cadastro e login têm objetivos, mensagens e estados de erro diferentes. Separá-los
  reduz confusão e atende à decisão do usuário sem criar uma nova linguagem visual.
- **Alternatives considered**:
  - Formulário único com alternância interna: rejeitado porque mistura dois objetivos e dificulta
    o tratamento dos estados de erro.
  - Nova identidade visual para autenticação: rejeitada porque quebra a proposta existente do site.

## 8) Metas técnicas e escala

- **Decision**: Usar como alvo a meta da spec de até 3 segundos para consultas em pelo menos 95%
  das tentativas, feedback de mutações em até 3 segundos após a resposta do gateway e o baseline do
  projeto de beta com aproximadamente 5.000 usuários ativos/mês.
- **Rationale**: É suficiente para orientar a busca local sem introduzir paginação, importação em
  massa ou infraestrutura adicional fora do MVP.
- **Alternatives considered**:
  - Escala enterprise: prematura para JSON Server local.
  - Nenhuma meta: dificultaria validar SC-002.

## Limitações explícitas

- JSON Server não implementa autorização de produção; chamadas diretas podem contornar regras do
  cliente.
- A credencial de login é uma simulação local e não representa autenticação de produção.
- Não haverá confirmação de e-mail, rate limiting, auditoria real ou recuperação de senha.
- A fila de mutação protege operações pelo gateway da aplicação; chamadas diretas concorrentes ao
  JSON Server não possuem autorização nem atomicidade de produção.
