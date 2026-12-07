import { useEffect, useState } from 'react'
import type { MenuFamily, MenuItem } from '@/domains/navigation/productMenuQuery'
import { ProductPane, type ProductMenuText } from './ProductPane'
import { loadMenuImage, ProductPreview } from './ProductPreview'

type ProductPanelProps = {
  family: MenuFamily
  direction: 'forward' | 'backward'
  text: ProductMenuText
  onNavigate: () => void
}

const listItems = ({ groups }: MenuFamily) => groups.flatMap(({ items }) => items)

export function ProductPanel({ family, direction, text, onNavigate }: ProductPanelProps) {
  const [current, setCurrent] = useState(family)
  const [leaving, setLeaving] = useState<MenuFamily | null>(null)
  const [hovered, setHovered] = useState<MenuItem | null>(null)

  if (family.id !== current.id) {
    setLeaving(current)
    setCurrent(family)
    setHovered(null)
  }

  useEffect(() => {
    for (const { image } of listItems(family)) if (image) void loadMenuImage(image)
  }, [family])

  const panes = leaving && leaving.id !== family.id ? [leaving, family] : [family]
  const active = listItems(family).find(({ id }) => id === hovered?.id)

  return (
    <div className="products__content" data-direction={direction}>
      <div className="products__panes">
        {panes.map((pane) => (
          <ProductPane
            key={pane.id}
            family={pane}
            text={text}
            activeId={hovered?.id ?? null}
            isLeaving={pane.id !== family.id}
            onActivate={setHovered}
            onNavigate={onNavigate}
            onLeft={() => setLeaving(null)}
          />
        ))}
      </div>
      <div className="products__preview" aria-hidden="true">
        <ProductPreview image={active?.image ?? family.image} />
        <div className="products__caption" key={active?.id ?? family.id}>
          <p className="products__name">{active?.label ?? family.title}</p>
          <p className="products__text">{active?.description}</p>
        </div>
      </div>
    </div>
  )
}
