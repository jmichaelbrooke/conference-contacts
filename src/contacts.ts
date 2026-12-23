import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  type Firestore,
} from 'firebase/firestore'

export interface PersonalDetail {
  id: string
  label: string
  text: string
}

export interface ContactFields {
  name: string
  company: string
  title: string
  phone: string
  email: string
  event: string
  metOn: string
  notes: string
  personal: PersonalDetail[]
  /** YYYY-MM-DD, or empty when no follow-up is planned. */
  followUp: string
}

export interface Contact extends ContactFields {
  id: string
  createdAt: number
  updatedAt: number
}

export const PERSONAL_LABELS = ['Spouse', 'Kids', 'Pets', 'Hobbies', 'Other']

export const emptyFields = (): ContactFields => ({
  name: '',
  company: '',
  title: '',
  phone: '',
  email: '',
  event: '',
  metOn: '',
  notes: '',
  personal: [],
  followUp: '',
})

export function watchContacts(
  db: Firestore,
  uid: string,
  onData: (contacts: Contact[], unsynced: boolean) => void,
  onError: (error: Error) => void,
) {
  return onSnapshot(
    collection(db, 'users', uid, 'contacts'),
    { includeMetadataChanges: true },
    (snap) => {
      const contacts = snap.docs.map(
        (d) => ({ ...emptyFields(), createdAt: 0, updatedAt: 0, ...d.data(), id: d.id }) as Contact,
      )
      onData(contacts, snap.metadata.hasPendingWrites)
    },
    onError,
  )
}

// Firestore write promises settle only once the server confirms, which never happens
// offline. The local copy updates at once, so callers must not await these.
export function addContact(db: Firestore, uid: string, fields: ContactFields, onError: (e: Error) => void) {
  const ref = doc(collection(db, 'users', uid, 'contacts'))
  const now = Date.now()
  setDoc(ref, { ...fields, createdAt: now, updatedAt: now }).catch(onError)
  return ref.id
}

export function changeContact(
  db: Firestore,
  uid: string,
  id: string,
  changes: Partial<ContactFields>,
  onError: (e: Error) => void,
) {
  updateDoc(doc(db, 'users', uid, 'contacts', id), { ...changes, updatedAt: Date.now() }).catch(onError)
}

export function removeContact(db: Firestore, uid: string, id: string, onError: (e: Error) => void) {
  deleteDoc(doc(db, 'users', uid, 'contacts', id)).catch(onError)
}

/** Only the fields that differ, so edits made on two devices don't overwrite each other. */
export function changedFields(before: ContactFields, after: ContactFields): Partial<ContactFields> {
  const keys = Object.keys(emptyFields()) as (keyof ContactFields)[]
  return Object.fromEntries(
    keys.filter((k) => JSON.stringify(before[k]) !== JSON.stringify(after[k])).map((k) => [k, after[k]]),
  )
}

export function matches(contact: Contact, query: string) {
  const text = [
    contact.name,
    contact.company,
    contact.title,
    contact.phone,
    contact.email,
    contact.event,
    contact.notes,
    ...contact.personal.map((p) => `${p.label} ${p.text}`),
  ]
    .join(' ')
    .toLowerCase()
  return query.toLowerCase().split(/\s+/).every((word) => text.includes(word))
}
