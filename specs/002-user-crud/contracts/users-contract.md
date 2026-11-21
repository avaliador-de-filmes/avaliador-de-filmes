# Contract — Users Local API

## Base URL

- `http://localhost:3001`

## Observação de autorização

O JSON Server não autentica nem autoriza chamadas diretas. Os atores e regras abaixo são o
contrato da camada de domínio/UI local e devem ser protegidos por um backend real antes de uso em
produção.

## Regras gerais

- Conteúdo em JSON (`Content-Type: application/json`).
- `id` é string única na coleção `users`.
- `createdAt` e `updatedAt` são strings ISO-8601.
- `username` e `email` são únicos sem diferenciar maiúsculas/minúsculas, inclusive em contas
  `disabled`; em conflito concorrente, a segunda operação é rejeitada e os dados confirmados
  anteriormente são preservados.
- Valores de `username` e `email` são trimados e canonicalizados em minúsculas para comparação,
  busca e login.
- Nenhum endpoint retorna ou recebe a credencial ou seu digest transitório; esses valores também
  não aparecem em logs, analytics, mensagens, listagens ou histórico de alterações.
- `updatedAt` é gerado pelo gateway e não é aceito como valor autoritativo do formulário.
- “Delete” da feature é `PATCH` com `status: "disabled"`; não há `DELETE /users/:id`.
- Conta `disabled` não pode autenticar; após desativação concluída, a sessão local associada passa
  a `visitor` e qualquer vínculo local de credencial torna-se inutilizável.
- Para usuários comuns, mensagens de login, autorização negada, conta inexistente e conta
  desativada não distinguem se outra conta existe, está ativa ou está desativada. Conflitos de
  cadastro e edição podem identificar somente o campo duplicado.

## `GET /users`

Consulta administrativa utilizada somente pelo ator `operator`.

- Visitante e ator `user`: `403 Forbidden` com mensagem genérica; a resposta não confirma a
  existência, quantidade ou status de qualquer usuário.

### Query

- `q` — termo opcional, trimado, aplicado por correspondência parcial e sem diferenciar maiúsculas/
  minúsculas em `username`, `displayName` ou `email`.
- Sem `q`, retorna a coleção para a listagem administrativa local.

### `200 OK`

```json
[
  {
    "id": "u_1",
    "username": "cinefilo",
    "displayName": "Usuário Teste",
    "email": "teste@example.com",
    "avatarUrl": null,
    "bio": "Apaixonado por cinema.",
    "status": "active",
    "role": "user",
    "createdAt": "2026-11-18T12:00:00.000Z",
    "updatedAt": "2026-11-18T12:00:00.000Z"
  }
]
```

Usuários comuns não devem executar essa consulta administrativa; podem consultar somente o próprio
registro por meio da sessão.

## `GET /users/{id}`

Consulta um usuário para sessão, perfil próprio ou detalhe administrativo.

- `200 OK`: para `operator`, retorna o usuário sem credencial; para `user`, retorna somente o
  próprio nome, identificador, e-mail, avatar e bio, sem papel, status, timestamps ou dados de
  outra conta.
- `404 Not Found`: usuário inexistente, somente quando a consulta é autorizada ao ator.
- Para o ator `user`, somente o próprio `id` é consultável; outro `id` retorna `403 Forbidden` com
  mensagem genérica, sem indicar se o `id` existe.
- Para o ator `operator`, qualquer `id` existente pode ser consultado.
- Conta `disabled` deve ser tratada como não autenticável pela camada de sessão, mesmo que o
  registro seja retornado para consulta administrativa.

## `POST /users`

Único fluxo de criação de conta, acionado pelo cadastro público.

### Request

```json
{
  "username": "novo-cinefilo",
  "displayName": "Novo Cinéfilo",
  "email": "novo@example.com",
  "avatarUrl": null,
  "bio": null
}
```

A credencial e sua confirmação são validadas antes, mas nunca entram neste payload. O vínculo
necessário ao login simulado fica fora do contrato `users`.

### Responses

- `201 Created`: retorna usuário com `status: "active"`, `role: "user"` e timestamps.
- `409 Conflict`: username ou e-mail já usado, inclusive por conta desativada, ou conflito
  concorrente; nenhuma alteração parcial é aplicada. Para cadastro público, `details.field` pode
  identificar somente `username` ou `email`.
- `422 Unprocessable Entity`: campos ausentes ou inválidos.
- `500/NETWORK_ERROR`: falha recuperável; a UI mantém os dados válidos para nova tentativa.

