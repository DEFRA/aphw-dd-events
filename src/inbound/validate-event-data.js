import { VALIDATION } from '#/constants/errors.js'
import { eventDataSchemas } from './schemas/index.js'

export const validateEventData = (eventData, eventType) => {
  const schema = eventDataSchemas[eventType]
  const validationResult = schema.validate(eventData, {
    abortEarly: false,
    allowUnknown: true
  })
  if (validationResult.error) {
    const error = new Error(
      `Event data is invalid, ${validationResult.error.message}`
    )
    error.category = VALIDATION
    throw error
  }
}
