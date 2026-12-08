const headers = { 'ddi-username': 'admin@test.com', 'ddi-displayname': 'Admin' }

describe('routes', () => {
  let server
  let clearTestDb

  beforeAll(async () => {
    // Dynamic imports needed due to config being updated by vitest-mongodb
    const { createServer } = await import('#/server.js')
    ;({ clearTestDb } = await import('#/test-helpers/db.js'))

    server = await createServer()
    await server.initialize()
  })

  afterAll(async () => {
    await server.stop()
  })

  beforeEach(async () => {
    await clearTestDb(server.db)
  })

  test('GET /health', async () => {
    const res = await server.inject('/health')
    expect(res.statusCode).toBe(200)
  })

  test('GET /events requires pks', async () => {
    expect((await server.inject('/events')).statusCode).toBe(400)
    const res = await server.inject('/events?pks=ED1')
    expect(res.statusCode).toBe(200)
    expect(res.result).toEqual({ events: [] })
  })

  test('users lifecycle: create, duplicate, list, delete, not found', async () => {
    const payload = { username: 'a@test.com', pseudonym: 'Alpha' }

    expect(
      (await server.inject({ method: 'POST', url: '/users', payload, headers }))
        .statusCode
    ).toBe(200)
    expect(
      (await server.inject({ method: 'POST', url: '/users', payload, headers }))
        .statusCode
    ).toBe(409)
    expect(
      (
        await server.inject({
          method: 'POST',
          url: '/users',
          payload: {},
          headers
        })
      ).statusCode
    ).toBe(400)

    const list = await server.inject('/users')
    expect(list.result.users).toHaveLength(1)

    expect(
      (
        await server.inject({
          method: 'DELETE',
          url: '/users/a@test.com',
          headers
        })
      ).statusCode
    ).toBe(204)
    expect(
      (
        await server.inject({
          method: 'DELETE',
          url: '/users/a@test.com',
          headers
        })
      ).statusCode
    ).toBe(404)
  })

  test('GET /external-events validates the query', async () => {
    expect(
      (await server.inject('/external-events?queryType=bad&pks=x')).statusCode
    ).toBe(400)
    const res = await server.inject('/external-events?queryType=dog&pks=ED1')
    expect(res.statusCode).toBe(200)
    expect(res.result).toEqual({ results: [] })
  })
})
