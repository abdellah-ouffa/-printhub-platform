'use client'

import { Fragment, useRef, useState, type FormEvent } from 'react'
import type { Locale } from '@/config/locales'
import { reviewSchema } from '@/domains/community/communitySchemas'
import type { PublishedReview } from '@/domains/community/reviewQuery'
import type { Messages } from '@/messages'
import { fill } from '@/messages/fill'
import { Icon } from '../Icon'
import { InkDots } from '../InkDots'
import { LoadingDots } from '../LoadingDots'
import { FormTrap } from '../forms/FormTrap'
import { prepareForm } from '../forms/protectedPost'
import { postJson } from './postJson'

const RATINGS = [1, 2, 3, 4, 5]

type ReviewDialogProps = {
  locale: Locale
  text: Messages['reviews']
  closeLabel: string
  reviews: PublishedReview[]
}

export function ReviewDialog({ locale, text, closeLabel, reviews }: ReviewDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [isSent, setIsSent] = useState(false)
  const [isSending, setIsSending] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSending) return
    const fields = new FormData(event.currentTarget)
    const validation = reviewSchema.safeParse({
      rating: Number(fields.get('rating')),
      name: fields.get('name'),
      comment: fields.get('comment'),
      publicationConsent: fields.has('consent'),
      locale,
    })
    if (!validation.success) {
      setError(text.invalid)
      return
    }
    setIsSending(true)
    const isSaved = await postJson('review', {
      ...validation.data,
      website: fields.get('website') ?? '',
    })
    setIsSending(false)
    setIsSent(isSaved)
    setError(isSaved ? null : text.failed)
  }

  const open = () => dialog.current?.showModal()

  return (
    <>
      <section className="avis-invite" aria-labelledby="avis-invite-title">
        <div className="wrap">
          <h2 id="avis-invite-title">
            {text.title} <em>{text.accent}</em>
          </h2>
          <p>{text.lead}</p>
          <button className="btn btn--line" type="button" aria-haspopup="dialog" onClick={open}>
            <Icon name="star" />
            {text.invite}
          </button>
        </div>
      </section>
      <button
        className="avis-fab"
        type="button"
        aria-haspopup="dialog"
        aria-label={text.buttonLabel}
        onClick={open}
      >
        <Icon name="star" />
        <span>{text.button}</span>
      </button>
      <dialog
        ref={dialog}
        className="avis"
        aria-labelledby="avis-title"
        onClose={() => {
          setIsSent(false)
          setError(null)
        }}
        onClick={(event) => event.target === dialog.current && dialog.current.close()}
      >
        <div className="avis__panel">
          <div className="avis__head">
            <p className="caps">
              <InkDots />
              {text.kicker}
            </p>
            <button
              className="avis__close"
              type="button"
              aria-label={closeLabel}
              onClick={() => dialog.current?.close()}
            >
              <Icon name="close" />
            </button>
          </div>
          {isSent ? (
            <div className="avis__body avis__thanks" role="status">
              <span className="avis__badge" aria-hidden="true">
                <Icon name="star" />
              </span>
              <h2 id="avis-title">{text.thanks}</h2>
              <p>{text.thanksText}</p>
            </div>
          ) : (
            <div className="avis__body">
              <h2 id="avis-title">
                {text.title} <em>{text.accent}</em>
              </h2>
              <p className="avis__lead">{text.lead}</p>
              {reviews.length === 0 && <p className="avis__empty">{text.empty}</p>}
              <ul className="review-list" role="list">
                {reviews.map((review) => (
                  <li key={review.id}>
                    <b>{review.name}</b> · {fill(text.outOfFive, { rating: review.rating })}
                    <p>{review.comment}</p>
                  </li>
                ))}
              </ul>
              <form
                className="avis__form"
                onSubmit={submit}
                onFocus={() => prepareForm('review')}
                noValidate
              >
                <FormTrap />
                <fieldset className="rating">
                  <legend>{text.rating}</legend>
                  <div className="rating__stars">
                    {RATINGS.map((rating) => (
                      <Fragment key={rating}>
                        <input
                          type="radio"
                          name="rating"
                          id={`avis-note-${rating}`}
                          value={rating}
                        />
                        <label htmlFor={`avis-note-${rating}`}>
                          <Icon name="star" />
                          <span className="visually-hidden">
                            {fill(text.outOfFive, { rating })}
                          </span>
                        </label>
                      </Fragment>
                    ))}
                  </div>
                </fieldset>
                <div className="field">
                  <label htmlFor="review-name">{text.name}</label>
                  <input
                    id="review-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    maxLength={120}
                  />
                </div>
                <div className="field">
                  <label htmlFor="review-comment">{text.comment}</label>
                  <textarea
                    id="review-comment"
                    name="comment"
                    rows={4}
                    maxLength={800}
                    placeholder={text.commentHint}
                  />
                </div>
                <label className="check">
                  <input type="checkbox" name="consent" />
                  <span>{text.consent}</span>
                </label>
                <p className="form-status" role="status" data-kind={error ? 'error' : undefined}>
                  {error}
                </p>
                <button
                  className="btn btn--ink btn--lg"
                  type="submit"
                  aria-disabled={isSending}
                  aria-busy={isSending}
                >
                  {text.send}
                  {isSending && <LoadingDots />}
                </button>
              </form>
            </div>
          )}
        </div>
      </dialog>
    </>
  )
}
