# Feature Specification: CRUD de Usuários

**Feature Branch**: `002-user-crud`

**Created**: 2026-11-21

**Status**: Draft

**Input**: User description: "Adicione o crud de usuario na plataforma, creat, read, update, delete"

## Clarifications

### Session 2026-11-21

- Q: Quem deve poder executar o CRUD de usuários na plataforma? → A: Operadores gerenciam todos; usuários editam o próprio perfil.
- Q: Quais dados o usuário comum deve poder editar no próprio perfil? → A: Usuário edita nome, avatar e bio; operador edita identidade, e-mail, credencial e status.
- Q: Como um novo usuário deve receber acesso inicial à conta criada pelo operador? → A: O usuário cria a própria conta pela tela de cadastro, sem convite ou credencial definida pelo operador.
- Q: Além do cadastro público, operadores autorizados também devem poder criar contas diretamente na área administrativa? → A: Não, somente o usuário cria a própria conta.
- Q: O novo usuário deve confirmar o e-mail antes de poder acessar a conta? → A: Não, a confirmação de e-mail não é necessária; o acesso ocorre após login válido.
- Q: Qual deve ser o fluxo de entrada de um novo usuário? → A: Cadastro em tela própria, login em tela própria e, depois do login, tela de perfil.
- Q: Qual linguagem visual deve ser usada nas telas de cadastro e login? → A: A proposta e o design já adotados pelo site.
- Q: Quais regras devem ser aplicadas à credencial usada no cadastro e no login? → A: 8–128 caracteres, confirmação obrigatória, sem exigência de símbolos.
- Q: Quais dados devem ser visíveis para o operador e para o próprio usuário? → A: Operador vê nome, identificador, e-mail, papel, status e datas; usuário vê nome, identificador, e-mail, avatar e bio próprios; credencial nunca aparece.
- Q: Como deve ser identificado um operador autorizado? → A: Papel `operator` ou `user` definido pela configuração/seed e não editável pelo usuário.
- Q: Como deve aparecer a autoria de avaliações e resenhas depois que uma conta for desativada? → A: Conteúdo permanece público como “Usuário desativado”, sem perfil acessível.
- Q: O que deve acontecer quando dois cadastros ou edições tentarem usar o mesmo identificador ou e-mail ao mesmo tempo? → A: Rejeitar a segunda operação e preservar o primeiro cadastro.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Criar a própria conta (Priority: P1)

Como visitante, quero criar minha própria conta pela tela de cadastro para acessar a plataforma e
manter minha identidade na comunidade.

**Why this priority**: O cadastro público permite a entrada de novos usuários sem depender de um
convite ou de uma credencial definida por outra pessoa.

**Independent Test**: Pode ser testada preenchendo a tela pública com dados válidos e confirmando
que a conta aparece na consulta administrativa com status ativo.

**Acceptance Scenarios**:

1. **Given** um visitante na tela pública de cadastro, **When** informa dados válidos e uma
   credencial escolhida por ele e confirma, **Then** a conta é criada com status ativo, o acesso
   não é autenticado automaticamente, a tela de login é apresentada e uma confirmação orienta o
   próximo passo.
2. **Given** um cadastro com identificador ou e-mail já utilizado, **When** o visitante confirma,
   **Then** a conta não é criada e a duplicidade é informada no campo correspondente.
3. **Given** um visitante informa campo obrigatório vazio, formato inválido, credencial com menos de
   8 ou mais de 128 caracteres, ou confirmação diferente, **When** tenta confirmar, **Then** o
   campo é sinalizado e nenhum usuário é criado.
4. **Given** um usuário recém-cadastrado, **When** um operador autorizado consulta a lista,
   **Then** a conta aparece com status ativo e os dados necessários à gestão.
5. **Given** um operador autorizado na área administrativa, **When** procura a ação de criar conta,
   **Then** o sistema não oferece um segundo fluxo de criação e orienta o uso do cadastro público.

---

### User Story 2 - Entrar na conta (Priority: P1)

Como usuário cadastrado, quero entrar pela tela de login para acessar meu perfil e continuar usando
a plataforma com minha identidade.

**Why this priority**: O login é a transição obrigatória entre o cadastro público e o perfil,
separando criação de conta de acesso autenticado.

