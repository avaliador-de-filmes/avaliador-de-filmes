---

description: "Task list for implementing the CRUD de Usuários feature"
---

# Tasks: CRUD de Usuários

**Input**: Design documents from `specs/002-user-crud/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`

**Tests**: Included because the feature specification, implementation plan, and project constitution require automated unit, contract, integration, and accessibility coverage.

**Organization**: Tasks are grouped by user story so each increment can be implemented and tested independently.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Prepare the planned FSD source and test structure without introducing new dependencies.

- [X] T001 [P] Create the feature directories and placeholder module paths described in `specs/002-user-crud/plan.md` under `src/app/routes/`, `src/entities/user/`, `src/features/`, `src/pages/`, `src/widgets/`, `src/shared/`, and `tests/`.
- [X] T002 [P] Align the existing validation and test scripts in `package.json` with the planned Vitest, Testing Library, MSW, jest-axe, and oxlint commands without adding an unapproved dependency.
- [X] T003 [P] Add active `user` and `operator` fixtures plus related catalog, rating, and review references in `mocks/db.json`, following `data-model.md User.id`, `User.username`, `User.displayName`, `User.email`, `User.avatarUrl`, `User.bio`, `User.status`, `User.role`, `User.createdAt`, and `User.updatedAt`.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Implement shared domain, transport, session, and routing foundations required by all user stories.

**⚠️ CRITICAL**: No user story implementation should begin until this phase is complete.

- [X] T004 [P] Implement the canonical user schema and field validation in `src/entities/user/model/user.schema.js`, citing `data-model.md User.id`, `User.username`, `User.displayName`, `User.email`, `User.avatarUrl`, `User.bio`, `User.status`, `User.role`, `User.createdAt`, and `User.updatedAt`; expose field-level validation errors and reject partial updates.
- [X] T005 [P] Implement the account status, role, and actor permission rules in `src/entities/user/model/user-status.js`, `src/entities/user/model/user-role.js`, and `src/entities/user/model/user-permissions.js`, citing `data-model.md User.status` and `User.role`; cover visitor, authenticated user, operator, self-access, administrative access, self-deactivation, and last-operator protection.
- [X] T006 Implement the shared JSON Server client and typed error normalization in `src/shared/api/json-server/resources.js`, covering `VALIDATION_ERROR`, `CONFLICT`, `UNAUTHORIZED`, `NOT_FOUND`, `NETWORK_ERROR`, and `SERVER_ERROR`, retry-safe responses, canonicalized identifiers, and gateway-owned `updatedAt`.
- [X] T007 [P] Implement the local simulated credential store in `src/shared/lib/simulated-credentials.js`, citing `data-model.md SimulatedCredential.userId` and `SimulatedCredential.credentialDigest`; support creation, active-account reset, invalidation on deactivation, exact confirmation, and exclusion from users payloads, responses, logs, analytics, messages, and history.
- [X] T008 [P] Implement the simulated session state machine in `src/shared/lib/auth-session.js`, citing `data-model.md SimulatedSession.mode` and `SimulatedSession.userId`; support visitor/authenticated transitions, active-account checks, session expiry, missing/disabled users, and invalidation after deactivation.
- [X] T009 Implement route constants, protected-route behavior, and route composition in `src/app/routes/paths.js` and `src/app/routes/router.jsx` for `/register`, `/login`, `/profile`, `/admin/users`, and `/admin/users/:userId`, keeping authorization in domain/session rules rather than page-only visibility.
- [X] T010 Add foundational unit coverage in `tests/unit/user-schema.test.js`, `tests/unit/user-permissions.test.js`, and `tests/unit/auth-session.test.js` for all constrained user fields, actor projections, permission boundaries, session transitions, and disabled-account behavior before story-specific implementation begins.

**Checkpoint**: Shared domain validation, error handling, credentials, session state, and routes are ready for independent story work.

---

## Phase 3: User Story 1 - Criar a própria conta (Priority: P1) 🎯 MVP

