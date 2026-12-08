import { validateToken } from '#/plugins/service-auth.js'
import { config } from '#/config.js'
import { scopes } from '#/constants/auth.js'

const arn = (service, account = '123456789012') =>
  `arn:aws:iam::${account}:role/${service}`
const token = (sub) => ({ decoded: { payload: { sub } } })

describe('service auth', () => {
  afterEach(() => {
    config.set('aws.account', null)
  })

  test('portal gets all scopes', () => {
    expect(validateToken(token(arn('aphw-dd-portal')))).toEqual({
      isValid: true,
      credentials: { service: 'aphw-dd-portal', scope: scopes.all }
    })
  })

  test('enforcement only gets the enforcement scope', () => {
    expect(validateToken(token(arn('aphw-dd-enforcement')))).toEqual({
      isValid: true,
      credentials: {
        service: 'aphw-dd-enforcement',
        scope: [scopes.enforcement]
      }
    })
  })

  test('rejects a role from a different AWS account', () => {
    config.set('aws.account', '123456789012')

    expect(validateToken(token(arn('aphw-dd-portal'))).isValid).toBe(true)
    expect(
      validateToken(token(arn('aphw-dd-portal', '999999999999'))).isValid
    ).toBe(false)
  })

  test('rejects unknown services, bare names and malformed subjects', () => {
    expect(validateToken(token(arn('someone-else'))).isValid).toBe(false)
    expect(validateToken(token(arn('constructor'))).isValid).toBe(false)
    expect(validateToken(token('aphw-dd-portal')).isValid).toBe(false)
    expect(validateToken(token('x/aphw-dd-portal')).isValid).toBe(false)
    expect(validateToken({ decoded: { payload: {} } }).isValid).toBe(false)
  })
})
