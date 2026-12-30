import { daysUntilWeekend, isWeekend } from '../progress'

export function WeekendBanner() {
  if (isWeekend()) {
    return (
      <div className="weekend-banner glow" data-testid="weekend-banner">
        WEEKEND 2x BLOXCOINS!
      </div>
    )
  }
  const days = daysUntilWeekend()
  return (
    <div className="weekend-pill" data-testid="weekend-teaser">
      Next 2x Weekend Event in {days} day{days === 1 ? '' : 's'}
    </div>
  )
}
