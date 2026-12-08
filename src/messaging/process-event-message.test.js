import { vi } from 'vitest'

vi.mock('#/inbound/process-event.js', () => ({ processEvent: vi.fn() }))

const { processEvent } = await import('#/inbound/process-event.js')
const { processEventMessage } =
  await import('#/messaging/process-event-message.js')

const validEvent = {
  specversion: '1.0',
  type: 'uk.gov.defra.ddi.event.activity',
  source: 'aphw-ddi-portal',
  id: '3d8e44f5-8f38-497c-844f-825c3d7ff13d',
  time: '2024-07-23T08:39:05.824Z',
  data: {}
}

describe('processEventMessage', () => {
  const deadLetter = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  test('processes a valid event', async () => {
    await processEventMessage({ body: validEvent }, deadLetter)

    expect(processEvent).toHaveBeenCalledWith(validEvent)
    expect(deadLetter).not.toHaveBeenCalled()
  })

  test('dead letters an invalid event without processing it', async () => {
    const message = { body: { ...validEvent, id: 'not-a-uuid' } }

    await processEventMessage(message, deadLetter)

    expect(processEvent).not.toHaveBeenCalled()
    expect(deadLetter).toHaveBeenCalledWith(
      message,
      expect.stringContaining('Event is invalid')
    )
  })

  test('rethrows unexpected errors so the message is redelivered', async () => {
    processEvent.mockRejectedValueOnce(new Error('db down'))

    await expect(
      processEventMessage({ body: validEvent }, deadLetter)
    ).rejects.toThrow('db down')
    expect(deadLetter).not.toHaveBeenCalled()
  })
})
