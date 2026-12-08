import { SendMessageCommand } from '@aws-sdk/client-sqs'
import { Consumer } from 'sqs-consumer'
import { config } from '#/config.js'
import { createLogger } from '#/common/helpers/logging/logger.js'
import { getSqsClient } from '#/messaging/clients.js'
import { processEventMessage } from '#/messaging/process-event-message.js'

const logger = createLogger()
const MAX_ATTRIBUTE_LENGTH = 256

export const deadLetterMessage = async (
  message,
  reason = 'Validation failure'
) => {
  const attributes = { ...(message.MessageAttributes ?? {}) }
  attributes.failureReason = {
    DataType: 'String',
    StringValue: String(reason).slice(0, MAX_ATTRIBUTE_LENGTH)
  }

  await getSqsClient().send(
    new SendMessageCommand({
      QueueUrl: config.get('messaging.eventsDeadLetterQueueUrl'),
      MessageBody: message.Body,
      MessageAttributes: attributes
    })
  )
}

const handleMessage = async (sqsMessage) => {
  let body
  try {
    body = JSON.parse(sqsMessage.Body)
  } catch (err) {
    logger.error(err, 'Unable to parse event message body')
    await deadLetterMessage(sqsMessage, 'Message body is not valid JSON')
    return
  }

  await processEventMessage(
    { body, messageId: sqsMessage.MessageId },
    (_message, reason) => deadLetterMessage(sqsMessage, reason)
  )
}

export const createEventsConsumer = () => {
  const consumer = Consumer.create({
    queueUrl: config.get('messaging.eventsQueueUrl'),
    sqs: getSqsClient(),
    handleMessage,
    messageAttributeNames: ['All'],
    waitTimeSeconds: config.get('messaging.waitTimeSeconds'),
    visibilityTimeout: config.get('messaging.visibilityTimeout'),
    pollingCompleteWaitTimeMs: config.get('messaging.pollingCompleteWaitTimeMs')
  })

  consumer.on('error', (err) => logger.error(err, 'Events consumer error'))
  consumer.on('processing_error', (err) =>
    logger.error(err, 'Events consumer processing error')
  )
  consumer.on('timeout_error', (err) =>
    logger.error(err, 'Events consumer timeout')
  )

  return consumer
}
