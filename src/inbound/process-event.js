import { WARNING_EVENT } from '#/constants/event-types.js'
import { getParentEventType, getEventType } from './get-event-type.js'
import { validateEventData } from './validate-event-data.js'
import { sendAlert } from '#/messaging/send-alert.js'
import { handleEvent } from './handle-event/index.js'

export const processEvent = async (event) => {
  const eventType = getParentEventType(event.type)
  validateEventData(event.data, eventType)

  await handleEvent(event, getEventType(event.type))

  if (eventType === WARNING_EVENT) {
    await sendAlert(event)
  }
}
