import type { AdminLanguage } from './copy'

type StateKey =
  | 'queued'
  | 'processing'
  | 'sending'
  | 'accepted'
  | 'retry'
  | 'failed'
  | 'blocked'
  | 'held'
  | 'cancelled'

export type NotificationCopy = {
  title: string
  recipient: string
  states: Record<StateKey, string>
  problems: Record<string, string>
  attempts: string
  nextAttempt: string
  acceptedAt: string
  acceptedNote: string
  noEvent: string
  routingDisabled: string
  routingUnrouted: string
  deliveryDisabled: string
  deliveryIncomplete: string
  alertsOff: string
  retry: string
  send: string
  retrying: string
  retried: string
  retryErrors: Record<string, string> & { default: string }
}

const fr: NotificationCopy = {
  title: 'Alerte e-mail à l’équipe',
  recipient: 'Destinataire {number}',
  states: {
    queued: 'En attente d’envoi',
    processing: 'Envoi en cours',
    sending: 'Envoi en cours',
    accepted: 'Acceptée par le serveur d’envoi',
    retry: 'Nouvel essai prévu',
    failed: 'Échec',
    blocked: 'Bloquée par la configuration',
    held: 'En pause',
    cancelled: 'Annulée',
  },
  problems: {
    connection: 'serveur d’envoi injoignable',
    timeout: 'délai dépassé',
    tls: 'connexion sécurisée refusée',
    authentication: 'identifiants d’envoi refusés',
    'recipient-rejected': 'adresse refusée par le serveur',
    'message-rejected': 'message refusé par le serveur',
    'temporary-refusal': 'refus temporaire du serveur',
    unconfirmed: 'résultat inconnu, vérifiez la boîte avant de relancer',
    interrupted: 'envoi interrompu',
    unknown: 'erreur inattendue',
    'quota-wait': 'limite d’envoi horaire atteinte',
    'provider-quota': 'limite du fournisseur d’envoi atteinte',
    'not-allowlisted': 'adresse non autorisée sur ce serveur',
    'invalid-recipient': 'adresse invalide',
    'notifications-disabled': 'alertes désactivées',
    'delivery-disabled': 'envoi non configuré',
    'recipient-removed': 'destinataire retiré des réglages',
    'enquiry-deleted': 'demande supprimée',
  },
  attempts: '{count} essai(s)',
  nextAttempt: 'Prochain essai : {date}',
  acceptedAt: 'le {date}',
  acceptedNote: 'Acceptée ne garantit pas l’arrivée en boîte de réception.',
  noEvent: 'Aucune alerte enregistrée pour cette demande.',
  routingDisabled: 'Les alertes étaient désactivées à la réception de cette demande.',
  routingUnrouted: 'Aucun destinataire n’était configuré à la réception de cette demande.',
  deliveryDisabled:
    'L’envoi d’e-mails est désactivé sur ce serveur : les alertes restent en attente.',
  deliveryIncomplete:
    'La configuration d’envoi est incomplète sur ce serveur : les alertes restent en attente.',
  alertsOff: 'Les alertes sont actuellement désactivées par un administrateur.',
  retry: 'Relancer l’alerte',
  send: 'Envoyer l’alerte',
  retrying: 'Relance en cours…',
  retried: 'Alerte remise en file d’envoi.',
  retryErrors: {
    'notifications-disabled': 'Les alertes sont désactivées : rien n’a été relancé.',
    'no-recipients': 'Aucun destinataire configuré : rien n’a été relancé.',
    'rate-limited': 'Trop de relances. Réessayez dans quelques minutes.',
    default: 'La relance a échoué. Réessayez plus tard.',
  },
}

