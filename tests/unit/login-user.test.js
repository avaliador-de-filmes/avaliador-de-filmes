import { describe, expect, it, vi } from 'vitest'
import { JsonServerClientError } from '../../src/shared/api/json-server/client'
import {
  loginUser,
  LOGIN_USER_ERROR_CODE,
} from '../../src/features/login-user/model/login-user'

function createDependencies(overrides = {}) {
  const resources = overrides.resources ?? {
    users: {
      findByLoginIdentifier: vi.fn(),
    },
  }

  const credentialsStore = overrides.credentialsStore ?? {
    verifyCredential: vi.fn(),
  }

  const sessionGateway = overrides.sessionGateway ?? {
    setAuthenticatedSession: vi.fn(),
  }

  return { resources, credentialsStore, sessionGateway }
}

const ACTIVE_USER = {
  id: 'u_1',
  username: 'cinefilo',
  displayName: 'Cinéfilo',
  email: 'cinefilo@example.com',
  status: 'active',
  role: 'user',
}

describe('loginUser', () => {
  it('autentica por username canonicalizado e cria sessão somente após validar credencial', async () => {
    const deps = createDependencies()
    deps.resources.users.findByLoginIdentifier.mockResolvedValue(ACTIVE_USER)
    deps.credentialsStore.verifyCredential.mockReturnValue(true)

    const result = await loginUser({
      payload: {
        identifier: '  CINEFILO ',
        credential: 'credencial123',
      },
      ...deps,
    })

    expect(deps.resources.users.findByLoginIdentifier).toHaveBeenCalledWith(
      'cinefilo',
    )
    expect(deps.credentialsStore.verifyCredential).toHaveBeenCalledWith({
      userId: ACTIVE_USER.id,
      credential: 'credencial123',
      userStatus: 'active',
    })
    expect(deps.sessionGateway.setAuthenticatedSession).toHaveBeenCalledWith(
      ACTIVE_USER.id,
    )
    expect(result).toMatchObject({
      sessionMode: 'authenticated',
      redirectTo: '/profile',
      user: ACTIVE_USER,
    })
  })

  it('autentica por e-mail canonicalizado', async () => {
    const deps = createDependencies()
    deps.resources.users.findByLoginIdentifier.mockResolvedValue(ACTIVE_USER)
    deps.credentialsStore.verifyCredential.mockReturnValue(true)

    await loginUser({
      payload: {
        identifier: '  CINEFILO@EXAMPLE.COM ',
        credential: 'credencial123',
      },
      ...deps,
    })

    expect(deps.resources.users.findByLoginIdentifier).toHaveBeenCalledWith(
      'cinefilo@example.com',
    )
  })

  it('exige campos obrigatórios e não cria sessão com payload inválido', async () => {
    const deps = createDependencies()

    await expect(
      loginUser({
        payload: {
          identifier: '',
          credential: '',
        },
        ...deps,
      }),
    ).rejects.toMatchObject({
      code: LOGIN_USER_ERROR_CODE.VALIDATION_ERROR,
      fieldErrors: {
        identifier: expect.any(String),
        credential: expect.any(String),
      },
    })

    expect(deps.resources.users.findByLoginIdentifier).not.toHaveBeenCalled()
    expect(deps.sessionGateway.setAuthenticatedSession).not.toHaveBeenCalled()
  })

  it('retorna mensagem genérica para usuário inexistente, credencial inválida e conta desativada', async () => {
    const deps = createDependencies()

    deps.resources.users.findByLoginIdentifier.mockResolvedValueOnce(null)
    await expect(
      loginUser({
        payload: {
          identifier: 'inexistente',
          credential: 'credencial123',
        },
        ...deps,
      }),
    ).rejects.toMatchObject({
      code: LOGIN_USER_ERROR_CODE.INVALID_CREDENTIALS,
      message: 'Credenciais inválidas. Verifique seus dados e tente novamente.',
    })

    deps.resources.users.findByLoginIdentifier.mockResolvedValueOnce({
      ...ACTIVE_USER,
      status: 'disabled',
    })
    await expect(
      loginUser({
        payload: {
          identifier: 'desativado',
          credential: 'credencial123',
        },
        ...deps,
      }),
    ).rejects.toMatchObject({
      code: LOGIN_USER_ERROR_CODE.INVALID_CREDENTIALS,
      message: 'Credenciais inválidas. Verifique seus dados e tente novamente.',
    })

    deps.resources.users.findByLoginIdentifier.mockResolvedValueOnce(ACTIVE_USER)
    deps.credentialsStore.verifyCredential.mockReturnValueOnce(false)
    await expect(
      loginUser({
        payload: {
          identifier: 'cinefilo',
          credential: 'errada123',
        },
        ...deps,
      }),
    ).rejects.toMatchObject({
      code: LOGIN_USER_ERROR_CODE.INVALID_CREDENTIALS,
      message: 'Credenciais inválidas. Verifique seus dados e tente novamente.',
    })

    expect(deps.sessionGateway.setAuthenticatedSession).not.toHaveBeenCalled()
  })

  it('mapeia falha de rede como erro recuperável sem criar sessão', async () => {
    const deps = createDependencies({
      resources: {
        users: {
          findByLoginIdentifier: vi.fn().mockRejectedValue(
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
      loginUser({
        payload: {
          identifier: 'cinefilo',
          credential: 'credencial123',
        },
        ...deps,
      }),
    ).rejects.toMatchObject({
      code: LOGIN_USER_ERROR_CODE.NETWORK_ERROR,
      retryable: true,
    })

    expect(deps.sessionGateway.setAuthenticatedSession).not.toHaveBeenCalled()
  })
})
