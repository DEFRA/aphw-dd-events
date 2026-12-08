import { WARNING_IDENTIFIER } from '#/constants/warning-identifier.js'

export const getWarningType = (eventType) => {
  return eventType.split(WARNING_IDENTIFIER)[1]
}
