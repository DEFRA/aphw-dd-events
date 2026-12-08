# aphw-dd-events

Microservice to consume event updates from Dangerous Dogs Index and persist in event store.

```mermaid
flowchart LR
aphw-dd-events(CDP - aphw-dd-events)
topic-events[AWS SNS Topic - aphw_dd_events]
queue-events[AWS SQS Queue - aphw_dd_events]
topic-alert[AWS SNS Topic - aphw_dd_index_alert]
storage-events[MongoDB - events]
storage-comments[MongoDB - comments]
storage-warnings[MongoDB - warnings]
topic-events ==> queue-events
queue-events ==> aphw-dd-events
aphw-dd-events ==> storage-events
aphw-dd-events ==> storage-comments
aphw-dd-events ==> storage-warnings
aphw-dd-events ==> topic-alert
```

## Configuration

### AWS SQS / SNS

This service consumes events from an SQS queue subscribed to an SNS topic, and publishes alerts to an SNS topic. The
queue, topic and subscription are requested through the CDP Portal. CDP provisions the `-deadletter` queue
automatically.

| Name | Description |
| ---| --- |
| `EVENTS_QUEUE_URL` | SQS queue URL for events, e.g. `https://sqs.eu-west-2.amazonaws.com/<account>/aphw_dd_events` |
| `EVENTS_DEAD_LETTER_QUEUE_URL` | SQS dead letter queue URL for events |
| `ALERT_TOPIC_ARN` | SNS topic ARN for alerts |
| `SQS_ENDPOINT`, `SNS_ENDPOINT` | Provided by CDP. Overridden locally to point at Floci |
| `AWS_REGION`, `AWS_ACCOUNT` | Provided by CDP |

### Service authentication

Calls to the API are authenticated with CDP service-to-service JWTs.

| Name | Description |
| ---| --- |
| `SERVICE_AUTH_ENABLED` | Enable JWT verification. Can only be `false` when `CDP_ENVIRONMENT=local` |
| `SERVICE_AUTH_AUDIENCE` | Expected token audience |
| `SERVICE_AUTH_PORTAL_SERVICE` | CDP service name of the portal, granted all scopes |
| `SERVICE_AUTH_ENFORCEMENT_SERVICE` | CDP service name of enforcement, granted `Dog.Index.Enforcement` only |
| `CDP_JWT_JWKS_URI`, `CDP_JWT_ISSUER` | Provided by CDP |

### Message schemas

All message schemas are fully documented in an [AsyncAPI specification](docs/asyncapi.yaml).

## How to get an output

The output of this service is an entry or entries added to the MongoDB collections following receipt of a valid event
from the SQS queue.

Use the [AsyncAPI specification](docs/asyncapi.yaml) to obtain a test input and publish it to the SNS topic,
`aphw_dd_events`. Invalid events are sent to the dead letter queue.

Events can be viewed via the API (`GET /events`) or by querying the MongoDB collections directly.

