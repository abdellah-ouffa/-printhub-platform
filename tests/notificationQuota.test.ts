import { describe, expect, it } from 'vitest'
import { classifyFailure } from '@/domains/notifications/smtpOutcome'

const HOURLY_REPLY =
  '550 Domain printhub.example has exceeded the max emails per hour (10/10 (100%)) allowed.  Message discarded.'
const FAILURES_REPLY =
  '550 Domain printhub.example has exceeded the max defers and failures per hour (5/5 (100%)) allowed. Message discarded.'

const quotaAtRecipient = (to: string[]) =>
  Object.assign(new Error('Can not send mail to all recipients'), {
    code: 'EENVELOPE',
    responseCode: 550,
    response: HOURLY_REPLY,
    rejected: to,
    rejectedErrors: to.map((recipient) =>
      Object.assign(new Error('Recipient command failed'), {
        code: 'EENVELOPE',
        responseCode: 550,
        response: HOURLY_REPLY,
        recipient,
      }),
    ),
  })

describe('provider quota replies', () => {
  it('recognises documented hourly limits separately from other refusals', () => {
    expect(classifyFailure(quotaAtRecipient(['a@example.test']))).toEqual({
      transient: true,
      code: 'provider-quota',
    })
    expect(
      classifyFailure({ code: 'EMESSAGE', responseCode: 550, response: FAILURES_REPLY }),
    ).toEqual({ transient: true, code: 'provider-quota' })
    expect(
      classifyFailure({ code: 'EMESSAGE', responseCode: 451, response: `451 ${HOURLY_REPLY}` }),
    ).toEqual({ transient: true, code: 'provider-quota' })
  })

  it('keeps unrelated permanent replies permanent', () => {
    const cases = [
      [
        550,
        '550 5.1.1 <a@example.test>: Recipient address rejected: User unknown',
        'recipient-rejected',
      ],
      [535, '535 Incorrect authentication data', 'authentication'],
      [554, '554 5.7.1 Message rejected as spam', 'message-rejected'],
      [552, '552 Mailbox quota exceeded for this recipient', 'message-rejected'],
    ] as const
    for (const [responseCode, response, code] of cases) {
      expect(classifyFailure({ code: 'EENVELOPE', responseCode, response })).toEqual({
        transient: false,
        code,
      })
    }
    expect(
      classifyFailure({ code: 'EENVELOPE', responseCode: 421, response: '421 Too busy' }),
    ).toEqual({
      transient: true,
      code: 'temporary-refusal',
    })
  })
})
