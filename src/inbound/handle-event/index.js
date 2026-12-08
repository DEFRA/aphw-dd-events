import { PERMANENT_DELETE_EVENT } from '#/constants/event-types.js'
import { save } from './save.js'
import { purgeEventRecords } from './purge-event-records.js'
import { getSaveEventType } from '../get-event-type.js'

export const handleEvent = async (event, eventType) => {
  if (eventType === PERMANENT_DELETE_EVENT) {
    await purgeEventRecords(event)
  }
  await save(event, getSaveEventType(eventType))
}