**Independent Test**: Pode ser testada informando credenciais válidas na tela de login e confirmando
o acesso à tela de perfil, sem depender da área administrativa.

**Acceptance Scenarios**:

1. **Given** um usuário ativo previamente cadastrado, **When** informa identificador ou e-mail e
   credencial válidos na tela de login, **Then** uma sessão autenticada é criada e a tela de perfil
   é exibida.
2. **Given** um identificador, e-mail ou credencial inválidos, **When** o visitante tenta entrar,
   **Then** uma mensagem compreensível é exibida, nenhuma sessão é criada e os dados digitados
   continuam disponíveis para nova tentativa, exceto a credencial.
3. **Given** uma conta desativada, **When** o usuário tenta entrar, **Then** o acesso é negado,
   nenhuma sessão é criada e a orientação não revela dados sensíveis.
4. **Given** um visitante sem conta, **When** acessa a tela de login, **Then** encontra um caminho
   claro para a tela de cadastro.
5. **Given** as telas de cadastro e login, **When** o usuário percorre os fluxos, **Then** ambas
   seguem a linguagem visual, hierarquia, mensagens e padrões de acessibilidade já adotados pelo
   site, mantendo telas distintas.

---

### User Story 3 - Consultar usuários (Priority: P1)

Como operador autorizado, quero visualizar e localizar todos os usuários para acompanhar os
cadastros e encontrar rapidamente uma conta específica. Como usuário autenticado, quero visualizar
meu próprio perfil para conferir meus dados.

**Why this priority**: A consulta é necessária para administrar os usuários existentes e validar
o resultado das operações de criação, atualização e remoção.

**Independent Test**: Pode ser testada abrindo a lista como operador, localizando um usuário por
identificador ou nome e visualizando seus dados não sensíveis; também pode ser testada acessando o
perfil próprio como usuário autenticado.

**Acceptance Scenarios**:

  1. **Given** usuários cadastrados, **When** o operador abre a área de usuários, **Then** uma lista
    com nome, identificador, e-mail, papel, status, data de cadastro e data da última alteração é
    exibida.
2. **Given** uma lista de usuários, **When** o operador informa um termo de busca, **Then** somente
   os usuários correspondentes são exibidos.
3. **Given** nenhum usuário correspondente ao termo, **When** a busca é concluída, **Then** uma
   mensagem de resultado vazio é exibida sem indicar erro.
4. **Given** um usuário desativado, **When** o operador consulta seus detalhes, **Then** o status
   desativado é claramente identificado.
5. **Given** um usuário autenticado, **When** acessa seu perfil, **Then** visualiza nome,
   identificador, e-mail, avatar e bio próprios, sem credencial e sem acesso à lista administrativa
   de usuários.

---

### User Story 4 - Atualizar usuário (Priority: P2)

Como operador autorizado, quero corrigir ou atualizar os dados de qualquer usuário para manter o
cadastro confiável. Como usuário autenticado, quero atualizar meu próprio perfil para manter meus
dados pessoais corretos.

**Why this priority**: Dados corretos reduzem problemas de identificação, comunicação e acesso.

**Independent Test**: Pode ser testada alterando dados permitidos de um usuário como operador e
confirmando os novos valores; também pode ser testada alterando o próprio perfil como usuário
autenticado e verificando a atualização.

**Acceptance Scenarios**:

1. **Given** um usuário existente, **When** o operador altera dados válidos e salva, **Then** os
   novos dados são persistidos e uma confirmação é exibida.
2. **Given** um usuário existente, **When** o operador tenta usar identificador ou e-mail de outra
   conta, **Then** a alteração é recusada e os dados anteriores permanecem intactos.
3. **Given** uma alteração com campo obrigatório vazio ou formato inválido, **When** o operador
   tenta salvar, **Then** o campo é sinalizado e nenhuma alteração parcial é aplicada.
4. **Given** um usuário autenticado editando o próprio perfil, **When** altera nome, avatar ou bio
   com dados válidos, **Then** a alteração é persistida e exibida no perfil.
5. **Given** um usuário autenticado tentando editar e-mail, identificador, credencial, status ou
   outra conta, **When** confirma a alteração, **Then** a operação é recusada e os dados permanecem
   intactos.

