import { useState } from 'react'
import type { Contact, ContactFields } from './contacts'
import { formatDay, formatDue, today } from './dates'
import { FollowUp } from './FollowUp'
import { PersonalDetails } from './PersonalDetails'

interface Props {
  contact: Contact
  onChange: (changes: Partial<ContactFields>) => void
  onEdit: () => void
  onBack: () => void
  onDelete: () => void
}

export function ContactView({ contact: c, onChange, onEdit, onBack, onDelete }: Props) {
  const [deleting, setDeleting] = useState(false)
  const met = [c.event, c.metOn && formatDay(c.metOn)].filter(Boolean).join(', ')
  const dial = c.phone.replace(/[^\d+,;*#]/g, '')

  return (
    <article className="view">
      <div className="bar">
        <button className="text back" onClick={onBack}>Contacts</button>
        <button className="secondary" onClick={onEdit}>Edit</button>
      </div>
      <h2>{c.name}</h2>
      {(c.title || c.company) && <p className="role">{[c.title, c.company].filter(Boolean).join(', ')}</p>}
      {met && <p className="met">Met {c.event ? 'at' : 'on'} {met}</p>}

      {(c.phone || c.email) && (
        <div className="reach">
          {c.phone && <a href={`tel:${dial}`}><span>Call</span>{c.phone}</a>}
          {c.phone && <a href={`sms:${dial}`}><span>Text</span>{c.phone}</a>}
          {c.email && <a href={`mailto:${c.email}`}><span>Email</span>{c.email}</a>}
        </div>
      )}

      <h3>Personal</h3>
      <PersonalDetails details={c.personal} onChange={(personal) => onChange({ personal })} />

      <h3>Notes</h3>
      {c.notes ? <p className="notes">{c.notes}</p> : <p className="none">No notes yet. Choose Edit to add some.</p>}

      <h3>Follow up</h3>
      {c.followUp && (
        <p className="due" data-due={c.followUp <= today()}>
          {formatDue(c.followUp)}
          <button className="secondary" onClick={() => onChange({ followUp: '' })}>Mark as done</button>
        </p>
      )}
      <FollowUp value={c.followUp} onChange={(followUp) => onChange({ followUp })} />

      <div className="danger">
        {deleting ? (
          <>
            <p>Delete {c.name} from all your devices? This can’t be undone.</p>
            <button className="delete" onClick={onDelete}>Delete contact</button>
            <button className="text" onClick={() => setDeleting(false)}>Keep</button>
          </>
        ) : (
          <button className="text" onClick={() => setDeleting(true)}>Delete contact</button>
        )}
      </div>
    </article>
  )
}
