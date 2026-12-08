import { ALERT } from '#/constants/message-types.js'
import { SOURCE } from '#/constants/source.js'

export const createMessage = (body) => {
  return {
    body,
    type: ALERT,
    source: SOURCE
  }
}