**Goal**: Allow a visitor to create a valid active account through the public registration flow, without automatic authentication or an administrative creation path.

**Independent Test**: Submit valid registration data at `/register`, confirm the active account and public-only creation behavior, then confirm redirection to `/login` without an authenticated session.

### Tests for User Story 1

- [X] T011 [US1] Add POST `/users` contract coverage in `tests/contract/users.contract.test.js` for successful creation, active/user defaults, credential exclusion, field validation, duplicate active/disabled identifiers, concurrent conflict, and recoverable network failure.
- [X] T012 [P] [US1] Add registration domain tests in `tests/unit/register-user.test.js` for canonicalization, all `User.username`, `User.displayName`, `User.email`, `User.avatarUrl`, and `User.bio` constraints from `data-model.md`, credential confirmation, field errors, and no partial creation.
- [X] T013 [P] [US1] Add the public registration journey in `tests/integration/public-registration.integration.test.jsx`, covering `/register`, success feedback, no automatic session, `/login` handoff, duplicate feedback, invalid data, and absence of an administrative creation flow.

### Implementation for User Story 1

- [X] T014 [US1] Implement public account creation and gateway payload construction in `src/shared/api/json-server/resources.js`, citing `data-model.md User.username`, `User.displayName`, `User.email`, `User.avatarUrl`, `User.bio`, `User.status`, `User.role`, `User.createdAt`, and `User.updatedAt`; send only the users resource fields and reserve the simulated credential outside the contract.
- [X] T015 [US1] Implement the registration use case in `src/features/register-user/model/register-user.js`, coordinating schema validation, canonicalized uniqueness checks, simulated credential creation, active/user defaults, conflict mapping, retry-safe network handling, and redirect state without authenticating the visitor.
- [X] T016 [P] [US1] Implement the accessible registration form in `src/features/register-user/ui/register-user-form.jsx` using `src/styles/tokens.css`, `src/styles/base.css`, and `src/styles/components.css` as the visual baseline, with labels, field-associated errors, credential confirmation, visible focus, live-region feedback, and no credential value in success/error messages.
- [X] T017 [US1] Compose the public registration page and route in `src/pages/register-page/ui/register-page.jsx` and `src/app/routes/router.jsx`, reusing the visual baseline from `src/styles/tokens.css`, `src/styles/base.css`, and `src/styles/components.css`, and directing successful registration to `/login`.

**Checkpoint**: A visitor can independently complete and recover from the public registration flow.

---

## Phase 4: User Story 2 - Entrar na conta (Priority: P1)

**Goal**: Allow an active registered user to authenticate through `/login`, reach `/profile`, and receive safe retryable feedback for invalid or disabled credentials.

**Independent Test**: Use a seeded active user and simulated credential to complete login at `/login`, verify an authenticated session and profile route, then verify invalid and disabled-account attempts create no session.

### Tests for User Story 2

- [X] T018 [P] [US2] Add login domain coverage in `tests/unit/login-user.test.js` for username/email lookup, canonicalization, simulated credential comparison, active-account requirement, generic failure messages, and session creation only after successful validation.
- [X] T019 [P] [US2] Extend `tests/unit/auth-session.test.js` for login success, invalid credentials, disabled accounts, expired sessions, disposal of credentials/tokens/role/status/other-account data, and preservation only of non-sensitive values already entered in retryable form fields.
- [X] T020 [US2] Add the login journey in `tests/integration/login.integration.test.jsx`, covering valid username/email login, invalid credentials, disabled-account privacy, register link, visual separation, keyboard completion, and redirect to `/profile`.

### Implementation for User Story 2

