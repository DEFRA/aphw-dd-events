import { eventSchema } from '#/messaging/event-schema.js'
import { VALIDATION } from '#/constants/errors.js'

export const validateEvent = (event) => {
  const validationResult = eventSchema.validate(event, {
    abortEarly: false,
    allowUnknown: true
  })
  if (validationResult.error) {
    const error = new Error(
      `Event is invalid, ${validationResult.error.message}`
    )
    error.category = VALIDATION
    throw error
  }
}
