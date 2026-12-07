import type { Locale } from '@/config/locales'
import type { HomepageView } from '@/domains/content/homepageQuery'
import { MotionFrame } from '../MotionFrame'
import { Picture } from '../Picture'
import { SectionTitle } from './SectionTitle'
import { toRoman } from './serviceNumeral'

type MethodSectionProps = { locale: Locale; method: HomepageView['method'] }

export function MethodSection({ locale, method }: MethodSectionProps) {
  if (!method.title) return null
  return (
    <section className="method" id="method" aria-labelledby="method-title">
      <div className="wrap">
        <div className="method__top">
          <p className="caps">{method.kicker}</p>
          <h2 className="method__statement" id="method-title">
            <SectionTitle heading={method} />
          </h2>
          {method.image && (
            <figure className="method__photo">
              <MotionFrame className="frame">
                <Picture image={method.image} sizes="(max-width: 760px) calc(100vw - 40px), 30vw" />
              </MotionFrame>
              {method.image.caption && <figcaption>{method.image.caption}</figcaption>}
            </figure>
          )}
        </div>
        <ol className="steps">
          {method.steps.map((step, index) => (
            <li key={step.title}>
              <b>
                {locale === 'ar'
                  ? (index + 1).toLocaleString('ar-EG')
                  : toRoman(index + 1).toUpperCase()}
              </b>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
        <div className="assur">
          {method.commitments.map((commitment) => (
            <div key={commitment.title}>
              <h3>{commitment.title}</h3>
              <p>{commitment.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
