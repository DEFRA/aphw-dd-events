import { config } from '#/config.js'
import { createEventsConsumer } from '#/messaging/receiver.js'
import { destroyClients } from '#/messaging/clients.js'

export const messaging = {
  plugin: {
    name: 'messaging',
    register: (server) => {
      server.events.on('stop', () => {
        server.logger.info('Closing SQS and SNS clients')
        destroyClients()
      })

      if (!config.get('messaging.isEnabled')) {
        server.logger.info('Messaging disabled, not consuming events queue')
        return
      }

      const consumer = createEventsConsumer()

      server.events.on('start', () => {
        consumer.start()
        server.logger.info('Events consumer started')
      })

      // 'closing' fires before 'stop', so polling ends before the clients are destroyed
      server.events.on('closing', () => {
        consumer.stop()
        server.logger.info('Events consumer stopped')
      })
    }
  }
}
