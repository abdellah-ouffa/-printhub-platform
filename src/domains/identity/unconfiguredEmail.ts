import type { EmailAdapter } from 'payload'

export const unconfiguredEmail: EmailAdapter = ({ payload }) => ({
  name: 'unconfigured',
  defaultFromAddress: 'no-reply@printhub.test',
  defaultFromName: 'PrintHub',
  sendEmail: async () => {
    payload.logger.warn('Email delivery is not configured: the message was not sent.')
  },
})
