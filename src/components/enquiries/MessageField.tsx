type MessageFieldProps = {
  id: string
  label: string
  hint: string
  required: boolean
  error: string | null
  onChange: () => void
}

export function MessageField({ id, label, hint, required, error, onChange }: MessageFieldProps) {
  return (
    <div className="field field--full">
      <label htmlFor={id}>{label}</label>
      <textarea
        id={id}
        name="message"
        maxLength={4000}
        required={required}
        placeholder={hint}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={onChange}
      />
      {error && (
        <p className="field__error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  )
}