---

### User Story 5 - Remover usuário (Priority: P3)

Como operador autorizado, quero remover um usuário da plataforma para impedir novos acessos quando
a conta não deve mais estar ativa.

**Why this priority**: A remoção controlada mantém a base de usuários atualizada sem apagar o
histórico necessário para a comunidade.

**Independent Test**: Pode ser testada solicitando a remoção de um usuário, confirmando a ação e
verificando que ele não pode mais acessar a plataforma.

**Acceptance Scenarios**:

1. **Given** um usuário ativo, **When** o operador solicita a remoção e confirma, **Then** a conta
   fica desativada, deixa de permitir acesso e aparece como desativada na consulta.
2. **Given** um usuário ativo, **When** o operador inicia a remoção mas cancela a confirmação,
   **Then** a conta permanece ativa e nenhum dado é alterado.
3. **Given** um usuário já desativado, **When** o operador tenta removê-lo novamente, **Then** a
   operação não cria efeitos duplicados e o status atual é informado.
 4. **Given** um usuário com catálogo, avaliações ou resenhas, **When** sua conta é desativada,
    **Then** esses registros permanecem preservados, aparecem como autoria “Usuário desativado”,
    não oferecem link para o perfil e não permitem novas alterações feitas por essa conta.

---

### Edge Cases

- O que acontece quando o visitante tenta criar ou o operador tenta atualizar uma conta com
  identificador ou e-mail duplicado, inclusive em contas desativadas?
- Como o sistema reage quando alguém abandona ou repete o cadastro público antes de concluir?
- Como o sistema resolve duas operações simultâneas que tentam reservar o mesmo identificador ou
  e-mail? A segunda deve receber conflito e nenhum dado parcial deve ser aplicado.
- Como a plataforma reage quando a conexão falha durante criação, atualização ou desativação?
- O que acontece quando a sessão do operador expira enquanto ele edita um usuário?
- Como são tratados campos obrigatórios ausentes, espaços em branco, formatos inválidos e limites
  de tamanho?
- O que acontece quando o operador tenta desativar a própria conta ou o último operador com
  permissão de gestão?
- Como a plataforma apresenta uma lista vazia ou um termo de busca sem resultados?
- Como o histórico público de avaliações e resenhas é apresentado depois da desativação da conta?
- O que acontece quando o usuário tenta entrar com credencial inválida, conta inexistente ou conta
  desativada?
- Como a plataforma reage quando o usuário conclui o cadastro mas não consegue seguir para o login?
- Como a tela de login orienta o visitante a criar uma conta sem misturar os dois fluxos?

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST permitir que somente usuários autenticados cujo papel seja `operator`
  acessem as operações administrativas de gestão de usuários; usuários com papel `user` podem
  acessar apenas a consulta e a edição do próprio perfil.
- **FR-002**: O sistema MUST permitir que um visitante crie a própria conta pela tela pública,
  informando nome de exibição, identificador, e-mail e uma credencial escolhida por ele.
- **FR-003**: O sistema MUST validar campos obrigatórios e os seguintes limites antes de criar ou
  atualizar um usuário: `username` entre 3 e 30 caracteres após trim; `displayName` entre 1 e 60
  caracteres após trim; e-mail em formato válido; `avatarUrl` como URL válida ou nula; `bio` com
  no máximo 280 caracteres após trim; e credencial entre 8 e 128 caracteres com confirmação
  idêntica, sem exigência de símbolos. Cada falha MUST ser associada ao campo correspondente e
  nenhuma alteração parcial pode ser aplicada.
- **FR-004**: O sistema MUST impedir identificadores e e-mails duplicados entre todos os usuários,
  inclusive contas desativadas, usando valores trimados e canonicalizados em minúsculas para
  comparação, edição e login.
- **FR-005**: O sistema MUST criar novos usuários com status ativo e informar o resultado da
  operação ao usuário, sem criar uma sessão autenticada automaticamente e sem exigir confirmação de
  e-mail antes do primeiro acesso. O acesso fica disponível imediatamente após um login válido;
  o encaminhamento entre telas é definido em FR-019.
- **FR-018**: O sistema MUST manter o cadastro público como único fluxo de criação de contas e
  não permitir que operadores criem contas diretamente na área administrativa.
