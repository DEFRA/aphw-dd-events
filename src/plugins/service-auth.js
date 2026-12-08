import Jwt from '@hapi/jwt'
import { config } from '#/config.js'
import { scopes } from '#/constants/auth.js'

const STRATEGY = 'service-jwt'

const serviceScopes = () => ({
  [config.get('serviceAuth.portalService')]: scopes.all,
  [config.get('serviceAuth.enforcementService')]: [scopes.enforcement]
})

export const scopesForService = (serviceName) => {
  const map = serviceScopes()
  return Object.hasOwn(map, serviceName) ? map[serviceName] : undefined
}

// CDP subjects look like arn:aws:iam::<AWS_ACCOUNT>:role/<service-name>
export const serviceFromSubject = (sub) => {
  const match = /^arn:aws:iam::(\d+):role\/([^/]+)$/.exec(String(sub ?? ''))
  if (!match) {
    return undefined
  }
  const account = config.get('aws.account')
  return !account || match[1] === account ? match[2] : undefined
}

export const validateToken = (artifacts) => {
  const serviceName = serviceFromSubject(artifacts.decoded.payload.sub)
  const scope = scopesForService(serviceName)

  if (!scope) {
    return { isValid: false }
  }

  return { isValid: true, credentials: { service: serviceName, scope } }
}

const registerLocalBypass = (server) => {
  if (config.get('cdpEnvironment') !== 'local') {
    throw new Error(
      'Service auth can only be disabled when CDP_ENVIRONMENT is local'
    )
  }

  server.auth.scheme('local-bypass', () => ({
    authenticate: (_request, h) =>
      h.authenticated({ credentials: { service: 'local', scope: scopes.all } })
  }))
  server.auth.strategy(STRATEGY, 'local-bypass')
}

export const serviceAuth = {
  plugin: {
    name: 'service-auth',
    register: async (server) => {
      if (!config.get('serviceAuth.enabled')) {
        registerLocalBypass(server)
        server.auth.default(STRATEGY)
        return
      }

      await server.register(Jwt)

      server.auth.strategy(STRATEGY, 'jwt', {
        keys: { uri: config.get('serviceAuth.jwksUri'), algorithms: ['RS256'] },
        verify: {
          aud: config.get('serviceAuth.audience'),
          iss: config.get('serviceAuth.issuer'),
          sub: false,
          nbf: true,
          exp: true,
          maxAgeSec: 3600,
          timeSkewSec: 15
        },
        validate: validateToken
      })
      server.auth.default(STRATEGY)
    }
  }
}
