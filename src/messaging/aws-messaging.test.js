import { mockClient } from 'aws-sdk-client-mock'
import { SendMessageCommand, SQSClient } from '@aws-sdk/client-sqs'
import { PublishCommand, SNSClient } from '@aws-sdk/client-sns'
import { deadLetterMessage } from '#/messaging/receiver.js'
import { sendAlert } from '#/messaging/send-alert.js'
import { ALERT } from '#/constants/message-types.js'

const sqsMock = mockClient(SQSClient)
const snsMock = mockClient(SNSClient)

describe('AWS messaging', () => {
  beforeEach(() => {
    sqsMock.reset()
    snsMock.reset()
  })

  test('deadLetterMessage forwards the body and attributes with a failure reason', async () => {
    sqsMock.on(SendMessageCommand).resolves({})

    await deadLetterMessage(
      {
        Body: '{"a":1}',
        MessageAttributes: { x: { DataType: 'String', StringValue: 'y' } }
      },
      'bad event'
    )

    const input = sqsMock.commandCalls(SendMessageCommand)[0].args[0].input
    expect(input.MessageBody).toBe('{"a":1}')
    expect(input.MessageAttributes.x.StringValue).toBe('y')
    expect(input.MessageAttributes.failureReason.StringValue).toBe('bad event')
  })

  test('sendAlert publishes an alert message to SNS', async () => {
    snsMock.on(PublishCommand).resolves({})

    await sendAlert({ message: 'hello' })

    const input = snsMock.commandCalls(PublishCommand)[0].args[0].input
    expect(JSON.parse(input.Message)).toEqual({ message: 'hello' })
    expect(input.MessageAttributes.type.StringValue).toBe(ALERT)
  })
})
