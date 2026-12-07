import { APIError, type CollectionBeforeChangeHook, type Field } from 'payload'
import { BUSINESS_TIME_ZONE } from '@/config/locales'
import { isScheduleOrdered } from './schedule'

const timezone = {
  defaultTimezone: BUSINESS_TIME_ZONE,
  supportedTimezones: [{ label: 'Marrakech', value: BUSINESS_TIME_ZONE }],
}

const date = { pickerAppearance: 'dayAndTime' as const, displayFormat: 'dd/MM/yyyy HH:mm' }

export const scheduleFields = (): Field[] => [
  {
    type: 'row',
    fields: [
      { name: 'startsAt', label: 'Début', type: 'date', index: true, timezone, admin: { date } },
      { name: 'endsAt', label: 'Fin', type: 'date', index: true, timezone, admin: { date } },
    ],
  },
]

export const requireOrderedSchedule: CollectionBeforeChangeHook = ({ data, originalDoc }) => {
  const merged = { ...originalDoc, ...data }
  if (!isScheduleOrdered({ startsAt: merged.startsAt ?? null, endsAt: merged.endsAt ?? null })) {
    throw new APIError(
      'La date de fin doit être postérieure à la date de début.',
      400,
      undefined,
      true,
    )
  }
  return data
}
