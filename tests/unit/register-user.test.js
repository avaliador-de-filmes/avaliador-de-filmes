import { describe, expect, it, vi } from 'vitest'
import { JsonServerClientError } from '../../src/shared/api/json-server/client'
import {
  registerUser,
  REGISTER_USER_ERROR_CODE,
} from '../../src/features/register-user/model/register-user'
import { AUTH_SESSION_MODE } from '../../src/shared/lib/auth-session'

function createDependencies(overrides = {}) {
  const resources = overrides.resources ?? {
    users: {
      list: vi.fn().mockResolvedValue([]),
      create: vi.fn(async (payload) => ({
        id: 'u_new',
        ...payload,
        status: 'active',
        role: 'user',
        createdAt: '2026-11-21T12:00:00.000Z',
        updatedAt: '2026-11-21T12:00:00.000Z',
      })),
    },
  }

  const credentialsStore = overrides.credentialsStore ?? {
    registerCredential: vi.fn(),
  }

  const sessionGateway = overrides.sessionGateway ?? {
    setVisitorMode: vi.fn(),
    setAuthenticatedMode: vi.fn(),
  }

  return {
    resources,
    credentialsStore,
    sessionGateway,
  }
}

describe('registerUser', () => {
  it('canonicaliza payload, cria credencial local e mantém sessão como visitor', async () => {
    const deps = createDependencies()

    const result = await registerUser({
      payload: {
        username: '  CineFiloNovo ',
        displayName: '  Cinéfilo Novo  ',
        email: '  CINEFILO@EXAMPLE.COM ',
        avatarUrl: '  https://example.com/avatar.png ',
        bio: '  Minha bio.  ',
        credential: 'segredo123',
        credentialConfirmation: 'segredo123',
      },
      ...deps,
    })

    expect(deps.resources.users.create).toHaveBeenCalledWith({
      username: 'cinefilonovo',
      displayName: 'Cinéfilo Novo',
      email: 'cinefilo@example.com',
      avatarUrl: 'https://example.com/avatar.png',
      bio: 'Minha bio.',
    })
    expect(deps.credentialsStore.registerCredential).toHaveBeenCalledWith({
      userId: 'u_new',
      credential: 'segredo123',
      confirmation: 'segredo123',
    })
    expect(deps.sessionGateway.setVisitorMode).toHaveBeenCalledTimes(1)
    expect(deps.sessionGateway.setAuthenticatedMode).not.toHaveBeenCalled()
    expect(result).toMatchObject({
      sessionMode: AUTH_SESSION_MODE.visitor,
      redirectTo: '/login',
      redirectState: {
        registration: {
          identifier: 'cinefilonovo',
        },
      },
    })
  })

  it('valida campos obrigatórios, limites e confirmação sem criação parcial', async () => {
    const deps = createDependencies()

    await expect(
      registerUser({
        payload: {
          username: 'ab',
          displayName: '',
          email: 'email-invalido',
          avatarUrl: 'sem-url',
          bio: 'a'.repeat(281),
          credential: '123',
          credentialConfirmation: '456',
        },
        ...deps,
      }),
    ).rejects.toMatchObject({
      code: REGISTER_USER_ERROR_CODE.VALIDATION_ERROR,
      fieldErrors: expect.objectContaining({
        username: expect.any(String),
        displayName: expect.any(String),
        email: expect.any(String),
        avatarUrl: expect.any(String),
        bio: expect.any(String),
        credential: expect.any(String),
        credentialConfirmation: expect.any(String),
      }),
    })

    expect(deps.resources.users.create).not.toHaveBeenCalled()
    expect(deps.credentialsStore.registerCredential).not.toHaveBeenCalled()
  })

  it('rejeita duplicidade canonicalizada em contas active e disabled', async () => {
    const deps = createDependencies({
      resources: {
        users: {
          list: vi.fn().mockResolvedValue([
            {
              id: 'u_1',
              username: 'cinefilo',
              email: 'cinefilo@example.com',
              status: 'active',
            },
            {
              id: 'u_2',
              username: 'desativado',
              email: 'desativado@example.com',
              status: 'disabled',
            },
          ]),
          create: vi.fn(),
        },
      },
    })

    await expect(
      registerUser({
        payload: {
          username: '  CINEFILO  ',
          displayName: 'Clone',
          email: 'clone@example.com',
          credential: 'segredo123',
          credentialConfirmation: 'segredo123',
        },
        ...deps,
      }),
    ).rejects.toMatchObject({
      code: REGISTER_USER_ERROR_CODE.CONFLICT,
      fieldErrors: { username: 'Este identificador já está em uso.' },
    })

    await expect(
      registerUser({
        payload: {
          username: 'novo-clone',
          displayName: 'Clone',
          email: '  DESATIVADO@example.com ',
          credential: 'segredo123',
          credentialConfirmation: 'segredo123',
        },
        ...deps,
      }),
    ).rejects.toMatchObject({
      code: REGISTER_USER_ERROR_CODE.CONFLICT,
      fieldErrors: { email: 'Este e-mail já está em uso.' },
    })

    expect(deps.resources.users.create).not.toHaveBeenCalled()
  })

  it('mapeia conflito do gateway para erro de campo no cadastro', async () => {
    const deps = createDependencies({
      resources: {
        users: {
          list: vi.fn().mockResolvedValue([]),
          create: vi.fn().mockRejectedValue(
            new JsonServerClientError({
              code: 'CONFLICT',
              message: 'Este e-mail já está em uso.',
              details: { field: 'email' },
              status: 409,
              retryable: false,
            }),
          ),
        },
      },
    })

    await expect(
      registerUser({
        payload: {
          username: 'novo-user',
          displayName: 'Novo User',
          email: 'novo@example.com',
          credential: 'segredo123',
          credentialConfirmation: 'segredo123',
        },
        ...deps,
      }),
    ).rejects.toMatchObject({
      code: REGISTER_USER_ERROR_CODE.CONFLICT,
      fieldErrors: { email: 'Este e-mail já está em uso.' },
      retryable: false,
    })
  })

  it('mapeia falha de rede como erro recuperável sem vazar credencial', async () => {
    const deps = createDependencies({
      resources: {
        users: {
          list: vi.fn().mockResolvedValue([]),
          create: vi.fn().mockRejectedValue(
            new JsonServerClientError({
              code: 'NETWORK_ERROR',
              message: 'offline',
              retryable: true,
            }),
          ),
        },
      },
    })

    await expect(
      registerUser({
        payload: {
          username: 'novo-user',
          displayName: 'Novo User',
          email: 'novo@example.com',
          credential: 'segredo123',
          credentialConfirmation: 'segredo123',
        },
        ...deps,
      }),
    ).rejects.toMatchObject({
      code: REGISTER_USER_ERROR_CODE.NETWORK_ERROR,
      retryable: true,
      message: expect.not.stringContaining('segredo123'),
    })
  })
})