- **FR-006**: O sistema MUST permitir que operadores consultem uma lista contendo nome de exibição,
  identificador, e-mail, papel, status, data de criação e data da última alteração, sem expor
  credenciais ou outros dados sensíveis; usuários autenticados podem visualizar apenas nome,
  identificador, e-mail, avatar e bio próprios.
- **FR-007**: O sistema MUST permitir que operadores localizem usuários por correspondência parcial,
  sem diferenciar maiúsculas/minúsculas, em nome, identificador ou e-mail, ignorando espaços nas
  extremidades e informando quando não houver resultados.
- **FR-008**: O sistema MUST permitir atualizar os dados cadastrais permitidos de um usuário sem
  aplicar alterações parciais quando houver erro de validação, respeitando a permissão do ator:
  operadores podem atualizar usuários gerenciados e usuários autenticados somente nome, avatar e
  bio do próprio perfil.
- **FR-009**: O sistema MUST permitir desativar um usuário mediante confirmação explícita do
  operador.
- **FR-010**: O sistema MUST impedir novos acessos e ações autenticadas de uma conta desativada e
  invalidar, após a confirmação da desativação, qualquer sessão simulada associada à conta,
  retornando-a ao estado de visitante antes de permitir nova ação autenticada.
- **FR-011**: O sistema MUST preservar o catálogo, as avaliações e as resenhas associadas a uma
  conta desativada, exibindo a autoria como “Usuário desativado”, sem link para o perfil, sem
  exibir identificador, e-mail, avatar ou bio da conta desativada e sem permitir novas alterações
  feitas por essa conta.
- **FR-012**: O sistema MUST impedir operações de gestão para visitantes e usuários sem permissão,
  permitindo a usuários autenticados apenas as operações autorizadas no próprio perfil. Respostas
  de autorização negada MUST usar mensagem genérica para não revelar existência, identidade ou
  estado de outra conta; se a sessão expirar, o sistema MUST limpar a sessão, bloquear a operação
  pendente, descartar credenciais, tokens, papel, status e dados de outra conta, e preservar somente
  valores não sensíveis já digitados nos campos do formulário que possam ser reaplicados em uma nova
  tentativa.
- **FR-013**: O sistema MUST informar sucesso, validação, ausência de resultados e falhas de
  comunicação com mensagens compreensíveis e permitir nova tentativa quando aplicável. Mensagens
  de conflito de cadastro e edição podem identificar apenas o campo duplicado (`username` ou
  `email`); mensagens de login, autorização negada e consulta de conta alheia MUST ser genéricas
  e não revelar se uma conta existe, está ativa ou está desativada.
- **FR-014**: O sistema MUST permitir concluir cadastro, login, consulta, atualização e desativação
  por teclado, com semântica HTML adequada, nomes acessíveis, foco visível, erros associados aos
  campos e anúncio de sucesso/erro por região ao vivo. O diálogo de desativação MUST prender o foco
  enquanto aberto e devolvê-lo ao controle que o abriu após fechar.
- **FR-015**: O sistema MUST impedir a desativação da própria conta ou do último operador com
  permissão de gestão; transferência de responsabilidade não faz parte desta feature. A verificação
  MUST ser refeita contra o estado mais recente no momento da confirmação, e uma operação concorrente
  que tornaria a conta o último operador MUST ser rejeitada sem alteração parcial.
- **FR-016**: O sistema MUST manter o status e a data da última alteração visíveis na consulta de
  detalhes do usuário.
- **FR-017**: O sistema MUST permitir que usuários autenticados consultem e atualizem nome, avatar
  e bio do próprio perfil, sem conceder acesso à listagem administrativa ou à alteração de
  identificador, e-mail, credencial, status ou outras contas.
- **FR-019**: O sistema MUST oferecer telas distintas em `/register` e `/login`, encaminhando o
  usuário do cadastro concluído para `/login`, oferecendo em `/login` um caminho explícito para
  `/register` e, após login válido, para `/profile`, sem misturar os objetivos ou os conteúdos dos
  dois fluxos.
- **FR-020**: O sistema MUST permitir login de uma conta ativa usando identificador ou e-mail e a
  credencial cadastrada, criando uma sessão autenticada somente após validação bem-sucedida.
