import { useEffect, useMemo, useState } from 'react'
import { FirebaseError } from 'firebase/app'
import { signOut, type Auth, type User } from 'firebase/auth'
import { clearIndexedDbPersistence, terminate, type Firestore } from 'firebase/firestore'
import {
  addContact,
  changeContact,
  changedFields,
  emptyFields,
  matches,
  removeContact,
  watchContacts,
  type Contact,
  type ContactFields,
} from './contacts'
import { formatDue, today } from './dates'
import { prepareReader } from './read-card'
import { ContactForm } from './ContactForm'
import { ContactView } from './ContactView'

type Route = { page: 'list' | 'new' } | { page: 'view' | 'edit'; id: string }

function readRoute(): Route {
  const [, first, second] = location.hash.split('/')
  if (first === 'new') return { page: 'new' }
  if (first === 'c' && second) return { page: location.hash.endsWith('/edit') ? 'edit' : 'view', id: second }
  return { page: 'list' }
}

const go = (path: string) => { location.hash = path }
const replace = (path: string) => { location.replace(`#${path}`) }

function useOnline() {
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    addEventListener('online', update)
    addEventListener('offline', update)
    return () => {
      removeEventListener('online', update)
      removeEventListener('offline', update)
    }
  }, [])
  return online
}

export function Book({ auth, db, user }: { auth: Auth; db: Firestore; user: User }) {
  const [contacts, setContacts] = useState<Contact[] | null>(null)
  const [unsynced, setUnsynced] = useState(false)
  const [error, setError] = useState('')
  const [refused, setRefused] = useState(false)
  const [route, setRoute] = useState(readRoute)
  const [query, setQuery] = useState('')
  const [event, setEvent] = useState('')
  const [tab, setTab] = useState<'everyone' | 'followup'>('everyone')
  const [menu, setMenu] = useState(false)
  const online = useOnline()

  useEffect(() => {
    const update = () => setRoute(readRoute())
    addEventListener('hashchange', update)
    return () => removeEventListener('hashchange', update)
  }, [])

  const fail = (e: Error) => {
    console.error(e)
    if (e instanceof FirebaseError && e.code === 'permission-denied') return setRefused(true)
    setError('Some changes couldn’t be saved or loaded. Check your connection, then reopen the app.')
  }

  useEffect(
    () => watchContacts(db, user.uid, (list, pending) => { setContacts(list); setUnsynced(pending) }, fail),
    [db, user.uid],
  )

  useEffect(() => {
    const timer = setTimeout(() => prepareReader().catch(console.error), 3000)
    return () => clearTimeout(timer)
  }, [])

  const all = useMemo(() => contacts ?? [], [contacts])
  // Conferences, most recently used first.
  const events = useMemo(() => {
    const newest = [...all].sort((a, b) => b.createdAt - a.createdAt)
    return [...new Set(newest.map((c) => c.event).filter(Boolean))]
  }, [all])

  const due = all.filter((c) => c.followUp && c.followUp <= today()).length
  const activeEvent = events.includes(event) ? event : ''
  const shown = all
    .filter((c) => (tab === 'followup' ? c.followUp : true))
    .filter((c) => !activeEvent || c.event === activeEvent)
    .filter((c) => !query.trim() || matches(c, query.trim()))
    .sort((a, b) =>
      tab === 'followup'
        ? a.followUp.localeCompare(b.followUp) || a.name.localeCompare(b.name)
        : a.name.localeCompare(b.name),
    )

  const current = 'id' in route ? all.find((c) => c.id === route.id) : undefined

  function create(fields: ContactFields) {
    const id = addContact(db, user.uid, fields, fail)
    replace(`/c/${id}`)
  }
  const change = (id: string, changes: Partial<ContactFields>) => {
    if (Object.keys(changes).length) changeContact(db, user.uid, id, changes, fail)
  }

  async function leave() {
    if (unsynced) {
      setMenu(false)
      return setError('Some changes haven’t synced yet. Go online and wait for them to sync before you sign out.')
    }
    await signOut(auth)
    // Contacts shouldn't stay on a device after signing out of it.
    await terminate(db)
    await clearIndexedDbPersistence(db).catch(() => {})
    location.replace(location.pathname)
  }

  let pane
  if (route.page === 'new') {
    pane = (
      <ContactForm
        key="new"
        heading="New contact"
        initial={{ ...emptyFields(), event: activeEvent || events[0] || '', metOn: today() }}
        events={events}
        onSave={create}
        onCancel={() => go('/')}
      />
    )
  } else if ('id' in route && current) {
    pane =
      route.page === 'edit' ? (
        <ContactForm
          key={`edit-${current.id}`}
          heading="Edit contact"
          initial={current}
          events={events}
          onSave={(fields, initial) => { change(current.id, changedFields(initial, fields)); replace(`/c/${current.id}`) }}
          onCancel={() => replace(`/c/${current.id}`)}
        />
      ) : (
        <ContactView
          key={current.id}
          contact={current}
          onChange={(changes) => change(current.id, changes)}
          onEdit={() => go(`/c/${current.id}/edit`)}
          onBack={() => go('/')}
          onDelete={() => { removeContact(db, user.uid, current.id, fail); replace('/') }}
        />
      )
  } else if ('id' in route && contacts) {
    pane = (
      <div className="blank">
        <p>This contact was deleted.</p>
        <button className="secondary" onClick={() => go('/')}>Back to contacts</button>
      </div>
    )
  } else {
    pane = <div className="blank"><p>Choose someone to see their details.</p></div>
  }

  const status = !online
    ? 'Offline. Changes are saved here and will sync later.'
    : unsynced ? 'Syncing…' : ''

  return (
    <div className="book" data-open={route.page !== 'list'}>
      <section className="list" aria-label="Contacts">
        <header>
          <div className="bar">
            <h1>Contacts</h1>
            <button className="on-dark" aria-expanded={menu} onClick={() => setMenu(!menu)}>Account</button>
            <button className="add" onClick={() => go('/new')}>Add contact</button>
          </div>
          {menu && (
            <div className="menu">
              <span>{user.email}</span>
              <button className="on-dark" onClick={leave}>Sign out</button>
            </div>
          )}
          <input type="search" aria-label="Search contacts" placeholder="Search names, companies, notes, kids…" value={query} onChange={(e) => setQuery(e.target.value)} />
          <div className="tabs">
            <button aria-pressed={tab === 'everyone'} onClick={() => setTab('everyone')}>Everyone</button>
            <button aria-pressed={tab === 'followup'} onClick={() => setTab('followup')}>
              To follow up{due > 0 && <span className="count" aria-label={`${due} due`}>{due}</span>}
            </button>
          </div>
        </header>
        {error && (
          <p className="alert" role="alert">{error} <button className="text" onClick={() => setError('')}>Dismiss</button></p>
        )}
        {refused && (
          <div className="alert" role="alert">
            <p>You’re signed in, but the database rules don’t allow this account. In Firebase, the User UID in the Firestore rules must be exactly:</p>
            <p><code>{user.uid}</code></p>
            <button className="secondary" onClick={() => location.reload()}>Try again</button>
          </div>
        )}
        {status && <p className="status" role="status">{status}</p>}
        {events.length > 0 && (
          <label className="filter">
            Met at
            <select value={activeEvent} onChange={(e) => setEvent(e.target.value)}>
              <option value="">Anywhere</option>
              {events.map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
        )}
        {refused ? null : contacts === null ? (
          <p className="empty">Loading contacts…</p>
        ) : shown.length ? (
          <ul>
            {shown.map((c) => (
              <li key={c.id}>
                <a href={`#/c/${c.id}`} aria-current={current?.id === c.id || undefined}>
                  <strong>{c.name}</strong>
                  <span>{[c.title, c.company].filter(Boolean).join(', ') || c.event}</span>
                  {c.followUp && (
                    <em data-due={c.followUp <= today()}>{formatDue(c.followUp)}</em>
                  )}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">
            {all.length === 0
              ? 'No contacts yet. Add the first person you meet.'
              : tab === 'followup' && !query && !activeEvent
                ? 'Nobody to follow up with. Set a follow-up date on a contact and they’ll appear here.'
                : 'No matches. Try fewer words or a different conference.'}
          </p>
        )}
      </section>
      <section className="pane" aria-label="Contact details">{pane}</section>
    </div>
  )
}
