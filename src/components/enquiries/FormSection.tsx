import { useId, type ReactNode } from 'react'

type FormSectionProps = {
  step: number
  title: string
  hint: string
  children: ReactNode
}

export function FormSection({ step, title, hint, children }: FormSectionProps) {
  const id = useId()
  return (
    <div className="form__section" role="group" aria-labelledby={`${id}-title`}>
      <div className="form__section-head">
        <span className="form__step" aria-hidden="true">
          {step}
        </span>
        <h4 id={`${id}-title`}>{title}</h4>
        <p>{hint}</p>
      </div>
      {children}
    </div>
  )
}