- [X] T021 [US2] Implement the login use case in `src/features/login-user/model/login-user.js`, using the shared gateway/session/credential services and enforcing `data-model.md SimulatedSession.mode`, `SimulatedSession.userId`, and `SimulatedCredential.userId`/`SimulatedCredential.credentialDigest` lifecycle rules.
- [X] T022 [P] [US2] Implement the accessible login form in `src/features/login-user/ui/login-user-form.jsx` using `src/styles/tokens.css`, `src/styles/base.css`, and `src/styles/components.css` as the visual baseline, with username-or-email input, credential masking, associated errors, generic privacy-safe feedback, live regions, visible focus, and an explicit link to `/register`.
- [X] T023 [US2] Implement the login page and authenticated profile shell in `src/pages/login-page/ui/login-page.jsx` and `src/pages/profile-page/ui/profile-page.jsx`, register the `/login` route, and redirect only after `auth-session.js` reports a valid active user.

**Checkpoint**: Login and session creation work independently using an existing fixture, without requiring the administrative user list.

---

## Phase 5: User Story 3 - Consultar usuários (Priority: P1)

**Goal**: Let operators list/search/detail users with non-sensitive administrative projections while authenticated users can access only their own profile projection.

**Independent Test**: Open `/admin/users` as an operator, search by name/username/email, inspect an active and disabled user, and separately open `/profile` as a normal user without obtaining the administrative list.

### Tests for User Story 3

- [X] T024 [US3] After T011, extend `tests/contract/users.contract.test.js` with GET `/users` and GET `/users/{id}` coverage for operator projections, partial case-insensitive search, empty results, user self-projection, forbidden other-user access, generic unauthorized responses, and disabled-account detail visibility.
- [X] T025 [P] [US3] Add search/projection unit coverage in `tests/unit/user-permissions.test.js` for `User.username`, `User.displayName`, `User.email`, `User.status`, `User.role`, `User.createdAt`, and `User.updatedAt` visibility and canonicalized matching.
- [X] T026 [US3] Add administrative consultation integration coverage in `tests/integration/user-management.integration.test.jsx` for list, search, empty state, disabled status, operator-only access, and privacy-safe error messages.
- [X] T027 [P] [US3] Add own-profile consultation coverage in `tests/integration/profile-edit.integration.test.jsx` for the user projection, authenticated route protection, and denial of the administrative list.

### Implementation for User Story 3

- [X] T028 [US3] After T014 and T015, implement list, search, detail, actor projection, and empty-result gateway operations in `src/shared/api/json-server/resources.js`, citing `data-model.md User.username`, `User.displayName`, `User.email`, `User.status`, `User.role`, `User.createdAt`, and `User.updatedAt`; return operator fields without credentials and user-only fields for a normal user.
- [X] T029 [P] [US3] Implement the administrative search and list widgets in `src/widgets/user-search/ui/user-search.jsx` and `src/widgets/user-list/ui/user-list.jsx`, including partial matching, loading/progress, empty state, status, role, timestamps, and accessible result announcements.
- [X] T030 [P] [US3] Implement the user detail widget in `src/widgets/user-details/ui/user-details.jsx` and the shared status/avatar displays in `src/entities/user/ui/user-status-badge.jsx` and `src/entities/user/ui/user-avatar.jsx`, excluding credentials and deactivated profile metadata from public attribution.
- [X] T031 [US3] Implement the profile consultation and administrative management pages in `src/pages/profile-page/ui/profile-page.jsx` and `src/pages/user-management-page/ui/user-management-page.jsx`, enforcing route/session projections and linking `/admin/users/:userId` only for operators.

**Checkpoint**: Operator consultation and normal-user self-consultation are independently usable with distinct data visibility.

---

## Phase 6: User Story 4 - Atualizar usuário (Priority: P2)

**Goal**: Allow operators to update permitted administrative fields and normal users to update only their own display name, avatar, and bio without partial writes.

**Independent Test**: Update allowed fields as an operator and as the authenticated owner, then attempt duplicate, invalid, cross-account, and protected-field changes and confirm the previous record remains intact.

### Tests for User Story 4

