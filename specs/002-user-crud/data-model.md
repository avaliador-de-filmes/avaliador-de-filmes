# Data Model — CRUD de Usuários

## Visão Geral

O modelo adiciona ciclo de vida, identidade de contato e permissões mínimas ao usuário existente,
sem persistir credenciais. A desativação preserva as relações com catálogo, avaliações e resenhas.

## Entidades

### 1) User

| Campo | Tipo | Obrigatório | Regras |
|---|---|---|---|
| id | string | Sim | Identificador único gerado para a coleção |
| username | string | Sim | 3–30 caracteres, trim, único sem diferenciar maiúsculas/minúsculas |
| displayName | string | Sim | 1–60 caracteres |
| email | string | Sim | Formato válido, normalizado para comparação, único sem diferenciar maiúsculas/minúsculas |
| avatarUrl | string \| null | Não | URL válida quando informada |
| bio | string \| null | Não | Texto trimado, até 280 caracteres |
| status | enum(`active`,`disabled`) | Sim | Novos usuários começam como `active` |
| role | enum(`user`,`operator`) | Sim | Usuários públicos começam como `user`; operadores vêm do seed/configuração |
| createdAt | string (ISO-8601) | Sim | Data de criação |
| updatedAt | string (ISO-8601) | Sim | Data da última alteração |

**Nota de segurança**: não existe campo persistido para senha, hash ou credencial no recurso
`users`. O valor digitado no cadastro é usado somente para produzir a representação local simulada
necessária ao login; essa representação não aparece em respostas, payloads do recurso `users`,
logs, analytics, mensagens, listagens ou histórico de alterações e não representa autenticação de
produção.

### 2) SimulatedSession

Estado local de sessão, não persistido no recurso `users`:

| Campo | Tipo | Regras |
|---|---|---|
| mode | enum(`authenticated`,`visitor`) | Define se há sessão simulada |
| userId | string \| null | Deve apontar para um usuário existente e `active` quando autenticado |

A sessão é uma simulação de ambiente local; `userId` armazenado no navegador não prova identidade.

### 3) SimulatedCredential

Armazenamento local de demonstração, separado do recurso `users`:

| Campo | Tipo | Regras |
|---|---|---|
| userId | string | Deve apontar para um `User.id` |
| credentialDigest | string | Representação local não confiável; nunca enviada ao JSON Server, respostas, logs, analytics ou UI |

Esse registro existe somente para permitir a sequência cadastro → login → perfil no ambiente local.
Não deve ser interpretado como armazenamento seguro de credenciais. É criado para conta ativa,
substituído por reset autorizado e torna-se inutilizável quando a conta é desativada; reativação não
faz parte desta feature.

### 4) Conteúdo do usuário

Entidades existentes relacionadas por `userId`:

- `CatalogItem.userId` → `User.id`
- `Rating.userId` → `User.id`
- `Review.userId` → `User.id`

Quando um usuário é desativado, essas entidades não são removidas. A autoria pública passa a ser
“Usuário desativado”, sem link para o perfil, identificador, e-mail, avatar ou bio, e sem novas
alterações feitas pela conta.

## Atores e permissões

| Ator | Consultar | Criar | Atualizar | Desativar |
|---|---|---|---|---|
| Visitante | Conteúdo público | Própria conta via `/register` | Não | Não |
| Usuário autenticado | Próprio perfil | Não | `displayName`, `avatarUrl`, `bio` do próprio perfil | Não |
| Operador autorizado | Qualquer usuário e busca administrativa | Não | Dados administrativos permitidos de qualquer usuário | Qualquer usuário, exceto si próprio e último operador |

O operador não possui fluxo de criação administrativa; a única criação de conta é o cadastro público.
O operador pode substituir a credencial simulada, mas esse valor não pertence à entidade `User`.

## Validações

- Campos obrigatórios: `username`, `displayName`, `email` e credencial transitória do formulário.
- `username`: 3–30 caracteres após trim.
- `displayName`: 1–60 caracteres após trim.
- `email`: formato válido, normalizado para comparação.
- Credencial transitória: 8–128 caracteres e confirmação idêntica; sem exigência de símbolos.
- `avatarUrl`: URL válida ou `null`.
- `bio`: no máximo 280 caracteres após trim.
- `status` e `role`: somente valores enumerados.
- `username` e `email`: únicos entre usuários ativos e desativados.
- `username` e `email`: valores trimados e canonicalizados em minúsculas para comparação, busca e
  login.
- `updatedAt`: gerado pelo gateway; nunca é aceito como valor fornecido pelo formulário.
- Usuário comum nunca pode enviar `username`, `email`, `status`, `role` ou credencial no payload de
  edição própria.
- Reset de credencial simulada: somente operador para conta ativa, 8–128 caracteres e confirmação
  idêntica; o vínculo anterior é invalidado e contas desativadas não podem autenticar.
- Nenhuma alteração parcial deve ser aplicada quando a validação falhar.
- Conflitos de cadastro e edição identificam somente o campo duplicado; falhas de login, autorização
  negada, conta inexistente e conta desativada usam mensagens indistinguíveis para usuários comuns.
- Credencial, digest e valor transitório nunca aparecem em respostas, payloads, logs, analytics,
  mensagens, listagens ou histórico de alterações.

## Transições de estado

### `User.status`

- Estado inicial: `active`.
- `active` → `disabled`: operador confirma a desativação.
- `disabled` → `active`: fora do escopo desta feature.
- Conta `disabled` não pode iniciar sessão nem executar ações autenticadas.
- Ao concluir `active` → `disabled`, qualquer sessão associada é invalidada e passa a `visitor`;
  o vínculo de credencial local torna-se inutilizável.
- Não é permitido desativar a própria conta nem o último operador.

### `SimulatedSession`

- `visitor` → `visitor`: cadastro público válido cria a conta e encaminha para `/login`, sem
  autenticar automaticamente.
- `visitor` → `authenticated`: login válido associa o novo `userId` à sessão simulada.
- `authenticated` → `visitor`: saída/alternância da sessão simulada existente.
- `authenticated` → `visitor`: consulta encontra conta desativada ou inexistente.
- `authenticated` → `visitor`: sessão expira ou uma operação retorna autorização inválida; a
  operação pendente é rejeitada, credenciais/tokens/papel/status e dados de outra conta são
  descartados, e somente valores não sensíveis já digitados em campos de formulário podem ser
  preservados para nova tentativa.

### Concorrência e atomicidade

- Cadastro ou edição que perca a reserva de `username` ou `email` retorna `CONFLICT` identificando
  apenas o campo duplicado e não altera dados.
- Edição baseada em versão desatualizada retorna `CONFLICT` e preserva o registro confirmado.
- A desativação revalida o estado atual, a própria identidade do operador e a existência de outro
  operador antes de persistir; falha nessa revalidação não aplica alteração parcial.

## Relacionamentos

- `User 1:N CatalogItem`
- `User 1:N Rating`
- `User 1:N Review`
- `SimulatedSession N:1 User` enquanto autenticada
