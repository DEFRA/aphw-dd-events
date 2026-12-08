import { getPseudonyms, addUser, removeUser } from '#/repos/pseudonyms.js'
import { ResourceNotFoundError } from '#/errors/resource-not-found-error.js'
import { DuplicateResourceError } from '#/errors/duplicate-resource-error.js'
import { getCallingUser } from '#/auth/get-user.js'
import { scopes } from '#/constants/auth.js'

export const users = [
  {
    method: 'GET',
    path: '/users',
    options: {
      auth: { scope: [scopes.admin] },
      handler: async (_request, h) => {
        const result = await getPseudonyms()

        return h.response({ users: result }).code(200)
      }
    }
  },
  {
    method: 'POST',
    path: '/users',
    options: {
      auth: { scope: [scopes.admin] },
      handler: async (request, h) => {
        if (!request.payload?.username || !request.payload?.pseudonym) {
          return h.response().code(400)
        }

        try {
          const result = await addUser(request.payload, getCallingUser(request))

          return h.response(result).code(200)
        } catch (e) {
          if (e instanceof DuplicateResourceError) {
            return h
              .response({
                error: e.message,
                message: e.message,
                statusCode: 409
              })
              .code(409)
          }
          throw e
        }
      }
    }
  },
  {
    method: 'DELETE',
    path: '/users/{username}',
    options: {
      auth: { scope: [scopes.admin] },
      handler: async (request, h) => {
        try {
          await removeUser(request.params.username, getCallingUser(request))
        } catch (e) {
          if (e instanceof ResourceNotFoundError) {
            return h.response(e.message).code(404)
          }
          throw e
        }

        return h.response().code(204)
      }
    }
  }
]
