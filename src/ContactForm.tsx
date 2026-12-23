import { useRef, useState, type FormEvent } from 'react'
import type { ContactFields, PersonalDetail } from './contacts'
import { CardPhoto } from './CardPhoto'
import type { CardFields } from './parse-card'
import { FollowUp } from './FollowUp'
import { PersonalDetails } from './PersonalDetails'

interface Props {
  heading: string
  initial: ContactFields
  events: string[]
  onSave: (fields: ContactFields, initial: ContactFields) => void
  onCancel: () => void
}

export function ContactForm({ heading, initial, events, onSave, onCancel }: Props) {
  // The values when the form opened: a sync arriving mid-edit must not shift the comparison.
  const [opened] = useState(initial)
  const [fields, setFields] = useState(initial)
  const [discarding, setDiscarding] = useState(false)
  const pending = useRef<PersonalDetail | null>(null)
  const set = <K extends keyof ContactFields>(key: K, value: ContactFields[K]) =>
    setFields((f) => ({ ...f, [key]: value }))

  // Reading takes a few seconds, so compare with what's been typed by the time it ends.
  const latest = useRef(fields)
  latest.current = fields
  function fillFrom(card: CardFields) {
    const filled = (Object.keys(card) as (keyof CardFields)[]).filter((k) => card[k] && !latest.current[k].trim())
    setFields((f) => ({ ...f, ...Object.fromEntries(filled.map((k) => [k, card[k]])) }))
    return filled
  }

  function save(e: FormEvent) {
    e.preventDefault()
    const trimmed = { ...fields }
    for (const key of ['name', 'company', 'title', 'phone', 'email', 'event', 'notes'] as const) {
      trimmed[key] = fields[key].trim()
    }
    if (pending.current) trimmed.personal = [...fields.personal, pending.current]
    onSave(trimmed, opened)
  }

  function cancel() {
    const dirty = pending.current || JSON.stringify(fields) !== JSON.stringify(opened)
    if (dirty && !discarding) setDiscarding(true)
    else onCancel()
  }

  return (
    <form className="form" onSubmit={save}>
      <div className="bar">
        <button type="button" className="text" onClick={cancel}>{discarding ? 'Discard changes' : 'Cancel'}</button>
        <h2>{heading}</h2>
        <button className="primary">Save</button>
      </div>
      <div className="fields">
        <CardPhoto onRead={fillFrom} />
        <label className="wide">Name
          <input required pattern=".*\S.*" title="Enter a name" autoComplete="off" autoCapitalize="words" value={fields.name} onChange={(e) => set('name', e.target.value)} />
        </label>
        <label>Company
          <input autoComplete="off" autoCapitalize="words" value={fields.company} onChange={(e) => set('company', e.target.value)} />
        </label>
        <label>Job title
          <input autoComplete="off" autoCapitalize="words" value={fields.title} onChange={(e) => set('title', e.target.value)} />
        </label>
        <label>Phone
          <input type="tel" autoComplete="off" value={fields.phone} onChange={(e) => set('phone', e.target.value)} />
        </label>
        <label>Email
          <input type="email" autoComplete="off" value={fields.email} onChange={(e) => set('email', e.target.value)} />
        </label>
        <label>Met at
          <input list="events" autoComplete="off" autoCapitalize="words" placeholder="Conference or event" value={fields.event} onChange={(e) => set('event', e.target.value)} />
          <datalist id="events">{events.map((name) => <option key={name} value={name} />)}</datalist>
        </label>
        <label>Met on
          <input type="date" value={fields.metOn} onChange={(e) => set('metOn', e.target.value)} />
        </label>
        <fieldset className="wide">
          <legend>Personal</legend>
          <PersonalDetails details={fields.personal} onChange={(p) => set('personal', p)} onDraft={(d) => { pending.current = d }} />
        </fieldset>
        <label className="wide">Notes
          <textarea rows={4} placeholder="What you talked about" value={fields.notes} onChange={(e) => set('notes', e.target.value)} />
        </label>
        <fieldset className="wide">
          <legend>Follow up</legend>
          <FollowUp value={fields.followUp} onChange={(d) => set('followUp', d)} />
        </fieldset>
      </div>
    </form>
  )
}
