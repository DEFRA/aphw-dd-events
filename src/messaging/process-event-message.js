import { VALIDATION } from '#/constants/errors.js'
import { processEvent } from '#/inbound/process-event.js'
import { validateEvent } from '#/messaging/validate-event.js'
import { createLogger } from '#/common/helpers/logging/logger.js'

const logger = createLogger()

/**
 * Resolving acknowledges (deletes) the message. Rejecting leaves it on the queue so
 * SQS redelivers it and eventually redrives it to the DLQ. Validation failures are
 * sent to the DLQ straight away as retrying cannot succeed.
 */
export const processEventMessage = async (message, deadLetterMessage) => {
  const event = message.body

  try {
    logger.info(`Event received: ${event?.type} ${event?.id}`)
    validateEvent(event)
    await processEvent(event)
  } catch (err) {
    logger.error(err, 'Unable to process event')

    if (err.category === VALIDATION) {
      await deadLetterMessage(message, err.message)
      return
    }

    throw err
  }
}
