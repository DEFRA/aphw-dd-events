import {
  EVENT_PREFIX,
  PURGE_EVENT_PREFIX,
  COMMENT_EVENT_PREFIX,
  WARNING_EVENT_PREFIX,
  EXTERNAL_EVENT_PREFIX
} from '#/constants/event-prefixes.js'
import {
  EVENT,
  COMMENT_EVENT,
  WARNING_EVENT,
  PERMANENT_DELETE_EVENT,
  EXTERNAL_EVENT
} from '#/constants/event-types.js'

export const getParentEventType = (type) => {
  if (type.startsWith(EVENT_PREFIX)) {
    return EVENT
  } else if (type.startsWith(COMMENT_EVENT_PREFIX)) {
    return COMMENT_EVENT
  } else if (type.startsWith(WARNING_EVENT_PREFIX)) {
    return WARNING_EVENT
  } else {
    throw new Error(`Unknown event type: ${type}`)
  }
}

export const getEventType = (type) => {
  if (type.startsWith(PURGE_EVENT_PREFIX)) {
    return PERMANENT_DELETE_EVENT
  } else if (type.startsWith(EXTERNAL_EVENT_PREFIX)) {
    return EXTERNAL_EVENT
  }
  return getParentEventType(type)
}

export const getSaveEventType = (eventType) => {
  if (eventType.startsWith(PERMANENT_DELETE_EVENT)) {
    return EVENT
  } else if (eventType.startsWith(EXTERNAL_EVENT)) {
    return EXTERNAL_EVENT
  }
  return eventType
}
