# Quickstart — CRUD de Usuários

## Pré-requisitos

- Node.js `>=20.19`.
- Dependências instaladas com `npm install`.
- Execução a partir da raiz do repositório.

## Subir o ambiente local

```powershell
npm run dev:full
```

O comando restaura `mocks/db.runtime.json`, inicia o JSON Server em `http://localhost:3001` e
inicia o Vite. A sessão é simulada e não deve receber uma credencial real.

## Cenários manuais de aceitação

### 1. Cadastro público, login e perfil

1. Acesse `/register` como visitante.
2. Preencha nome, identificador, e-mail, credencial e confirmação.
3. Envie o formulário.
4. Confirme a mensagem de sucesso e o encaminhamento para a tela de login, sem sessão autenticada
   automática.
5. Na tela de login, informe o identificador ou e-mail e a mesma credencial.
6. Confirme o acesso à tela de perfil após o login válido.
7. Tente repetir o mesmo identificador ou e-mail e confirme a mensagem de conflito sem criação
   duplicada.
8. Tente uma credencial inválida e confirme que nenhuma sessão é criada.
9. Tente acessar uma conta desativada e confirme que a mensagem não revela se a conta existe ou
   qual é o seu status.

### 2. Edição do próprio perfil

1. Com a sessão simulada autenticada, acesse `/profile`.
2. Edite apenas nome, avatar e bio.
3. Salve e confirme a atualização após recarregar.
4. Confirme que campos de e-mail, identificador, status, papel e credencial não estão disponíveis
   para edição própria.

### 3. Gestão por operador

1. Use a fixture de operador definida em `mocks/db.json`.
2. Acesse `/admin/users`.
3. Consulte e filtre por nome, identificador ou e-mail.
4. Edite dados permitidos de uma conta e confirme `updatedAt`.
5. Desative uma conta confirmando o diálogo.
6. Verifique que a conta não inicia nova sessão, que qualquer sessão existente é invalidada, que o
   conteúdo histórico aparece como “Usuário desativado” sem link, identificador, e-mail, avatar ou
   bio do perfil, e que catálogo, avaliações e resenhas continuam preservados.
7. Confirme que o operador não pode desativar a si próprio nem o último operador.
8. Substitua a credencial simulada de uma conta e confirme que o usuário pode utilizá-la no login,
   sem que o valor apareça no recurso `users`, respostas, logs ou mensagens. Confirme também que o
   reset de conta desativada é rejeitado.

### 4. Acessibilidade

1. Execute cadastro, edição e desativação usando apenas teclado.
2. Confirme foco visível, labels associados, erros ligados aos campos, live region para sucesso/
   erro e foco preso/retornado no diálogo de desativação.
3. Execute os testes automatizados de acessibilidade e confirme ausência de violações críticas ou
   sérias nos fluxos de cadastro, login, edição própria, gestão, busca e desativação.

## Validação automatizada

```powershell
npm run lint
npm run test -- tests/unit
npm run test -- tests/contract
npm run test -- tests/integration
npm run test:coverage
npm run test:a11y
npm run validate
```

Os testes devem cobrir cadastro válido/inválido, limites de campos, duplicidade, permissões,
mensagens que não revelem outras contas, whitelist de payload, conta desativada, invalidação de
sessão, preservação de conteúdo, conflitos de versão, falhas de rede, retry e acessibilidade. A
cobertura deve manter pelo menos 80% de linhas e 70% de branches.

## Referências

- Modelo e transições: [data-model.md](./data-model.md)
- Contrato de usuários: [contracts/users-contract.md](./contracts/users-contract.md)
- Requisitos: [spec.md](./spec.md)
