'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { matchSearch, type SearchEntry } from '@/domains/search/matchSearch'
import type { Messages } from '@/messages'
import { fill } from '@/messages/fill'
import { Icon } from '../Icon'

type SiteSearchProps = {
  entries: SearchEntry[]
  text: Messages['search']
  quoteHref: string
  catalogueHref: string
}

const SUGGESTED = 6

export function SiteSearch({ entries, text, quoteHref, catalogueHref }: SiteSearchProps) {
  const router = useRouter()
  const listId = useId()
  const input = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)
  const [active, setActive] = useState(0)
  const hasQuery = query.trim().length > 0
  const results = useMemo(
    () =>
      hasQuery
        ? matchSearch(entries, query)
        : entries.filter(({ kind }) => kind === 'category').slice(0, SUGGESTED),
    [entries, query, hasQuery],
  )
  const activeId = isOpen && results[active] ? `${listId}-${active}` : undefined

  const close = () => {
    setIsOpen(false)
    setIsExpanded(false)
    setActive(0)
  }

  const finish = () => {
    close()
    setQuery('')
    input.current?.blur()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      if (query) setQuery('')
      else close()
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setIsOpen(true)
      if (results.length === 0) return
      const step = event.key === 'ArrowDown' ? 1 : -1
      setActive((current) => (current + step + results.length) % results.length)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const chosen = results[active]
      if (!chosen || !hasQuery) return
      router.push(chosen.href)
      finish()
    }
  }

  return (
    <div
      className="search"
      data-expanded={isExpanded || undefined}
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && close()}
    >
      <button
        type="button"
        className="search__toggle"
        aria-label={text.open}
        aria-expanded={isExpanded}
        onClick={() => {
          setIsExpanded(true)
          setIsOpen(true)
          requestAnimationFrame(() => input.current?.focus())
        }}
      >
        <Icon name="search" />
      </button>
      <div className="search__box" role="search">
        <span className="search__field">
          <Icon name="search" />
          <input
            ref={input}
            type="search"
            role="combobox"
            aria-label={text.label}
            aria-expanded={isOpen}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={activeId}
            placeholder={text.placeholder}
            autoComplete="off"
            spellCheck={false}
            value={query}
            onFocus={() => setIsOpen(true)}
            onChange={(event) => {
              setQuery(event.target.value)
              setActive(0)
              setIsOpen(true)
            }}
            onKeyDown={onKeyDown}
          />
          {(query || isExpanded) && (
            <button
              type="button"
              className="search__clear"
              aria-label={query ? text.clear : text.close}
              onClick={() => {
                if (query) {
                  setQuery('')
                  input.current?.focus()
                } else close()
              }}
            >
              <Icon name="close" />
            </button>
          )}
        </span>
        {isOpen && (
          <div className="search__panel">
            <p className="search__heading">{hasQuery ? text.results : text.suggestions}</p>
            {results.length > 0 ? (
              <ul id={listId} role="listbox" aria-label={text.label} className="search__list">
                {results.map((entry, index) => (
                  <li
                    key={entry.id}
                    id={`${listId}-${index}`}
                    role="option"
                    aria-selected={index === active}
                  >
                    <Link
                      className="search__result"
                      href={entry.href}
                      tabIndex={-1}
                      onMouseEnter={() => setActive(index)}
                      onClick={finish}
                    >
                      <span className="search__thumb">
                        {entry.thumbnail && <img src={entry.thumbnail} alt="" loading="lazy" />}
                      </span>
                      <span className="search__text">
                        <span className="search__label">{entry.label}</span>
                        <span className="search__meta">
                          {text.kinds[entry.kind]}
                          {entry.kind === 'product' && ` · ${entry.context}`}
                        </span>
                      </span>
                      <Icon name="arrow" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p id={listId} className="search__empty">
                {fill(text.empty, { query: query.trim() })}{' '}
                <Link className="textlink" href={quoteHref} onClick={finish}>
                  {text.describe}
                </Link>
              </p>
            )}
            <Link className="search__all" href={catalogueHref} onClick={finish}>
              {text.catalogue} <Icon name="arrow" />
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
