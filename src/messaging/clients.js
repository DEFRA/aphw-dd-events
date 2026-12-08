import { SQSClient } from '@aws-sdk/client-sqs'
import { SNSClient } from '@aws-sdk/client-sns'
import { config } from '#/config.js'

const clientOptions = (endpoint) => ({
  region: config.get('aws.region'),
  ...(endpoint ? { endpoint } : {})
})

let sqsClient
let snsClient

export const getSqsClient = () => {
  sqsClient ??= new SQSClient(clientOptions(config.get('aws.sqsEndpoint')))
  return sqsClient
}

export const getSnsClient = () => {
  snsClient ??= new SNSClient(clientOptions(config.get('aws.snsEndpoint')))
  return snsClient
}

export const destroyClients = () => {
  sqsClient?.destroy()
  snsClient?.destroy()
  sqsClient = undefined
  snsClient = undefined
}
