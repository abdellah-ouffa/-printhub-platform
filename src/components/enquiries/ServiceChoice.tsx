import { useId } from 'react'

type ServiceChoiceProps = {
  label: string
  services: { id: number; title: string }[]
  selected: number | null
  onSelect: (id: number) => void
}

export function ServiceChoice({ label, services, selected, onSelect }: ServiceChoiceProps) {
  const id = useId()
  if (services.length === 0) return null
  return (
    <fieldset className="field field--full">
      <legend>{label}</legend>
      <div className="chips">
        {services.map((service) => (
          <div className="chip" key={service.id}>
            <input
              type="radio"
              name="service"
              id={`${id}-${service.id}`}
              value={service.id}
              checked={selected === service.id}
              onChange={() => onSelect(service.id)}
            />
            <label htmlFor={`${id}-${service.id}`}>{service.title}</label>
          </div>
        ))}
      </div>
    </fieldset>
  )
}
