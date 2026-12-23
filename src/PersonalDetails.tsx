import { useState } from 'react'
import { PERSONAL_LABELS, type PersonalDetail } from './contacts'

interface Props {
  details: PersonalDetail[]
  onChange: (details: PersonalDetail[]) => void
  /** Reports text typed but not yet added, so a form can include it when saving. */
  onDraft?: (draft: PersonalDetail | null) => void
}

export function PersonalDetails({ details, onChange, onDraft }: Props) {
  const [label, setLabel] = useState(PERSONAL_LABELS[0])
  const [text, setText] = useState('')

  function draft(nextLabel: string, nextText: string) {
    setLabel(nextLabel)
    setText(nextText)
    onDraft?.(nextText.trim() ? { id: crypto.randomUUID(), label: nextLabel, text: nextText.trim() } : null)
  }

  function add() {
    if (!text.trim()) return
    onChange([...details, { id: crypto.randomUUID(), label, text: text.trim() }])
    draft(label, '')
  }

  return (
    <div className="personal">
      {details.length > 0 && (
        <dl>
          {details.map((d) => (
            <div key={d.id}>
              <dt>{d.label}</dt>
              <dd>{d.text}</dd>
              <button type="button" className="text" aria-label={`Remove ${d.label}: ${d.text}`} onClick={() => onChange(details.filter((x) => x.id !== d.id))}>
                Remove
              </button>
            </div>
          ))}
        </dl>
      )}
      <div className="labels" role="group" aria-label="Kind of detail">
        {PERSONAL_LABELS.map((l) => (
          <button type="button" key={l} aria-pressed={l === label} onClick={() => draft(l, text)}>{l}</button>
        ))}
      </div>
      <div className="quick">
        <input
          aria-label={`${label} details`}
          placeholder={label === 'Kids' ? 'Names, ages, what they’re into' : label === 'Other' ? 'Anything to remember' : `${label} details`}
          value={text}
          enterKeyHint="done"
          onChange={(e) => draft(label, e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              e.preventDefault()
              add()
            }
          }}
        />
        <button type="button" className="secondary" disabled={!text.trim()} onClick={add}>Add</button>
      </div>
    </div>
  )
}
