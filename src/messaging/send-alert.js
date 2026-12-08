import { PublishCommand } from '@aws-sdk/client-sns'
import { config } from '#/config.js'
import { createLogger } from '#/common/helpers/logging/logger.js'
import { getSnsClient } from '#/messaging/clients.js'
import { createMessage } from '#/messaging/create-message.js'

const logger = createLogger()

export const sendAlert = async (body) => {
  const message = createMessage(body)

  await getSnsClient().send(
    new PublishCommand({
      TopicArn: config.get('messaging.alertTopicArn'),
      Message: JSON.stringify(message.body),
      MessageAttributes: {
        type: { DataType: 'String', StringValue: message.type },
        source: { DataType: 'String', StringValue: message.source }
      }
    })
  )

  logger.info('Request for alert sent')
}
