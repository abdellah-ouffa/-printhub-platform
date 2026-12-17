import { SetDocumentStepNav } from '@payloadcms/ui'
import type { DocumentViewServerProps } from 'payload'
import { DEFAULT_LOCALE, isLocale, LOCALE_NAMES, type Locale } from '@/config/locales'
import {
  KIND_LABELS,
  STATUS_LABELS,
  STATUSES,
  STORED_KINDS,
} from '@/domains/enquiries/enquiryKinds'
import { loadWorkspace, type HistoryEntry, type WorkspaceView } from '@/domains/enquiries/workspace'
import { alertKindOf, notificationStatus } from '@/domains/notifications/notificationStatus'
import { adminLanguage, fill, WORKSPACE_COPY, type AdminLanguage, type WorkspaceCopy } from './copy'
import { formatDateTime, formatSize, mailHref, paragraphsOf, telHref, typeName } from './format'
import { Entry, Summary, type Labels } from './EnquirySummary'
import { NOTIFICATION_COPY } from './notificationCopy'
import { NotificationPanel } from './NotificationPanel'
import { StaffPanel } from './StaffPanel'

function When({ value, language }: { value: string; language: AdminLanguage }) {
  return <time dateTime={value}>{formatDateTime(value, language)}</time>
}

function Header({ view, copy, language }: { view: WorkspaceView } & Labels) {
  const assignee = view.staff.find((member) => member.id === view.assignedTo)
  return (
    <header className="printhub-enquiry__header">
      <div className="printhub-enquiry__badges">
        <span className={`printhub-enquiry__kind printhub-enquiry__kind--${view.kind}`}>
          {KIND_LABELS[view.kind][language]}
        </span>
        <span className="printhub-enquiry__status">{STATUS_LABELS[view.status][language]}</span>
      </div>
      <dl className="printhub-enquiry__facts">
        <Entry label={copy.reference}>
          <bdi className="printhub-enquiry__reference">{view.reference}</bdi>
        </Entry>
        <Entry label={copy.received}>
          <When value={view.createdAt} language={language} />
          <span className="printhub-enquiry__zone"> · {copy.timeZone}</span>
        </Entry>
        <Entry label={copy.assigned}>
          {assignee ? <bdi>{assignee.name}</bdi> : copy.unassigned}
        </Entry>
      </dl>
    </header>
  )
}

function ContactValue({ view, copy }: { view: WorkspaceView; copy: WorkspaceCopy }) {
  const label =
    view.contactType === 'email'
      ? copy.email
      : view.contactType === 'phone'
        ? copy.phone
        : copy.contactValue
  const href =
    view.contactType === 'email'
      ? mailHref(view.contact)
      : view.contactType === 'phone'
        ? telHref(view.contact)
        : null
  return (
    <Entry label={label}>
      {href ? (
        <a href={href} dir="ltr" className="printhub-enquiry__contact">
          {view.contact}
        </a>
      ) : (
        <bdi className="printhub-enquiry__contact">{view.contact}</bdi>
      )}
      <span className="printhub-enquiry__hint">{copy.unverified}</span>
    </Entry>
  )
}

function CustomerCard({ view, copy }: { view: WorkspaceView } & Labels) {
  const account = view.account
  return (
    <section className="printhub-enquiry__card" aria-labelledby="enquiry-customer">
      <h2 id="enquiry-customer">{copy.customer}</h2>
      <dl>
        <Entry label={copy.name}>
          <bdi>{view.name}</bdi>
        </Entry>
        <ContactValue view={view} copy={copy} />
        {view.locale ? <Entry label={copy.language}>{LOCALE_NAMES[view.locale].full}</Entry> : null}
      </dl>
      <h3>{copy.account}</h3>
      {account ? (
        <dl>
          <Entry label={copy.name}>
            <bdi>{account.name}</bdi>
          </Entry>
          <Entry label={copy.accountType}>{copy.accountTypes[account.accountType]}</Entry>
          {account.company ? (
            <Entry label={copy.company}>
              <bdi>{account.company}</bdi>
            </Entry>
          ) : null}
          <Entry label={copy.accountEmail}>
            <bdi dir="ltr">{account.email}</bdi>
          </Entry>
          {account.phone ? (
            <Entry label={copy.accountPhone}>
              <bdi dir="ltr">{account.phone}</bdi>
            </Entry>
          ) : null}
        </dl>
      ) : (
        <p className="printhub-enquiry__muted">{copy.noAccount}</p>
      )}
    </section>
  )
}

function Message({ view, copy }: { view: WorkspaceView } & Labels) {
  const paragraphs = paragraphsOf(view.message)
  return (
    <section className="printhub-enquiry__card" aria-labelledby="enquiry-message">
      <h2 id="enquiry-message">{copy.message}</h2>
      {paragraphs.length > 0 ? (
        <div className="printhub-enquiry__message" dir="auto" lang={view.locale ?? undefined}>
          {paragraphs.map((paragraph, index) => (
            <p key={index} dir="auto">
              {paragraph}
            </p>
          ))}
        </div>
      ) : (
        <p className="printhub-enquiry__muted">{copy.noMessage}</p>
      )}
    </section>
  )
}

