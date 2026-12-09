import type { AccountError, SignupField } from '@/domains/customers/customerSchemas'
import type { Messages } from '@/messages'

type AccountText = Messages['account']

export function messageForError(error: AccountError, text: AccountText): string {
  const messages: Record<AccountError, string> = {
    'invalid-form': text.errors.summary,
    'email-taken': text.errors.emailTaken,
    'invalid-credentials': text.errors.invalidCredentials,
    'too-many-requests': text.errors.tooMany,
    'server-error': text.errors.failed,
  }
  return messages[error]
}

export function fieldError(
  fields: readonly SignupField[],
  field: SignupField,
  text: AccountText,
): string | null {
  return fields.includes(field) ? text.errors[field] : null
}

export function focusFirstInvalid(form: HTMLFormElement | null): void {
  requestAnimationFrame(() => {
    form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  })
}