- [X] T032 [US4] After T024, extend `tests/contract/users.contract.test.js` with PATCH `/users/{id}` coverage for owner/admin whitelists, validation errors, duplicate fields, the internal gateway `expectedUpdatedAt` precondition, generic forbidden responses, gateway-generated `updatedAt`, and no partial mutation.
- [X] T033 [P] [US4] Add own-profile update tests in `tests/unit/update-own-profile.test.js`, citing `data-model.md User.displayName`, `User.avatarUrl`, and `User.bio`, including valid values, field limits, protected-field rejection, and retry-safe network failure.
- [X] T034 [P] [US4] Add administrative update and concurrency tests in `tests/unit/manage-users.test.js` for `User.username`, `User.displayName`, `User.email`, `User.avatarUrl`, `User.bio`, and `User.updatedAt` whitelist behavior, plus rejection of direct `User.status`/`User.role` mutation outside the dedicated deactivation and seed/configuration rules.
- [X] T035 [US4] Add profile editing integration coverage in `tests/integration/profile-edit.integration.test.jsx` for owner updates, field errors, protected fields, session expiry, success feedback, and reload persistence.
- [X] T036 [US4] Add administrative update integration coverage in `tests/integration/user-management.integration.test.jsx` for operator updates, duplicate conflict, stale-version conflict, no partial update, and privacy-safe errors.

### Implementation for User Story 4

- [X] T037 [US4] Implement the owner profile update use case in `src/features/update-own-profile/model/update-own-profile.js`, citing `data-model.md User.displayName`, `User.avatarUrl`, and `User.bio`; construct an owner whitelist and preserve valid local values across recoverable failures.
- [X] T038 [US4] Implement administrative update orchestration in `src/features/manage-users/model/manage-users.js`, citing `data-model.md User.username`, `User.displayName`, `User.email`, `User.avatarUrl`, `User.bio`, and `User.updatedAt`; enforce operator authorization, optimistic concurrency, gateway timestamps, and atomic conflict handling.
- [X] T039 [P] [US4] Implement the owner profile editor in `src/widgets/profile-editor/ui/profile-editor.jsx`, exposing only permitted fields with accessible validation, focus, live-region feedback, and no administrative controls.
- [X] T040 [US4] Implement administrative update actions in `src/features/manage-users/ui/user-management-actions.jsx` and integrate them into `src/pages/user-management-page/ui/user-management-page.jsx`, including loading, success, validation, conflict, retry, and session-expiry states.

**Checkpoint**: Both owner and operator updates are independently testable, protected by field whitelists and optimistic conflict handling.

---

## Phase 7: User Story 5 - Remover usuário (Priority: P3)

**Goal**: Deactivate accounts through explicit operator confirmation while preserving historical content, suppressing profile metadata, and invalidating sessions.

**Independent Test**: As an operator, deactivate an active user, cancel a pending confirmation, repeat a disabled-account request, attempt self/last-operator deactivation, and confirm access/session/content outcomes.

### Tests for User Story 5

- [X] T041 [US5] After T032, extend `tests/contract/users.contract.test.js` with logical deactivation coverage for `status: "disabled"`, the internal gateway `expectedUpdatedAt` precondition and conflict, self/last-operator protection, gateway-owned `updatedAt`, session invalidation, and preservation of related records.
- [X] T042 [P] [US5] Add deactivation unit coverage in `tests/unit/deactivate-user.test.js` for confirmation, cancellation, repeated disabled status, concurrent revalidation, self/last-operator rejection, and no partial mutation.
- [X] T043 [P] [US5] Add content and credential lifecycle assertions in `tests/unit/deactivate-user.test.js`, citing `data-model.md CatalogItem.userId`, `Rating.userId`, `Review.userId`, `SimulatedCredential.userId`, and `SimulatedCredential.credentialDigest`; verify preserved relationships, disabled attribution, unusable credential, and invalidated session.
- [X] T044 [US5] Add deactivation integration coverage in `tests/integration/user-deactivation.integration.test.jsx` for accessible confirmation/cancellation, disabled list state, existing-session invalidation, public attribution, no profile metadata, protected operator cases, and retryable failures.