- [Requirements](#requirements)
  - [Node.js](#nodejs)
- [Local development](#local-development)
  - [Setup](#setup)
  - [Development](#development)
  - [Testing](#testing)
  - [Production](#production)
  - [Npm scripts](#npm-scripts)
  - [Update dependencies](#update-dependencies)
  - [Formatting](#formatting)
    - [Windows prettier issue](#windows-prettier-issue)
- [API endpoints](#api-endpoints)
- [Development helpers](#development-helpers)
  - [MongoDB Locks](#mongodb-locks)
  - [Proxy](#proxy)
- [Docker](#docker)
  - [Development image](#development-image)
  - [Production image](#production-image)
  - [Docker Compose](#docker-compose)
  - [Dependabot](#dependabot)
  - [SonarCloud](#sonarcloud)
- [Licence](#licence)
  - [About the licence](#about-the-licence)

## Requirements

### Node.js

Please install [Node.js](http://nodejs.org/) `>= v26` and [npm](https://nodejs.org/) `>= v11`. You will find it
easier to use the Node Version Manager [nvm](https://github.com/creationix/nvm)

To use the correct version of Node.js for this application, via nvm:

```bash
cd aphw-dd-events
nvm use
```

## Local development

### Setup

Install application dependencies:

```bash
npm install
```

### Git hooks

Install git hooks (optional)

```bash
npm run git:hooks
```

### Development

To run the application in `development` mode run:

```bash
npm run dev
```

### Testing

To test the application run:

```bash
npm run test
```

### Production

To mimic the application running in `production` mode locally run:

```bash
npm start
```

### Npm scripts

All available Npm scripts can be seen in [package.json](./package.json).
To view them in your command line run:

```bash
npm run
```

### Update dependencies

To update dependencies use [npm-check-updates](https://github.com/raineorshine/npm-check-updates):

> The following script is a good start. Check out all the options on
> the [npm-check-updates](https://github.com/raineorshine/npm-check-updates)

```bash
ncu --interactive --format group
```

### Formatting

#### Windows prettier issue

If you are having issues with formatting of line breaks on Windows update your global git config by running:

```bash
git config --global core.autocrlf false
```

## API endpoints

| Endpoint                     | Description          |
| :--------------------------- | :------------------- |
| `GET: /health`               | Health               |
| `GET: /events`               | Get events           |
| `GET: /external-events`      | Get external events  |
| `GET: /users`                | Get pseudonym users  |
| `POST: /users`               | Create a user        |
| `DELETE: /users/<username>`  | Delete a user        |

## Development helpers

### MongoDB Locks

If you require a write lock for Mongo you can acquire it via `server.locker` or `request.locker`:

```javascript
async function doStuff(server) {
  const lock = await server.locker.lock('unique-resource-name')

  if (!lock) {
    // Lock unavailable
    return
  }

  try {
    // do stuff
  } finally {
    await lock.free()
  }
}
```

Keep it small and atomic.

You may use **using** for the lock resource management.
Note test coverage reports do not like that syntax.

```javascript
async function doStuff(server) {
  await using lock = await server.locker.lock('unique-resource-name')

  if (!lock) {
    // Lock unavailable
    return
  }

  // do stuff

  // lock automatically released
}
```

Helper methods are also available in `/src/helpers/mongo-lock.js`.

### Proxy

We are using forward-proxy which is set up by default. Services are automatically configured with the proxy environment variables when deployed.

Node.js 24 uses these variables to route outbound HTTP(S) requests through the proxy:

NODE_USE_ENV_PROXY=1
HTTPS_PROXY=...
NO_PROXY=...

No additional proxy configuration is required in the service.

## Docker

Build:

```bash
docker build --no-cache --tag aphw-dd-events .
```

Run:

```bash
docker run -e PORT=3001 -p 3001:3001 aphw-dd-events
```

### Docker Compose

A local environment with:

- Floci for AWS services (S3, SQS, SNS etc)
- MongoDB
- This service.
- A commented out frontend example.

```bash
docker compose up --build -d
```

Mock AWS resources can be created when Floci starts up by editing the scripts in `./compose/floci/start.d/`.
MongoDB records can also be created when Mongo starts by editing the scripts in `./compose/mongo/`.

### Dependabot

We have added an example dependabot configuration file to the repository. You can enable it by renaming
the [.github/example.dependabot.yml](.github/example.dependabot.yml) to `.github/dependabot.yml`

### SonarCloud

Instructions for setting up SonarCloud can be found in [sonar-project.properties](./sonar-project.properties)

## Licence

THIS INFORMATION IS LICENSED UNDER THE CONDITIONS OF THE OPEN GOVERNMENT LICENCE found at:

<http://www.nationalarchives.gov.uk/doc/open-government-licence/version/3>

The following attribution statement MUST be cited in your products and applications when using this information.

> Contains public sector information licensed under the Open Government license v3

### About the licence

The Open Government Licence (OGL) was developed by the Controller of Her Majesty's Stationery Office (HMSO) to enable
information providers in the public sector to license the use and re-use of their information under a common open
licence.

It is designed to encourage use and re-use of information freely and flexibly, with only a few conditions.