function Attachments({ view, copy, language }: { view: WorkspaceView } & Labels) {
  return (
    <section className="printhub-enquiry__card" aria-labelledby="enquiry-files">
      <h2 id="enquiry-files">{copy.attachments}</h2>
      {view.attachments === null ? (
        <p className="printhub-enquiry__error" role="alert">
          {copy.attachmentsError}
        </p>
      ) : view.attachments.length === 0 ? (
        <p className="printhub-enquiry__muted">{copy.noAttachments}</p>
      ) : (
        <>
          <ul className="printhub-enquiry__files">
            {view.attachments.map((file) => (
              <li key={file.id}>
                <bdi className="printhub-enquiry__filename" dir="ltr">
                  {file.filename}
                </bdi>
                <span className="printhub-enquiry__muted">
                  {[typeName(file.mimeType), formatSize(file.filesize, language)]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
                <a
                  className="printhub-enquiry__download"
                  href={file.url}
                  download
                  rel="noopener noreferrer"
                >
                  {copy.download}
                  <span className="printhub-enquiry__sr"> {file.filename}</span>
                </a>
              </li>
            ))}
          </ul>
          <p className="printhub-enquiry__hint">{copy.notScanned}</p>
        </>
      )}
    </section>
  )
}

function historyText(entry: HistoryEntry, copy: WorkspaceCopy, language: AdminLanguage): string {
  if (entry.type === 'received') return copy.historyReceived
  if (entry.type === 'classified') {
    return fill(copy.historyClassified, { kind: KIND_LABELS[entry.kind][language] })
  }
  const known = STATUSES.find((status) => status === entry.status)
  return fill(copy.historyStatus, {
    status: known ? STATUS_LABELS[known][language] : entry.status,
  })
}

function History({ view, copy, language }: { view: WorkspaceView } & Labels) {
  const names = new Map(view.staff.map((member) => [member.id, member.name]))
  return (
    <section className="printhub-enquiry__card" aria-labelledby="enquiry-history">
      <h2 id="enquiry-history">{copy.history}</h2>
      <ol className="printhub-enquiry__history">
        {view.history.map((entry, index) => (
          <li key={index}>
            <When value={entry.at} language={language} />
            <span>
              {historyText(entry, copy, language)}
              {'by' in entry ? (
                <>
                  {' '}
                  {fill(copy.by, {
                    name: (entry.by !== null && names.get(entry.by)) || copy.unknownStaff,
                  })}
                </>
              ) : null}
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}

function contentLocaleOf(code: unknown): Locale {
  return typeof code === 'string' && isLocale(code) ? code : DEFAULT_LOCALE
}

export async function EnquiryWorkspace({
  doc,
  i18n,
  locale,
  payload,
  user,
}: DocumentViewServerProps) {
  const language = adminLanguage(i18n?.language)
  const copy = WORKSPACE_COPY[language]
  const contentLocale = contentLocaleOf(locale?.code)
  const id = Number(doc?.id)
  const view = Number.isSafeInteger(id)
    ? await loadWorkspace(payload, user, id, contentLocale)
    : null
  if (!view) {
    return (
      <div className="printhub-enquiry">
        <p className="printhub-enquiry__error" role="alert">
          {copy.notFound}
        </p>
      </div>
    )
  }
  const labels = { copy, language, contentLocale }
  const alerts = await notificationStatus(payload, view.id, alertKindOf(view.kind)).catch(
    () => null,
  )
  return (
    <article className="printhub-enquiry" aria-labelledby="enquiry-title">
      <SetDocumentStepNav
        collectionSlug="quote-requests"
        id={view.id}
        pluralLabel={payload.collections['quote-requests'].config.labels.plural}
        useAsTitle="reference"
      />
      <h1 id="enquiry-title" className="printhub-enquiry__sr">
        {copy.reference} {view.reference}
      </h1>
      <Header view={view} {...labels} />
      <div className="printhub-enquiry__layout">
        <div className="printhub-enquiry__main">
          <Summary view={view} {...labels} />
          <Message view={view} {...labels} />
          <Attachments view={view} {...labels} />
        </div>
        <div className="printhub-enquiry__side">
          <StaffPanel
            id={view.id}
            userId={Number(user?.id)}
            apiRoute={payload.config.routes.api}
            initial={{
              revision: view.revision,
              kind: view.kind,
              status: view.status,
              assignedTo: view.assignedTo,
              internalNotes: view.internalNotes,
            }}
            staff={view.staff.filter(
              (member) => member.assignable || member.id === view.assignedTo,
            )}
            copy={copy}
            kindLabels={Object.fromEntries(
              STORED_KINDS.map((kind) => [kind, KIND_LABELS[kind][language]]),
            )}
            statusLabels={Object.fromEntries(
              STATUSES.map((status) => [status, STATUS_LABELS[status][language]]),
            )}
          />
          {alerts ? (
            <NotificationPanel
              id={view.id}
              apiRoute={payload.config.routes.api}
              language={language}
              initial={alerts}
              copy={NOTIFICATION_COPY[language]}
            />
          ) : null}
          <CustomerCard view={view} {...labels} />
          <History view={view} {...labels} />
        </div>
      </div>
    </article>
  )
}
