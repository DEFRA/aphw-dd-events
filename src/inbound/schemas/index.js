import Joi from 'joi'

const messageSchema = Joi.object({
  message: Joi.string().required()
})

export const eventDataSchemas = {
  event: messageSchema,
  comment: messageSchema,
  warning: messageSchema
}