const en: NotificationCopy = {
  title: 'Team email alert',
  recipient: 'Recipient {number}',
  states: {
    queued: 'Waiting to send',
    processing: 'Sending',
    sending: 'Sending',
    accepted: 'Accepted by the sending server',
    retry: 'Retry scheduled',
    failed: 'Failed',
    blocked: 'Blocked by configuration',
    held: 'Paused',
    cancelled: 'Cancelled',
  },
  problems: {
    connection: 'sending server unreachable',
    timeout: 'timed out',
    tls: 'secure connection refused',
    authentication: 'sending credentials refused',
    'recipient-rejected': 'address refused by the server',
    'message-rejected': 'message refused by the server',
    'temporary-refusal': 'temporary refusal from the server',
    unconfirmed: 'outcome unknown, check the inbox before retrying',
    interrupted: 'sending interrupted',
    unknown: 'unexpected error',
    'quota-wait': 'hourly sending limit reached',
    'provider-quota': 'sending provider limit reached',
    'not-allowlisted': 'address not allowed on this server',
    'invalid-recipient': 'invalid address',
    'notifications-disabled': 'alerts turned off',
    'delivery-disabled': 'sending not configured',
    'recipient-removed': 'recipient removed from settings',
    'enquiry-deleted': 'enquiry deleted',
  },
  attempts: '{count} attempt(s)',
  nextAttempt: 'Next attempt: {date}',
  acceptedAt: 'on {date}',
  acceptedNote: 'Accepted does not guarantee arrival in the inbox.',
  noEvent: 'No alert recorded for this enquiry.',
  routingDisabled: 'Alerts were turned off when this enquiry arrived.',
  routingUnrouted: 'No recipient was configured when this enquiry arrived.',
  deliveryDisabled: 'Email sending is turned off on this server: alerts stay queued.',
  deliveryIncomplete: 'Email settings are incomplete on this server: alerts stay queued.',
  alertsOff: 'Alerts are currently turned off by an administrator.',
  retry: 'Retry the alert',
  send: 'Send the alert',
  retrying: 'Retrying…',
  retried: 'Alert queued again.',
  retryErrors: {
    'notifications-disabled': 'Alerts are turned off: nothing was retried.',
    'no-recipients': 'No recipient configured: nothing was retried.',
    'rate-limited': 'Too many retries. Try again in a few minutes.',
    default: 'The retry failed. Try again later.',
  },
}

const ar: NotificationCopy = {
  title: 'تنبيه الفريق بالبريد',
  recipient: 'المستلم {number}',
  states: {
    queued: 'بانتظار الإرسال',
    processing: 'جارٍ الإرسال',
    sending: 'جارٍ الإرسال',
    accepted: 'قبله خادم الإرسال',
    retry: 'محاولة جديدة مبرمجة',
    failed: 'فشل',
    blocked: 'محظور بسبب الإعدادات',
    held: 'متوقف مؤقتًا',
    cancelled: 'ملغى',
  },
  problems: {
    connection: 'تعذر الوصول إلى خادم الإرسال',
    timeout: 'انتهت المهلة',
    tls: 'رُفض الاتصال الآمن',
    authentication: 'رُفضت بيانات الإرسال',
    'recipient-rejected': 'رفض الخادم العنوان',
    'message-rejected': 'رفض الخادم الرسالة',
    'temporary-refusal': 'رفض مؤقت من الخادم',
    unconfirmed: 'النتيجة غير معروفة، تحققوا من صندوق الوارد قبل الإعادة',
    interrupted: 'توقف الإرسال',
    unknown: 'خطأ غير متوقع',
    'quota-wait': 'تم بلوغ حد الإرسال في الساعة',
    'provider-quota': 'تم بلوغ حد مزود الإرسال',
    'not-allowlisted': 'العنوان غير مسموح به على هذا الخادم',
    'invalid-recipient': 'عنوان غير صالح',
    'notifications-disabled': 'التنبيهات معطلة',
    'delivery-disabled': 'الإرسال غير مهيأ',
    'recipient-removed': 'أزيل المستلم من الإعدادات',
    'enquiry-deleted': 'حُذف الطلب',
  },
  attempts: 'عدد المحاولات: {count}',
  nextAttempt: 'المحاولة التالية: {date}',
  acceptedAt: 'في {date}',
  acceptedNote: 'القبول لا يضمن الوصول إلى صندوق الوارد.',
  noEvent: 'لا يوجد تنبيه مسجل لهذا الطلب.',
  routingDisabled: 'كانت التنبيهات معطلة عند وصول هذا الطلب.',
  routingUnrouted: 'لم يكن أي مستلم مهيأ عند وصول هذا الطلب.',
  deliveryDisabled: 'إرسال البريد معطل على هذا الخادم: تبقى التنبيهات في الانتظار.',
  deliveryIncomplete: 'إعدادات الإرسال ناقصة على هذا الخادم: تبقى التنبيهات في الانتظار.',
  alertsOff: 'التنبيهات معطلة حاليًا من طرف المسؤول.',
  retry: 'إعادة إرسال التنبيه',
  send: 'إرسال التنبيه',
  retrying: 'جارٍ الإعادة…',
  retried: 'أعيد التنبيه إلى قائمة الإرسال.',
  retryErrors: {
    'notifications-disabled': 'التنبيهات معطلة: لم تتم أي إعادة.',
    'no-recipients': 'لا يوجد مستلم مهيأ: لم تتم أي إعادة.',
    'rate-limited': 'محاولات كثيرة. أعيدوا المحاولة بعد دقائق.',
    default: 'فشلت الإعادة. حاولوا لاحقًا.',
  },
}

export const NOTIFICATION_COPY: Record<AdminLanguage, NotificationCopy> = { fr, en, ar }
