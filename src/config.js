import convict from 'convict'
import convictFormatWithValidator from 'convict-format-with-validator'

import { convictValidateMongoUri } from '#/common/helpers/convict/validate-mongo-uri.js'

convict.addFormat(convictValidateMongoUri)
convict.addFormats(convictFormatWithValidator)

const isProduction = process.env.NODE_ENV === 'production'
const isTest = process.env.NODE_ENV === 'test'

export const config = convict({
  serviceVersion: {
    doc: 'The service version, this variable is injected into your docker container in CDP environments',
    format: String,
    nullable: true,
    default: null,
    env: 'SERVICE_VERSION'
  },
  host: {
    doc: 'The IP address to bind',
    format: 'ipaddress',
    default: '0.0.0.0',
    env: 'HOST'
  },
  port: {
    doc: 'The port to bind',
    format: 'port',
    default: 3001,
    env: 'PORT'
  },
  serviceName: {
    doc: 'Api Service Name',
    format: String,
    default: 'aphw-dd-events'
  },
  cdpEnvironment: {
    doc: 'The CDP environment the app is running in. With the addition of "local" for local development',
    format: [
      'local',
      'infra-dev',
      'management',
      'dev',
      'test',
      'perf-test',
      'ext-test',
      'prod'
    ],
    default: 'local',
    env: 'ENVIRONMENT'
  },
  log: {
    isEnabled: {
      doc: 'Is logging enabled',
      format: Boolean,
      default: !isTest,
      env: 'LOG_ENABLED'
    },
    level: {
      doc: 'Logging level',
      format: ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'],
      default: 'info',
      env: 'LOG_LEVEL'
    },
    format: {
      doc: 'Format to output logs in',
      format: ['ecs', 'pino-pretty'],
      default: isProduction ? 'ecs' : 'pino-pretty',
      env: 'LOG_FORMAT'
    },
    redact: {
      doc: 'Log paths to redact',
      format: Array,
      default: isProduction
        ? ['req.headers.authorization', 'req.headers.cookie', 'res.headers']
        : ['req', 'res', 'responseTime']
    }
  },
  mongo: {
    mongoUrl: {
      doc: 'URI for mongodb',
      format: String,
      default: 'mongodb://127.0.0.1:27017/',
      env: 'MONGO_URI'
    },
    databaseName: {
      doc: 'database for mongodb',
      format: String,
      default: 'aphw-dd-events',
      env: 'MONGO_DATABASE'
    },
    collections: {
      events: {
        doc: 'Collection for audit events',
        format: String,
        default: 'events',
        env: 'MONGO_COLLECTION_EVENTS'
      },
      externalEvents: {
        doc: 'Collection for external (police) view events',
        format: String,
        default: 'externalevents',
        env: 'MONGO_COLLECTION_EXTERNAL_EVENTS'
      },
      comments: {
        doc: 'Collection for comment events',
        format: String,
        default: 'comments',
        env: 'MONGO_COLLECTION_COMMENTS'
      },
      warnings: {
        doc: 'Collection for warning events',
        format: String,
        default: 'warnings',
        env: 'MONGO_COLLECTION_WARNINGS'
      },
      pseudonyms: {
        doc: 'Collection for user pseudonyms',
        format: String,
        default: 'pseudonyms',
        env: 'MONGO_COLLECTION_PSEUDONYMS'
      }
    },
    mongoOptions: {
      retryWrites: {
        doc: 'Enable Mongo write retries, overrides mongo URI when set.',
        format: Boolean,
        default: null,
        nullable: true,
        env: 'MONGO_RETRY_WRITES'
      },
      readPreference: {
        doc: 'Mongo read preference, overrides mongo URI when set.',
        format: [
          'primary',
          'primaryPreferred',
          'secondary',
          'secondaryPreferred',
          'nearest'
        ],
        default: null,
        nullable: true,
        env: 'MONGO_READ_PREFERENCE'
      }
    }
  },
  aws: {
    region: {
      doc: 'AWS region',
      format: String,
      default: 'eu-west-2',
      env: 'AWS_REGION'
    },
    sqsEndpoint: {
      doc: 'SQS endpoint. Provided by CDP; override only for local development (floci)',
      format: String,
      nullable: true,
      default: null,
      env: 'SQS_ENDPOINT'
    },
    snsEndpoint: {
      doc: 'SNS endpoint. Provided by CDP; override only for local development (floci)',
      format: String,
      nullable: true,
      default: null,
      env: 'SNS_ENDPOINT'
    },
    account: {
      doc: 'AWS account id of the environment, provided by CDP. Used to validate the caller role ARN',
      format: String,
      nullable: true,
      default: null,
      env: 'AWS_ACCOUNT'
    }
  },
  messaging: {
    eventsQueueUrl: {
      doc: 'SQS queue URL subscribed to the events SNS topic',
      format: String,
      nullable: true,
      default: null,
      env: 'EVENTS_QUEUE_URL'
    },
    eventsDeadLetterQueueUrl: {
      doc: 'SQS dead letter queue URL for the events queue',
      format: String,
      nullable: true,
      default: null,
      env: 'EVENTS_DEAD_LETTER_QUEUE_URL'
    },
    alertTopicArn: {
      doc: 'SNS topic ARN that alerts are published to',
      format: String,
      nullable: true,
      default: null,
      env: 'ALERT_TOPIC_ARN'
    },
    waitTimeSeconds: {
      doc: 'SQS long polling wait time in seconds',
      format: 'nat',
      default: 20,
      env: 'EVENTS_QUEUE_WAIT_TIME_SECONDS'
    },
    visibilityTimeout: {
      doc: 'SQS visibility timeout in seconds, must exceed the longest handler',
      format: 'nat',
      default: 60,
      env: 'EVENTS_QUEUE_VISIBILITY_TIMEOUT'
    },
    pollingCompleteWaitTimeMs: {
      doc: 'Time to wait for in-flight handlers on shutdown',
      format: 'nat',
      default: 5000,
      env: 'EVENTS_QUEUE_POLLING_COMPLETE_WAIT_MS'
    },
    isEnabled: {
      doc: 'Consume the events queue',
      format: Boolean,
      default: !isTest,
      env: 'MESSAGING_ENABLED'
    }
  },
  serviceAuth: {
    enabled: {
      doc: 'Enable service-to-service JWT authentication. Can only be disabled when cdpEnvironment is local',
      format: Boolean,
      default: true,
      env: 'SERVICE_AUTH_ENABLED'
    },
    jwksUri: {
      doc: 'JWKS endpoint for verifying service JWTs (CDP_JWT_JWKS_URI)',
      format: String,
      nullable: true,
      default: null,
      env: 'CDP_JWT_JWKS_URI'
    },
    issuer: {
      doc: 'Expected JWT issuer (CDP_JWT_ISSUER)',
      format: String,
      nullable: true,
      default: null,
      env: 'CDP_JWT_ISSUER'
    },
    audience: {
      doc: 'Expected JWT audience, the name of this service',
      format: String,
      default: 'aphw-dd-events',
      env: 'SERVICE_AUTH_AUDIENCE'
    },
    portalService: {
      doc: 'Name of the portal service, granted all scopes',
      format: String,
      default: 'aphw-dd-portal',
      env: 'SERVICE_AUTH_PORTAL_SERVICE'
    },
    enforcementService: {
      doc: 'Name of the enforcement service, granted the enforcement scope only',
      format: String,
      default: 'aphw-dd-enforcement',
      env: 'SERVICE_AUTH_ENFORCEMENT_SERVICE'
    }
  },
  httpProxy: {
    doc: 'HTTP Proxy URL',
    format: String,
    nullable: true,
    default: null,
    env: 'HTTP_PROXY'
  },
  tracing: {
    header: {
      doc: 'CDP tracing header name',
      format: String,
      default: 'x-cdp-request-id',
      env: 'TRACING_HEADER'
    }
  }
})

config.validate({ allowed: 'strict' })
