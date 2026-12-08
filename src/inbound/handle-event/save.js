import {
  EVENT,
  COMMENT_EVENT,
  WARNING_EVENT,
  EXTERNAL_EVENT
} from '#/constants/event-types.js'
import { saveEvent } from './event.js'
import { saveComment } from './comment.js'
import { saveWarningEvent } from './warning.js'
import { saveExternalEvent } from './external-event.js'

export const save = async (event, eventType) => {
  switch (eventType) {
    case EVENT:
      await saveEvent(event)
      break
    case COMMENT_EVENT:
      await saveComment(event)
      break
    case WARNING_EVENT:
      await saveWarningEvent(event)
      break
    case EXTERNAL_EVENT:
      await saveExternalEvent(event)
      break
    default:
      throw new Error(`Unknown event type: ${eventType}`)
  }
}