## `PATCH /users/{id}`

Atualização parcial com payload construído por whitelist.

### Usuário autenticado — próprio perfil

```json
{
  "displayName": "Nome atualizado",
  "avatarUrl": "https://example.com/avatar.png",
  "bio": "Nova bio."
}
```

Não pode incluir `username`, `email`, `status`, `role` ou credencial.

### Operador — gestão administrativa

```json
{
  "username": "cinefilo-atualizado",
  "displayName": "Usuário Atualizado",
  "email": "atualizado@example.com",
  "avatarUrl": null,
  "bio": "Bio revisada."
}
```

O operador pode alterar somente `username`, `displayName`, `email`, `avatarUrl` e `bio` nessa
operação. `role`, `updatedAt` e credencial ficam fora do payload. A mudança de `status` ocorre
somente pela operação semântica de desativação abaixo; não existe reativação nesta feature. O
gateway atualiza `updatedAt` e usa `expectedUpdatedAt` internamente para detectar edição concorrente.

### Responses

- `200 OK`: retorna o usuário atualizado sem credencial.
- `400/422`: payload inválido; nenhuma alteração parcial é aplicada.
- `403 Forbidden`: ator não possui permissão, tentativa de editar outro usuário ou auto-desativar;
  a mensagem é genérica para não revelar dados de terceiros.
- `404 Not Found`: usuário inexistente.
- `409 Conflict`: username ou e-mail duplicado, reservado por uma operação concorrente, ou versão
  desatualizada; o registro confirmado anteriormente permanece intacto.
- `500/NETWORK_ERROR`: falha recuperável com opção de nova tentativa.

## Desativação lógica

O gateway deve expor uma operação semântica `deactivate(id, expectedUpdatedAt)` que usa
`expectedUpdatedAt` como pré-condição interna de controle otimista. Esse valor é fornecido ao
gateway pela camada de domínio e não faz parte do payload HTTP público.

```http
PATCH /users/{id}
```

```json
{
  "status": "disabled"
}
```

A UI exige confirmação explícita. O gateway revalida `expectedUpdatedAt`, a identidade do operador
e a existência de outro operador antes de enviar o PATCH; uma falha retorna `409 Conflict` sem
alteração parcial. O gateway gera `updatedAt` no registro persistido, e esse campo nunca é enviado
como valor autoritativo pelo formulário. A operação bloqueia a própria conta e o último operador,
preserva as relações com catálogo/avaliações/resenhas, exibe a autoria como “Usuário desativado”
sem link, identificador, e-mail, avatar ou bio e invalida a sessão local associada após sucesso.

## Credencial simulada — operação local

Não existe endpoint HTTP para credenciais. O armazenamento simulado local deve expor uma operação
de domínio para o ator `operator` substituir a credencial de um usuário:

- entrada: `userId`, nova credencial e confirmação;
- regra: 8–128 caracteres, confirmação idêntica;
- escopo: somente conta ativa;
- efeito: invalida o vínculo anterior e substitui o vínculo local sem alterar `users`;
- ator `user`: `403 Forbidden`;
- conta `disabled`: vínculo inutilizável e login rejeitado;
- valor da credencial ou digest: nunca aparece em respostas, payloads, logs, analytics, mensagens,
  listagens ou histórico de alterações.

## Error contract

```json
{
  "code": "CONFLICT",
  "message": "Este e-mail já está em uso.",
  "details": {
    "field": "email"
  }
}
```

Códigos esperados: `VALIDATION_ERROR`, `CONFLICT`, `UNAUTHORIZED`, `NOT_FOUND`,
`NETWORK_ERROR` e `SERVER_ERROR`, compatíveis com `JsonServerClientError`.

Regras de divulgação:

- `CONFLICT` em cadastro ou edição pode incluir `details.field` somente para `username` ou
  `email`; não inclui o identificador, status, papel ou outros dados da conta conflitante.
- `UNAUTHORIZED` e `403 Forbidden` usam mensagem genérica para visitantes e usuários comuns e não
  confirmam a existência ou o status de outra conta.
- `NOT_FOUND` é retornado somente quando o ator já tem autorização para consultar o recurso; para
  consultas não autorizadas, usa-se a resposta genérica de autorização.
- Falhas de rede preservam os dados válidos necessários à nova tentativa, sem persistir credenciais
  em payloads, logs ou mensagens.