- **FR-021**: O sistema MUST rejeitar credenciais inválidas e contas desativadas sem criar sessão,
  informar o resultado com mensagem compreensível e permitir nova tentativa sem expor dados
  sensíveis.
- **FR-022**: As telas de cadastro e login MUST reutilizar os tokens de design, tipografia, cores,
  espaçamentos, componentes de formulário, padrões de mensagem, hierarquia visual e padrões de
  acessibilidade já adotados pela plataforma, tomando `src/styles/tokens.css`,
  `src/styles/base.css` e `src/styles/components.css` como referências verificáveis. O critério de
  conformidade é usar esses tokens/componentes e não introduzir divergência visual ou de mensagens
  sem justificativa registrada, mantendo objetivos e conteúdos separados.
- **FR-023**: O sistema MUST rejeitar uma operação concorrente que tente reservar identificador ou
  e-mail já confirmado por outra operação, ou que use uma versão desatualizada do usuário, informar
  conflito de forma compreensível e preservar os dados anteriores sem alteração parcial. A mesma
  proteção MUST ser aplicada à verificação concorrente de auto-desativação e último operador.
- **FR-024**: O sistema MUST permitir que operadores substituam a credencial simulada de uma conta
  ativa com uma nova credencial de 8 a 128 caracteres e confirmação idêntica, sem expor ou
  persistir esse valor no recurso de usuários; usuários comuns não podem executar essa ação.
  A substituição altera somente o vínculo local simulado, não representa recuperação ou autenticação
  de produção, e a credencial de uma conta desativada MUST permanecer inutilizável.
- **FR-025**: O sistema MUST impedir que a credencial, seu digest, ou seu valor transitório apareça
  em respostas, payloads do recurso `users`, logs, analytics, mensagens, listagens ou qualquer
  histórico de alterações já existente. Esta feature não cria uma trilha de auditoria ou histórico
  de alterações; se uma capacidade existente produzir esse histórico, a credencial também deve ser
  excluída. O armazenamento local pode manter somente a representação simulada necessária ao fluxo,
  sem ser tratado como armazenamento seguro.

### Key Entities *(include if feature involves data)*

- **Usuário**: Pessoa cadastrada na plataforma, identificada por nome de exibição, avatar, bio,
  identificador, e-mail, status e datas de criação e atualização.
- **Operador autorizado**: Usuário autenticado cujo papel `operator` é definido pela configuração ou
  seed e que pode consultar, atualizar e desativar qualquer usuário.
- **Usuário autenticado**: Pessoa autenticada cujo papel `user` permite consultar e atualizar
  somente o próprio perfil, dentro dos campos permitidos.
- **Conteúdo do usuário**: Catálogo, avaliações e resenhas associados ao usuário, que devem ser
  preservados quando a conta for desativada.
- **Status da conta**: Estado que indica se o usuário pode acessar e realizar ações autenticadas
  na plataforma.
- **Sessão simulada**: Estado local que associa uma conta ativa à sessão; expiração, conta
  inexistente ou conta desativada sempre retornam a sessão ao estado de visitante.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Pelo menos 90% dos visitantes de teste conseguem criar uma conta válida em até
  3 minutos, sem ajuda externa.
- **SC-002**: Pelo menos 95% das consultas por nome, identificador ou e-mail exibem o conjunto
  correto de resultados em até 3 segundos. A medição começa no envio explícito do termo de busca e
  termina quando a lista ou o estado de ausência de resultados é apresentado ao usuário.
- **SC-003**: Pelo menos 90% dos operadores de teste conseguem localizar e atualizar um usuário em
  até 2 minutos.
- **SC-004**: 100% das tentativas de acesso ou alteração feitas por usuários sem permissão são
  bloqueadas e não alteram dados.
- **SC-005**: 100% das contas desativadas deixam de permitir acesso autenticado, enquanto 100% do
  conteúdo histórico associado permanece disponível conforme a política de privacidade.
- **SC-006**: Pelo menos 95% das operações válidas de criação, atualização e desativação exibem
  confirmação de sucesso sem erro bloqueante; o limite temporal do feedback é definido
  exclusivamente em SC-010.