### Implementation for User Story 5

- [X] T045 [US5] Implement the deactivation use case in `src/features/deactivate-user/model/deactivate-user.js`, citing `data-model.md User.status`, `User.updatedAt`, `SimulatedSession.userId`, `CatalogItem.userId`, `Rating.userId`, and `Review.userId`; pass `expectedUpdatedAt` only as an internal gateway precondition, revalidate operator identity/version/last-operator state atomically, and invalidate the local credential/session after success.
- [X] T046 [P] [US5] Implement the accessible confirmation dialog in `src/features/deactivate-user/ui/deactivate-user-dialog.jsx` with explicit confirmation, cancellation, focus trap/return, keyboard operation, live feedback, and privacy-safe errors.
- [X] T047 [US5] Integrate deactivation actions and disabled-content attribution in `src/features/manage-users/ui/user-management-actions.jsx`, `src/widgets/user-details/ui/user-details.jsx`, `src/entities/user/model/user-status.js`, and the existing catalog/rating/review presentation points, preserving `CatalogItem.userId`, `Rating.userId`, and `Review.userId` relationships.

**Checkpoint**: Logical deletion is independently usable and preserves historical content while removing account access.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Complete quality gates, documentation, accessibility evidence, and cross-story consistency.

- [ ] T048 [P] Add cross-flow accessibility coverage in `tests/a11y/user-flows.a11y.test.jsx` for register, login, profile, search, management, update, deactivation dialog, keyboard completion, focus behavior, live regions, comparison against `src/styles/tokens.css`, `src/styles/base.css`, and `src/styles/components.css`, and zero critical/serious violations.
- [ ] T049 [P] Add network/retry and privacy regression coverage in `tests/integration/user-permissions.integration.test.jsx` and `tests/contract/users.contract.test.js` for generic unauthorized responses, credential exclusion from any existing history, no new audit trail, no partial writes, and preserved valid retry data.
- [ ] T050 [P] Update `specs/002-user-crud/quickstart.md` and `specs/002-user-crud/plan.md` with any final route, fixture, command, or limitation changes discovered during implementation, keeping the documented acceptance scenarios executable.
- [ ] T051 Review the implementation against `specs/002-user-crud/data-model.md`, `specs/002-user-crud/contracts/users-contract.md`, `specs/002-user-crud/spec.md`, and `.specify/memory/constitution.md`; resolve any FSD, privacy, accessibility, contract, or traceability discrepancy.
- [ ] T052 [P] Add deterministic local performance coverage in `tests/performance/user-management.performance.test.js` and expose it through `package.json`, measuring SC-002 from explicit search submission to visible result/empty state and SC-010 from gateway response to visible mutation feedback, including the 95th-percentile thresholds and retry-preservation assertions.
- [ ] T053 Run the complete quality gate from the repository root using the scripts in `package.json`: `npm run lint`, unit tests, contract tests, integration tests, performance tests, coverage, accessibility tests, and `npm run validate`; record failures and required follow-up in the pull request.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies; T001–T003 can start immediately.
- **Phase 2 (Foundational)**: Depends on Phase 1; blocks all user stories.
- **Phase 3 (US1, P1)**: Depends on Phase 2; MVP registration increment.
- **Phase 4 (US2, P1)**: Depends on Phase 2 and can use seeded fixtures independently of US1; integrates naturally with the US1 handoff.
- **Phase 5 (US3, P1)**: Depends on Phase 2 and fixture data; UI and projection tests can run in parallel with US1/US2, but T028 must wait for T014/T015 because both stories extend `src/shared/api/json-server/resources.js`.
- **Phase 6 (US4, P2)**: Depends on US3 consultation widgets/pages and Phase 2 domain/gateway foundations.
- **Phase 7 (US5, P3)**: Depends on US3 management surfaces and US4 update/concurrency behavior.
- **Phase 8 (Polish)**: Depends on all desired stories; T048–T049 can begin as story increments stabilize.

