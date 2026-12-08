#!/bin/bash

# Events queue (with dead letter queue), fed by the events SNS topic
aws sqs create-queue --queue-name aphw_dd_events-deadletter
aws sqs create-queue --queue-name aphw_dd_events \
  --attributes '{"RedrivePolicy":"{\"deadLetterTargetArn\":\"arn:aws:sqs:eu-west-2:000000000000:aphw_dd_events-deadletter\",\"maxReceiveCount\":\"3\"}"}'

aws sns create-topic --name aphw_dd_events
aws sns subscribe \
  --topic-arn arn:aws:sns:eu-west-2:000000000000:aphw_dd_events \
  --protocol sqs \
  --notification-endpoint arn:aws:sqs:eu-west-2:000000000000:aphw_dd_events \
  --attributes RawMessageDelivery=true

# Alert topic published to by this service
aws sns create-topic --name aphw_dd_index_alert