- **SC-007**: 100% dos fluxos principais podem ser concluídos por teclado e passam pelos testes
  automatizados de acessibilidade definidos para a plataforma, sem violações críticas ou sérias nos
  fluxos de cadastro, login, edição própria, gestão, busca e desativação.
- **SC-008**: Pelo menos 90% dos usuários de teste conseguem concluir o fluxo cadastro → login →
  perfil em até 5 minutos, sem ajuda externa.
- **SC-009**: 100% das tentativas de login com credencial inválida ou conta desativada não criam
  sessão autenticada e exibem orientação compreensível.
- **SC-010**: Pelo menos 95% das operações válidas de cadastro, atualização e desativação exibem
  feedback de sucesso em até 3 segundos após a resposta do gateway; 100% das falhas de comunicação
  preservam os dados válidos necessários à nova tentativa e oferecem uma ação de recuperação.
- **SC-011**: 100% das respostas, listagens, mensagens, logs e registros de histórico produzidos
  pelos fluxos desta feature não contêm credencial nem digest, e 100% das tentativas sem permissão
  deixam os dados inalterados.

## Assumptions

- O escopo da primeira versão inclui cadastro público, consulta/atualização/desativação
  administrativa de usuários por operadores autorizados, login em tela própria e consulta/edição do
  próprio perfil por usuários autenticados; recuperação de credencial não faz parte desta
  especificação.
- Usuários autenticados podem editar somente nome, avatar e bio; identificador, e-mail, credencial
  e status permanecem sob responsabilidade de operadores autorizados.
- Operadores autorizados não criam contas diretamente; novos usuários entram exclusivamente pelo
  cadastro público.
- A autenticação e a autorização dos operadores já existem ou serão fornecidas por uma capacidade
  compartilhada da plataforma; o cadastro público permite que o usuário escolha sua credencial
  inicial.
- Após um cadastro válido, o usuário segue para a tela de login e somente acessa o perfil depois de
  autenticar; confirmação de e-mail não faz parte deste fluxo inicial.
- A credencial é usada para validar o fluxo de login simulado, mas não é persistida no recurso de
  usuários nem representa autenticação segura para produção.
- O papel `operator` ou `user` é definido pela configuração/seed e não pode ser alterado pelo
  próprio usuário nesta feature.
- A substituição de credencial pelo operador altera somente o armazenamento de credenciais
  simuladas local, somente para contas ativas, invalida o vínculo anterior e não representa
  recuperação ou autenticação segura de produção. A desativação torna qualquer vínculo local da
  conta inutilizável; reativação não faz parte desta feature.
- Cadastro e login reutilizam a proposta visual existente do site, mas permanecem telas e objetivos
  distintos.
- “Delete” significa desativar a conta, impedindo acesso e novas ações sem apagar o histórico
  necessário para preservar a integridade do catálogo social.
- Identificador e e-mail permanecem reservados mesmo depois da desativação para evitar duplicidade
  e confusão de identidade; valores usados para comparação são trimados e canonicalizados em
  minúsculas.
- A desativação não remove catálogo, avaliações ou resenhas; a autoria pública passa a ser exibida
  como “Usuário desativado”, sem link para o perfil e sem exibir metadados do perfil desativado.
- Conflitos de cadastro e edição identificam somente o campo duplicado para orientar a correção;
  falhas de login, autorização negada, conta inexistente e conta desativada usam mensagens
  indistinguíveis para visitantes e usuários comuns.
- O acesso direto ao JSON Server é uma limitação do ambiente local e não constitui autorização de
  produção. Disponibilidade formal, limitação de abuso, auditoria de segurança e observabilidade
  operacional estão fora do escopo desta feature; falhas de comunicação e erros de domínio
  continuam obrigatoriamente visíveis por mensagens acessíveis.
- O fluxo visual deve reutilizar tokens, componentes e padrões existentes; divergências de
  tipografia, cores, espaçamento, mensagens ou acessibilidade exigem justificativa registrada.
- Não faz parte do escopo administrar papéis e permissões, importar usuários em massa, editar
  conteúdo publicado por outros usuários ou excluir permanentemente dados históricos.
- O fluxo deve reutilizar os padrões visuais, de mensagens e de acessibilidade já adotados pela
  plataforma.
