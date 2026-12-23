import { inDays } from './dates'

export function FollowUp({ value, onChange }: { value: string; onChange: (day: string) => void }) {
  const picks: [string, number][] = [['Tomorrow', 1], ['In 3 days', 3], ['In a week', 7]]
  return (
    <div className="followup">
      <div className="labels" role="group" aria-label="Quick follow-up dates">
        {picks.map(([label, days]) => (
          <button type="button" key={label} aria-pressed={value === inDays(days)} onClick={() => onChange(inDays(days))}>{label}</button>
        ))}
      </div>
      <input type="date" aria-label="Follow-up date" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  )
}