### User Story Dependencies

- **US1 (P1)**: Foundational only; no dependency on another user story.
- **US2 (P1)**: Foundational only; seeded active credentials make it independently testable, with US1 providing the normal user journey.
- **US3 (P1)**: Foundational plus fixtures; consultation tests/UI can begin independently, but T024 follows T011 and T028 follows T014/T015 because the contract test and gateway files are shared.
- **US4 (P2)**: Depends on US3 widgets/pages for the operator and profile editing surfaces.
- **US5 (P3)**: Depends on US3 management surfaces and US4 concurrency/field-whitelist foundations.

### Within Each User Story

- Contract/unit/integration tests are created before their implementing tasks.
- Domain schemas and shared gateway behavior precede feature orchestration.
- Feature models precede UI forms, pages, and action integration.
- A story checkpoint is reached only after its independent test criteria are covered.

---

## Parallel Opportunities

- **Setup**: T001, T002, and T003 touch separate directory/configuration/fixture concerns.
- **Foundational**: T004/T005 can proceed in parallel; T007/T008 can proceed in parallel after shared conventions are agreed.
- **US1**: T012 and T013 can proceed in parallel; T016 can proceed in parallel with gateway work once the registration model contract is agreed.
- **US2**: T018 and T019 can proceed in parallel; T022 can proceed in parallel with login model implementation after the UI contract is fixed.
- **US3**: T025, T027, T029, and T030 can proceed in parallel once gateway projections are specified; T024 and T028 remain serialized after T011 and T014/T015 respectively.
- **US4**: T033–T036 can be split across unit, contract, owner-profile, and administrative-update work; T039 can proceed separately from T040.
- **US5**: T042–T044 can proceed in parallel; T046 can proceed in parallel with the deactivation model after dialog states are agreed.
- **Polish**: T048–T050 and T052 can proceed in parallel with T051 after the relevant stories stabilize; T053 waits for all quality suites.

### Parallel Example: User Story 1

```text
T012 — Registration domain tests in tests/unit/register-user.test.js
T013 — Public registration integration tests in tests/integration/public-registration.integration.test.jsx
T016 — Accessible registration form in src/features/register-user/ui/register-user-form.jsx
```

### Parallel Example: User Story 3

```text
T025 — Search/projection unit coverage in tests/unit/user-permissions.test.js
T027 — Own-profile consultation coverage in tests/integration/profile-edit.integration.test.jsx
T029 — Search/list widgets in src/widgets/user-search/ui/user-search.jsx and src/widgets/user-list/ui/user-list.jsx
T030 — Detail/status/avatar widgets in src/widgets/user-details/ui/user-details.jsx and src/entities/user/ui/
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup.
2. Complete Phase 2: Foundational.
3. Complete Phase 3: User Story 1 — public registration.
4. Stop and validate the independent registration criteria.
5. Demo the public registration flow before adding login and administration.

### Incremental Delivery

1. Add US2 — login and authenticated profile entry.
2. Add US3 — operator consultation and own-profile consultation.
3. Add US4 — owner and operator updates with optimistic conflicts.
4. Add US5 — logical deactivation and historical-content preservation.
5. Complete Phase 8 quality gates and documentation.

### Parallel Team Strategy

1. Complete Setup and Foundational phases together.
2. Once the foundation is ready:
   - Developer A: US1 registration.
   - Developer B: US2 login/session UI.
   - Developer C: US3 consultation/search.
3. After US3 surfaces stabilize:
   - Developer A: US4 profile/admin updates.
   - Developer B: US5 deactivation.
   - Developer C: accessibility and cross-story regression coverage.

## Notes

- Every task is unchecked and uses the required `- [ ] T### [P?] [Story?] description with file path` format.
- `[P]` is used only where the task targets separate files or an independent concern without an incomplete prerequisite.
- Data-model citations use the canonical `data-model.md Entity.field` form in implementing tasks.
- `/speckit.implement` may read these task states but must not alter task checkboxes automatically.
